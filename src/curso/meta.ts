import { diaLocal } from "../datos/dia";

/**
 * La meta diaria (Bolt 024). Cuentan los minutos de práctica real: el tiempo activo de lectura
 * (sin pausas) y la duración de los juegos, del día local del dispositivo.
 */
export const XP_META = 10;

/** Los minutos enteros (hacia abajo) de las actividades de `hoy`. */
export function minutosDelDia(
  actividades: { creado_en: string; duracion_ms: number }[],
  hoy: string,
): number {
  let ms = 0;
  for (const a of actividades)
    if (diaLocal(a.creado_en) === hoy && a.duracion_ms > 0) ms += a.duracion_ms;
  return Math.floor(ms / 60_000);
}

/**
 * ¿Esta actividad cumple la meta de hoy? Solo una vez por día. Si la meta se bajó por debajo de
 * lo ya hecho, la cumple la siguiente actividad que sume minutos.
 */
export function metaCumplidaAhora(
  antes: number,
  despues: number,
  meta: number,
  yaCumplidaHoy: boolean,
): boolean {
  if (yaCumplidaHoy || despues < meta) return false;
  return antes < meta || despues > antes;
}
