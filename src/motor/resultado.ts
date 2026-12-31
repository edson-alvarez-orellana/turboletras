import { ppm as calcularPpm, ppmEfectiva } from "./medidas";

/** Resultado de una lectura con preguntas (plan-tecnico.md, 6.1). Funciones puras. */
export type ModoLectura = "manual" | "automatico" | "libre";

/** Lectura superficial: más rápida que esto con menos comprensión que esto no es fiable. */
export const PPM_SUPERFICIAL = 600;
export const COMPRENSION_SUPERFICIAL = 60;
/** Más rápido que esto no se puede medir bien, con cualquier comprensión (checkpoint 2 del lote A). */
export const PPM_MAXIMA_FIABLE = 1500;

/** La nota que acompaña a una lectura no fiable: demasiado rápida, o rápida con poca comprensión. */
export function notaNoFiable(ppm: number | null): string {
  return ppm !== null && ppm > PPM_MAXIMA_FIABLE
    ? "Fue tan rápido que no podemos medirlo bien. Lee a tu ritmo de siempre."
    : "Leíste muy rápido para lo que recordaste. Prueba un poco más despacio.";
}

export type ResultadoLectura = {
  modo: ModoLectura;
  palabras: number;
  /** Tiempo activo, sin pausas. */
  tiempoMs: number;
  aciertos: number;
  preguntas: number;
  /** De 0 a 100, sin redondear. */
  comprensionPct: number;
  /** Solo en manual; también null en manual si el tiempo es 0. */
  ppm: number | null;
  /** Solo en manual. */
  ppmEfectiva: number | null;
  /** Solo en automático: es la velocidad elegida, no una medición. */
  ppmConfigurada: number | null;
  /** false si la PPM pasa de 1500, o de 600 con comprensión menor del 60 %. */
  fiable: boolean;
};

export function calcularResultado(entrada: {
  modo: ModoLectura;
  palabras: number;
  tiempoMs: number;
  aciertos: number;
  preguntas: number;
  ppmConfigurada?: number;
}): ResultadoLectura {
  const { modo, palabras, tiempoMs, aciertos, preguntas } = entrada;
  // Sin preguntas no hay comprensión que mostrar: 0 en vez de NaN (hoy siempre hay preguntas).
  const comprensionPct = preguntas > 0 ? (aciertos / preguntas) * 100 : 0;
  const manual = modo !== "automatico";
  const ppm = manual ? calcularPpm(palabras, tiempoMs) : null;
  return {
    modo,
    palabras,
    tiempoMs,
    aciertos,
    preguntas,
    comprensionPct,
    ppm,
    ppmEfectiva: ppm === null ? null : ppmEfectiva(ppm, comprensionPct / 100),
    ppmConfigurada: manual ? null : (entrada.ppmConfigurada ?? null),
    fiable: !(
      ppm !== null &&
      (ppm > PPM_MAXIMA_FIABLE ||
        (ppm > PPM_SUPERFICIAL && comprensionPct < COMPRENSION_SUPERFICIAL))
    ),
  };
}
