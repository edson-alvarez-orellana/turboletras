import { MEDALLAS } from "../../contenido/medallas";
import type { Premio } from "../../datos/contratos";
import estilos from "./FranjaPremio.module.css";

export const SIN_XP = "No sumaste XP esta vez: la próxima sí";
export const META_CUMPLIDA = "🎯 ¡Cumpliste tu meta de hoy! +10 XP";
export const GRACIA = "Usaste tu día de gracia de esta semana: tu racha sigue";

/**
 * Lo que ganaste, bajo el resultado (Bolt 023). Solo se muestra si guardar funcionó: no se
 * celebra lo que no quedó guardado. Nunca resta.
 */
export function FranjaPremio({ premio, aprobo }: { premio: Premio; aprobo: boolean }) {
  const lineas: string[] = [];
  if (premio.xp_ganado > 0) lineas.push(`+${premio.xp_ganado} XP`);
  // Si esta actividad cumple la meta, sí se ganó XP (la de la meta): no se dice lo contrario.
  else if (!aprobo && !premio.meta.cumplida_ahora) lineas.push(SIN_XP);
  if (premio.racha_subio)
    lineas.push(`🔥 Racha: ${premio.racha_actual} ${premio.racha_actual === 1 ? "día" : "días"}`);
  if (premio.uso_gracia) lineas.push(GRACIA);
  if (premio.meta.cumplida_ahora) lineas.push(META_CUMPLIDA);
  for (const id of premio.medallas_nuevas) {
    const m = MEDALLAS.find((x) => x.id === id);
    if (m) lineas.push(`🏅 Nueva medalla: ${m.nombre}`);
  }
  if (lineas.length === 0) return null;
  return (
    <div className={estilos.franja} data-testid="premio">
      {lineas.map((l) => (
        <p key={l}>{l}</p>
      ))}
    </div>
  );
}
