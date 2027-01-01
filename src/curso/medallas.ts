import type { Unidad } from "../contenido/curso";
import { MEDALLAS, type MedallaId } from "../contenido/medallas";
import type { ProgresoLeccion, Sesion } from "../datos/contratos";

/**
 * Qué medallas se cumplen con los datos de un perfil (plan-tecnico.md, 6.6; Bolt 025). Función
 * pura: el repositorio la llama dentro de la transacción que guarda la actividad.
 */
export const PPM_RAPIDO = 300;
export const MEJORA_PCT = 20;

export type DatosMedallas = {
  sesiones: Sesion[];
  progreso: ProgresoLeccion[];
  racha_maxima: number;
  puntoDePartida: Sesion | null;
};

/** Una lectura que sirve como medición: fiable y no automática (en automático el PPM no mide). */
const mide = (s: Sesion) => s.fiable === true && s.modo !== "automatico";

export function medallasGanadas(d: DatosMedallas, curso: readonly Unidad[]): MedallaId[] {
  const hechas = new Set(
    d.progreso.filter((p) => p.estado === "completada").map((p) => p.leccion_id),
  );
  // Un punto de partida no fiable no sirve de medición: no hay de dónde mejorar.
  const base = d.puntoDePartida?.fiable === true ? (d.puntoDePartida.ppm_efectiva ?? 0) : 0;
  const cumple: Record<MedallaId, boolean> = {
    "primera-lectura": d.sesiones.length > 0,
    "rapido-y-claro": d.sesiones.some(
      (s) => mide(s) && (s.ppm ?? 0) >= PPM_RAPIDO && s.comprension_pct >= 80,
    ),
    "racha-3": d.racha_maxima >= 3,
    "racha-7": d.racha_maxima >= 7,
    // Los tests miden, no premian (decisión 1 del plan).
    "lei-sin-ayuda": d.sesiones.some((s) => s.con_guia === false && s.es_test === false),
    "comprension-perfecta": d.sesiones.some((s) => mide(s) && s.comprension_pct >= 100),
    "unidad-completada": curso.some(
      (u) => u.lecciones.length > 0 && u.lecciones.every((l) => hechas.has(l.id)),
    ),
    // Se compara multiplicando por 100 para que el límite exacto no falle por coma flotante.
    "mejora-20":
      base > 0 &&
      d.sesiones.some(
        (s) =>
          mide(s) &&
          s.leccion_id !== null &&
          s.es_test === false &&
          (s.ppm_efectiva ?? 0) * 100 >= base * (100 + MEJORA_PCT),
      ),
  };
  return MEDALLAS.filter((m) => cumple[m.id]).map((m) => m.id);
}
