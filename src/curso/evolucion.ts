import type { Sesion } from "../datos/contratos";
import { diaLocal } from "../datos/dia";

/** Cuántas lecturas muestra «Tu evolución» en Perfil (Bolt 026). */
export const LECTURAS_EN_EVOLUCION = 8;
/** El texto del test de la Unidad 0: el punto de partida. */
export const TEXTO_PUNTO_DE_PARTIDA = "test-inicial";

export type PuntoEvolucion = {
  sesion_id: string;
  /** Día local AAAA-MM-DD. */
  dia: string;
  /** Redondeada. */
  ppm_efectiva: number;
  comprension_pct: number;
  es_punto_de_partida: boolean;
};

const porFecha = (a: Sesion, b: Sesion) => String(a.creado_en).localeCompare(String(b.creado_en));

/** El punto de partida: el test inicial más reciente (es_test con el texto «test-inicial»), o null. */
export function puntoDePartida(sesiones: Sesion[]): Sesion | null {
  const tests = sesiones
    .filter((x) => x.es_test === true && x.texto_id === TEXTO_PUNTO_DE_PARTIDA)
    .sort((a, b) => porFecha(b, a));
  return tests[0] ?? null;
}

/**
 * Las últimas n lecturas fiables y no automáticas, de la más antigua a la más reciente, con la PPM
 * efectiva redondeada y su comprensión (la velocidad nunca va sola). No modifica la lista.
 */
export function puntosDeEvolucion(
  sesiones: Sesion[],
  n: number = LECTURAS_EN_EVOLUCION,
): PuntoEvolucion[] {
  if (!(n > 0)) return [];
  const partida = puntoDePartida(sesiones);
  return sesiones
    .filter((s) => s.fiable === true && s.modo !== "automatico" && s.ppm_efectiva !== null)
    .sort(porFecha)
    .slice(-n)
    .map((s) => ({
      sesion_id: s.id,
      dia: diaLocal(s.creado_en),
      ppm_efectiva: Math.round(s.ppm_efectiva ?? 0),
      comprension_pct: s.comprension_pct,
      es_punto_de_partida: s === partida,
    }));
}
