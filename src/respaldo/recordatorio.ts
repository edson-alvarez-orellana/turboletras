import type { Perfil } from "../datos/contratos";
import { diaLocal } from "../datos/dia";

/** Días desde el último respaldo tras los que la ruta lo recuerda (plan-tecnico.md, 5.4). */
export const DIAS_RECORDATORIO_RESPALDO = 14;
/** Sin ningún respaldo, se recuerda a partir de estas sesiones. */
export const SESIONES_SIN_RESPALDO = 5;

const MS_DIA = 86_400_000;
const comoUtc = (dia: string) => {
  const [a, m, d] = dia.split("-").map(Number);
  return Date.UTC(a ?? 0, (m ?? 1) - 1, d ?? 1);
};

/** ¿Se muestra el aviso de respaldo en la ruta? (plan-tecnico.md, 5.4) */
export function debeRecordarRespaldo(
  perfil: Pick<Perfil, "ultimo_respaldo" | "ultima_actividad" | "recordatorio_respaldo">,
  sesiones: number,
  hoy: string,
): boolean {
  if (!perfil.recordatorio_respaldo) return false;
  if (!perfil.ultimo_respaldo) return sesiones >= SESIONES_SIN_RESPALDO;
  const diaRespaldo = diaLocal(perfil.ultimo_respaldo);
  const dias = Math.round((comoUtc(hoy) - comoUtc(diaRespaldo)) / MS_DIA);
  return (
    dias > DIAS_RECORDATORIO_RESPALDO &&
    perfil.ultima_actividad !== null &&
    perfil.ultima_actividad > diaRespaldo
  );
}
