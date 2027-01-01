/**
 * XP de una actividad (plan-tecnico.md, 6.4; Bolt 023). Las lecturas con mini test dan XP cada vez
 * que se aprueban; las lecciones sin mini test, solo la primera vez. Nunca resta.
 */
export type Actividad =
  | { tipo: "lectura"; aprobada: boolean; comprensionPct: number }
  | { tipo: "sin_texto"; primeraVez: boolean };

export const XP_LECCION = 10;
export const XP_COMPRENSION_80 = 5;
export const XP_COMPRENSION_100 = 5;

export function xpDeActividad(a: Actividad): number {
  if (a.tipo === "sin_texto") return a.primeraVez ? XP_LECCION : 0;
  if (!a.aprobada) return 0;
  return (
    XP_LECCION +
    (a.comprensionPct >= 80 ? XP_COMPRENSION_80 : 0) +
    (a.comprensionPct >= 100 ? XP_COMPRENSION_100 : 0)
  );
}
