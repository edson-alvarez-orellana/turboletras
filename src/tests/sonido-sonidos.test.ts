// @QA Bolt 027, historia 2: `tocar` (src/sonido/sonidos.ts), los sonidos generados con Web Audio
// (docs/bolts/027-safy-celebraciones-y-sonidos.md, sección 4). Escritas antes de implementar (D-31).
//
// Contrato: tocar(s: "respuesta" | "completar" | "medalla" | "muestra", activo: boolean): void
//
// Interpretaciones fijadas por @QA (que @Builder debe respetar):
// 1. `activo: false`: no hace NADA (no crea el contexto de audio ni nodos).
// 2. `activo: true`: genera el sonido con Web Audio (AudioContext; se busca en `window` o en
//    `globalThis`), con uno o más osciladores (`createOscillator`) que pasan por una ganancia. Cada
//    oscilador que arranca (`start`) tiene su `stop` programado: el sonido es CORTO (termina 1,5 s o
//    menos después de currentTime) y SUAVE (ningún valor de ganancia pasa de 0,5).
// 3. Un solo AudioContext para toda la app: se crea la primera vez que hace falta (no al importar el
//    módulo) y se reutiliza.
// 4. Nunca lanza ni deja promesas rechazadas sin atender: sin Web Audio, con el constructor que
//    falla (audio bloqueado), con createOscillator o start que fallan, o con resume() rechazado.
// 5. Sin archivos ni red: no usa fetch, ni `new Audio(...)`, ni URLs; el código no nombra archivos de
//    audio.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Sonido = "respuesta" | "completar" | "medalla" | "muestra";
const SONIDOS: Sonido[] = ["respuesta", "completar", "medalla", "muestra"];

type Registro = {
  contextos: number;
  osciladores: Osc[];
  ganancias: number[];
  resumes: number;
};
type Osc = { iniciado: number | null; detenido: number | null; conectado: boolean };

let reg: Registro;
const nuevoRegistro = (): Registro => ({
  contextos: 0,
  osciladores: [],
  ganancias: [],
  resumes: 0,
});

function parametro(anotar: (v: number) => void, inicial = 1) {
  const anotarY = (v: number) => {
    anotar(v);
    return p;
  };
  const p: Record<string, unknown> & { _v: number } = {
    _v: inicial,
    get value() {
      return p._v;
    },
    set value(v: number) {
      p._v = v;
      anotar(v);
    },
    setValueAtTime: (v: number) => anotarY(v),
    linearRampToValueAtTime: (v: number) => anotarY(v),
    exponentialRampToValueAtTime: (v: number) => anotarY(v),
    setTargetAtTime: (v: number) => anotarY(v),
    setValueCurveAtTime: (vs: number[]) => {
      for (const v of vs) anotar(v);
      return p;
    },
    cancelScheduledValues: () => p,
    cancelAndHoldAtTime: () => p,
  };
  return p;
}

type Opciones = {
  estado?: "running" | "suspended";
  resume?: () => Promise<void>;
  fallaOscilador?: boolean;
  fallaStart?: boolean;
};

function claseContexto(o: Opciones = {}) {
  return class ContextoFalso {
    currentTime = 10;
    sampleRate = 44_100;
    state = o.estado ?? "running";
    destination = { nombre: "destino", connect: () => undefined };
    constructor() {
      reg.contextos++;
    }
    resume() {
      reg.resumes++;
      return o.resume ? o.resume() : Promise.resolve();
    }
    close() {
      return Promise.resolve();
    }
    createOscillator() {
      if (o.fallaOscilador) throw new DOMException("no", "InvalidStateError");
      const osc: Osc = { iniciado: null, detenido: null, conectado: false };
      reg.osciladores.push(osc);
      const nodo = {
        type: "sine",
        frequency: parametro(() => undefined, 440),
        detune: parametro(() => undefined, 0),
        connect: (destino: unknown) => {
          osc.conectado = true;
          return destino;
        },
        disconnect: () => undefined,
        start: (t = 0) => {
          if (o.fallaStart) throw new DOMException("no", "InvalidStateError");
          osc.iniciado = t;
        },
        stop: (t = 0) => {
          osc.detenido = t;
        },
        onended: null,
        addEventListener: () => undefined,
      };
      return nodo;
    }
    createGain() {
      return {
        gain: parametro((v) => reg.ganancias.push(v), 1),
        connect: (destino: unknown) => destino,
        disconnect: () => undefined,
      };
    }
  };
}

async function modulo() {
  vi.resetModules();
  return import("../sonido/sonidos");
}
function conAudio(o: Opciones = {}) {
  const C = claseContexto(o);
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("AudioContext", C);
  vi.stubGlobal("webkitAudioContext", undefined);
  return C;
}

const rechazos: unknown[] = [];
const alRechazo = (e: unknown) => rechazos.push(e);
beforeEach(() => {
  reg = nuevoRegistro();
  rechazos.length = 0;
  process.on("unhandledRejection", alRechazo);
});
afterEach(() => {
  process.off("unhandledRejection", alRechazo);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const esperarTareas = () => new Promise((ok) => setTimeout(ok, 20));

describe("tocar: apagado", () => {
  for (const s of SONIDOS)
    it(`«${s}» con activo false no crea nada`, async () => {
      conAudio();
      const { tocar } = await modulo();
      tocar(s, false);
      await esperarTareas();
      expect(reg.contextos).toBe(0);
      expect(reg.osciladores).toEqual([]);
    });

  it("importar el módulo no crea el contexto de audio", async () => {
    conAudio();
    await modulo();
    expect(reg.contextos).toBe(0);
  });
});

describe("tocar: encendido", () => {
  for (const s of SONIDOS)
    it(`«${s}»: osciladores que arrancan y se detienen solos, cortos y suaves`, async () => {
      conAudio();
      const { tocar } = await modulo();
      tocar(s, true);
      await esperarTareas();
      const iniciados = reg.osciladores.filter((o) => o.iniciado !== null);
      expect(iniciados.length, "suena algo").toBeGreaterThan(0);
      for (const o of iniciados) {
        expect(o.conectado, "el oscilador va conectado").toBe(true);
        expect(o.detenido, "su stop está programado").not.toBeNull();
        const fin = (o.detenido ?? 0) - 10; // currentTime = 10
        expect(fin, "termina después de empezar").toBeGreaterThan(0);
        expect(fin, "corto: 1,5 s o menos").toBeLessThanOrEqual(1.5);
      }
      expect(reg.ganancias.length, "pasa por una ganancia").toBeGreaterThan(0);
      expect(Math.max(...reg.ganancias), "suave: ganancia 0,5 o menos").toBeLessThanOrEqual(0.5);
    });

  it("un solo contexto para muchos sonidos", async () => {
    conAudio();
    const { tocar } = await modulo();
    for (const s of [...SONIDOS, ...SONIDOS]) tocar(s, true);
    await esperarTareas();
    expect(reg.contextos).toBe(1);
  });

  it("apagar después de encender: no suena nada más", async () => {
    conAudio();
    const { tocar } = await modulo();
    tocar("muestra", true);
    await esperarTareas();
    const antes = reg.osciladores.length;
    for (const s of SONIDOS) tocar(s, false);
    await esperarTareas();
    expect(reg.osciladores.length).toBe(antes);
  });

  it("con el contexto suspendido intenta reanudarlo, sin lanzar", async () => {
    conAudio({ estado: "suspended" });
    const { tocar } = await modulo();
    expect(() => tocar("respuesta", true)).not.toThrow();
    await esperarTareas();
    expect(rechazos).toEqual([]);
  });
});

describe("tocar: nunca lanza", () => {
  it("sin Web Audio (ni AudioContext ni webkitAudioContext)", async () => {
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal("AudioContext", undefined);
    vi.stubGlobal("webkitAudioContext", undefined);
    const { tocar } = await modulo();
    for (const s of SONIDOS) expect(() => tocar(s, true)).not.toThrow();
    await esperarTareas();
    expect(rechazos).toEqual([]);
  });

  it("sin `window` (fuera del navegador)", async () => {
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("AudioContext", undefined);
    const { tocar } = await modulo();
    expect(() => tocar("completar", true)).not.toThrow();
  });

  it("audio bloqueado: el constructor lanza NotAllowedError", async () => {
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal(
      "AudioContext",
      class {
        constructor() {
          throw new DOMException("bloqueado", "NotAllowedError");
        }
      },
    );
    const { tocar } = await modulo();
    for (const s of SONIDOS) expect(() => tocar(s, true)).not.toThrow();
    // Una segunda vez tampoco.
    expect(() => tocar("medalla", true)).not.toThrow();
    await esperarTareas();
    expect(rechazos).toEqual([]);
  });

  it("resume() rechazado (el navegador no deja sonar): sin promesas sin atender", async () => {
    conAudio({
      estado: "suspended",
      resume: () => Promise.reject(new DOMException("bloqueado", "NotAllowedError")),
    });
    const { tocar } = await modulo();
    for (const s of SONIDOS) expect(() => tocar(s, true)).not.toThrow();
    await esperarTareas();
    expect(rechazos).toEqual([]);
  });

  it("createOscillator lanza", async () => {
    conAudio({ fallaOscilador: true });
    const { tocar } = await modulo();
    for (const s of SONIDOS) expect(() => tocar(s, true)).not.toThrow();
    await esperarTareas();
    expect(rechazos).toEqual([]);
  });

  it("start lanza", async () => {
    conAudio({ fallaStart: true });
    const { tocar } = await modulo();
    for (const s of SONIDOS) expect(() => tocar(s, true)).not.toThrow();
    await esperarTareas();
    expect(rechazos).toEqual([]);
  });
});

describe("tocar: sin archivos ni red", () => {
  it("no pide nada (ni fetch ni new Audio)", async () => {
    conAudio();
    const pedir = vi.fn(() => Promise.reject(new Error("no debe pedir")));
    const audio = vi.fn();
    vi.stubGlobal("fetch", pedir);
    vi.stubGlobal("Audio", audio);
    const { tocar } = await modulo();
    for (const s of SONIDOS) tocar(s, true);
    await esperarTareas();
    expect(pedir).not.toHaveBeenCalled();
    expect(audio).not.toHaveBeenCalled();
  });

  it("el código no nombra archivos de audio ni direcciones", () => {
    const fuente = readFileSync(resolve(__dirname, "../sonido/sonidos.ts"), "utf8");
    expect(fuente).not.toMatch(/\.(mp3|wav|ogg|oga|m4a|aac|flac|webm|opus)\b/i);
    expect(fuente).not.toMatch(/https?:\/\//i);
    expect(fuente).not.toMatch(/\bfetch\s*\(/);
    expect(fuente).not.toMatch(/new\s+Audio\s*\(/);
    expect(fuente).not.toMatch(/decodeAudioData|createMediaElementSource/);
  });
});
