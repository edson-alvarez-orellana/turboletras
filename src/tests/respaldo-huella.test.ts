// @QA Bolt 010: serializacion canonica y huella SHA-256 (Historia 1, criterio de la huella).
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { calcularHuella, serializarCanonico, verificarHuella } from "../respaldo/huella";

afterEach(() => vi.unstubAllGlobals());

const sha256 = (t: string) => createHash("sha256").update(t, "utf8").digest("hex");

// Respaldo minimo (sin el esquema zod: aqui solo importa el contenido).
const contenido = () => ({
  formato: "lectura-respaldo",
  version_formato: 1,
  version_esquema: 1,
  exportado_en: "2026-12-07T15:30:00.000Z",
  app: "0.1.0",
  perfiles: [
    {
      perfil: { id: "p1", apodo: "Ana", avatar: "zorro", xp_total: 40 },
      progreso_leccion: [{ perfil_id: "p1", leccion_id: "u1l1" }],
      sesiones: [{ id: "s1", perfil_id: "p1", ppm: 210.5 }],
      respuestas: [],
      medallas_perfil: [],
    },
  ],
});

describe("serializarCanonico", () => {
  it("el mismo contenido con otro orden de claves da el mismo texto", () => {
    const a = { b: 1, a: { y: 2, x: [1, 2, 3] }, c: "z" };
    const b = { c: "z", a: { x: [1, 2, 3], y: 2 }, b: 1 };
    expect(serializarCanonico(a)).toBe(serializarCanonico(b));
  });

  it("ordena las claves de forma recursiva, tambien dentro de arreglos", () => {
    const a = { lista: [{ z: 1, a: 2 }] };
    const b = { lista: [{ a: 2, z: 1 }] };
    expect(serializarCanonico(a)).toBe(serializarCanonico(b));
    expect(serializarCanonico(a)).toBe('{"lista":[{"a":2,"z":1}]}');
  });

  it("el orden de los elementos de un arreglo si importa", () => {
    expect(serializarCanonico({ l: [1, 2] })).not.toBe(serializarCanonico({ l: [2, 1] }));
  });

  it("es JSON valido y recuperable", () => {
    const v = { b: [true, null, 'x\n"y"'], a: 1.5, n: { k: "ñandú" } };
    expect(JSON.parse(serializarCanonico(v))).toEqual(v);
  });

  it("un valor distinto da un texto distinto", () => {
    expect(serializarCanonico({ a: 1 })).not.toBe(serializarCanonico({ a: 2 }));
  });
});

describe("calcularHuella", () => {
  it("es SHA-256 hexadecimal en minusculas (64 caracteres)", async () => {
    const h = await calcularHuella(contenido());
    expect(h).toMatch(/^[0-9a-f]{64}$/);
  });

  it("coincide con el SHA-256 del texto canonico (valor conocido, calculado aparte)", async () => {
    const c = contenido();
    expect(await calcularHuella(c)).toBe(sha256(serializarCanonico(c)));
  });

  it("no depende del orden de las claves", async () => {
    const a = contenido();
    const b = {
      app: a.app,
      perfiles: a.perfiles,
      formato: a.formato,
      exportado_en: a.exportado_en,
      version_esquema: a.version_esquema,
      version_formato: a.version_formato,
    };
    expect(await calcularHuella(b)).toBe(await calcularHuella(a));
  });

  it("cambiar un solo caracter cambia la huella", async () => {
    const a = contenido();
    const b = contenido();
    for (const p of b.perfiles) p.perfil.apodo = "Anb";
    expect(await calcularHuella(b)).not.toBe(await calcularHuella(a));
  });

  it("sin crypto.subtle (contexto no seguro) rechaza con un error, no devuelve una huella falsa", async () => {
    vi.stubGlobal("crypto", {});
    await expect(calcularHuella(contenido())).rejects.toBeDefined();
  });
});

describe("verificarHuella", () => {
  async function completo() {
    const c = contenido();
    return { ...c, integridad: { algoritmo: "SHA-256" as const, huella: await calcularHuella(c) } };
  }

  it("un archivo intacto coincide al recalcular", async () => {
    expect(await verificarHuella(await completo())).toBe(true);
  });

  it("si se cambia un solo caracter del contenido, ya no coincide", async () => {
    const r = await completo();
    for (const p of r.perfiles) p.perfil.apodo = "Anb";
    expect(await verificarHuella(r)).toBe(false);
  });

  it("si se altera la huella guardada, no coincide", async () => {
    const r = await completo();
    r.integridad.huella = r.integridad.huella.replace(/^./, (c) => (c === "0" ? "1" : "0"));
    expect(await verificarHuella(r)).toBe(false);
  });

  it("una huella en mayusculas no se acepta como la del archivo (el formato dice minusculas)", async () => {
    const r = await completo();
    r.integridad.huella = r.integridad.huella.toUpperCase();
    expect(await verificarHuella(r)).toBe(false);
  });

  it("la verificacion ignora el orden de claves del archivo leido", async () => {
    const r = await completo();
    const reordenado = Object.fromEntries(Object.entries(r).reverse()) as typeof r;
    expect(await verificarHuella(reordenado)).toBe(true);
  });
});
