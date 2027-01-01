import { MEDALLAS } from "../contenido/medallas";
import type { Premio } from "../datos/contratos";

export type Celebracion = "ninguna" | "animo" | "leccion" | "meta" | "medalla" | "unidad";
export type Aviso = { tipo: "xp" | "racha" | "meta" | "medalla" | "unidad"; texto: string };

export const META_CUMPLIDA = "🎯 ¡Cumpliste tu meta de hoy! +10 XP";
export const GRACIA = "Usaste tu día de gracia de esta semana: tu racha sigue";
export const UNIDAD_TERMINADA = "🏁 ¡Unidad terminada!";

/**
 * La celebración más grande que corresponde (unidad > medalla > meta > lección > ánimo) y los
 * avisos a mostrar, en orden (Bolt 027). Sin premio (guardar falló), ninguna: no se festeja lo que
 * no quedó guardado.
 */
export function celebracionDe(
  premio: Premio | null,
  r: { aprobada: boolean; terminaUnidad: boolean },
): { celebracion: Celebracion; avisos: Aviso[] } {
  if (!premio) return { celebracion: "ninguna", avisos: [] };
  const medallas = premio.medallas_nuevas
    .map((id) => MEDALLAS.find((m) => m.id === id))
    .filter((m) => m !== undefined);
  const unidad = r.aprobada && r.terminaUnidad;
  const celebracion: Celebracion = unidad
    ? "unidad"
    : medallas.length > 0
      ? "medalla"
      : premio.meta.cumplida_ahora
        ? "meta"
        : r.aprobada
          ? "leccion"
          : "animo";
  const avisos: Aviso[] = [];
  if (premio.xp_ganado > 0) avisos.push({ tipo: "xp", texto: `+${premio.xp_ganado} XP` });
  if (premio.racha_subio)
    avisos.push({
      tipo: "racha",
      texto: `🔥 Racha: ${premio.racha_actual} ${premio.racha_actual === 1 ? "día" : "días"}`,
    });
  if (premio.uso_gracia) avisos.push({ tipo: "racha", texto: GRACIA });
  if (premio.meta.cumplida_ahora) avisos.push({ tipo: "meta", texto: META_CUMPLIDA });
  for (const m of medallas)
    avisos.push({ tipo: "medalla", texto: `🏅 Nueva medalla: ${m.nombre}` });
  if (unidad) avisos.push({ tipo: "unidad", texto: UNIDAD_TERMINADA });
  return { celebracion, avisos };
}
