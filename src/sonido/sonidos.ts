/**
 * Sonidos cortos y suaves generados en el navegador con Web Audio (Bolt 027): sin archivos ni
 * pedidos a otros sitios. Nunca lanzan: sin Web Audio, o con el audio bloqueado, no suena nada.
 */
export type Sonido = "respuesta" | "completar" | "medalla" | "muestra";

type Nota = { hz: number; desde: number; dura: number };

/** Cada sonido: notas (frecuencia, inicio y duración en segundos). Todo termina antes de 1,5 s. */
const NOTAS: Record<Sonido, Nota[]> = {
  // Un «tic» corto.
  respuesta: [{ hz: 880, desde: 0, dura: 0.08 }],
  // Un acorde que sube (do, mi, sol).
  completar: [
    { hz: 523.25, desde: 0, dura: 0.5 },
    { hz: 659.25, desde: 0.08, dura: 0.5 },
    { hz: 783.99, desde: 0.16, dura: 0.6 },
  ],
  // Un brillo agudo.
  medalla: [
    { hz: 1318.5, desde: 0, dura: 0.25 },
    { hz: 1760, desde: 0.1, dura: 0.35 },
  ],
  // La muestra al encender los sonidos en Ajustes.
  muestra: [
    { hz: 659.25, desde: 0, dura: 0.2 },
    { hz: 880, desde: 0.12, dura: 0.3 },
  ],
};
const VOLUMEN = 0.12;

type Contexto = {
  currentTime: number;
  state?: string;
  destination: unknown;
  resume?: () => Promise<void>;
  createOscillator(): {
    type: string;
    frequency: { setValueAtTime(v: number, t: number): unknown };
    connect(d: unknown): unknown;
    start(t?: number): void;
    stop(t?: number): void;
  };
  createGain(): {
    gain: {
      setValueAtTime(v: number, t: number): unknown;
      exponentialRampToValueAtTime(v: number, t: number): unknown;
    };
    connect(d: unknown): unknown;
  };
};

let contexto: Contexto | null = null;
// Si el navegador no tiene Web Audio o no deja crear el contexto, no se reintenta en esta visita:
// así un navegador que bloquea el audio no recibe un intento por cada sonido.
let sinAudio = false;

/** El contexto de audio de la app: se crea la primera vez que hace falta y se reutiliza. */
function obtenerContexto(): Contexto | null {
  if (contexto || sinAudio) return contexto;
  try {
    const g = (typeof window !== "undefined" ? window : globalThis) as unknown as Record<
      string,
      (new () => Contexto) | undefined
    >;
    const Clase = g.AudioContext ?? g.webkitAudioContext;
    if (!Clase) {
      sinAudio = true;
      return null;
    }
    contexto = new Clase();
  } catch {
    // Audio bloqueado: no se vuelve a intentar en esta visita.
    sinAudio = true;
  }
  return contexto;
}

/** Reanuda el contexto si el navegador lo dejó suspendido. Nunca lanza. */
function reanudar(ctx: Contexto) {
  if (ctx.state !== "suspended" || !ctx.resume) return;
  try {
    void ctx.resume().catch(() => undefined);
  } catch {
    /* el navegador no deja sonar: no pasa nada */
  }
}

/**
 * Prepara el audio dentro de un toque (por ejemplo, «Empezar» de un juego), sin sonar: algunos
 * navegadores (Safari en iOS) solo dejan sonar si el contexto se creó o reanudó en un gesto.
 */
export function prepararAudio(activo: boolean): void {
  if (!activo) return;
  try {
    const ctx = obtenerContexto();
    if (ctx) reanudar(ctx);
  } catch {
    /* sin sonido: la app sigue igual */
  }
}

/** Toca un sonido si están encendidos. Nunca lanza. */
export function tocar(s: Sonido, activo: boolean): void {
  if (!activo) return;
  try {
    const ctx = obtenerContexto();
    if (!ctx) return;
    reanudar(ctx);
    const t0 = ctx.currentTime;
    for (const n of NOTAS[s]) {
      const osc = ctx.createOscillator();
      const gan = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(n.hz, t0 + n.desde);
      gan.gain.setValueAtTime(VOLUMEN, t0 + n.desde);
      gan.gain.exponentialRampToValueAtTime(0.0001, t0 + n.desde + n.dura);
      osc.connect(gan);
      gan.connect(ctx.destination);
      osc.start(t0 + n.desde);
      osc.stop(t0 + n.desde + n.dura);
    }
  } catch {
    /* sin sonido: la app sigue igual */
  }
}
