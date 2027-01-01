import { celebracionDe } from "../../curso/celebracion";
import type { Premio } from "../../datos/contratos";
import estilos from "./FranjaPremio.module.css";

export { GRACIA, META_CUMPLIDA } from "../../curso/celebracion";
export const SIN_XP = "No sumaste XP esta vez: la próxima sí";

/**
 * Lo que ganaste, bajo el resultado (Bolt 023). Solo se muestra si guardar funcionó: no se
 * celebra lo que no quedó guardado. Nunca resta. Los textos son los avisos de `celebracionDe`
 * (el fin de la unidad ya lo dice el título).
 */
export function FranjaPremio({ premio, aprobo }: { premio: Premio; aprobo: boolean }) {
  const lineas = celebracionDe(premio, { aprobada: aprobo, terminaUnidad: false }).avisos.map(
    (a) => a.texto,
  );
  // Si esta actividad cumple la meta, sí se ganó XP (la de la meta): no se dice lo contrario.
  if (premio.xp_ganado <= 0 && !aprobo && !premio.meta.cumplida_ahora) lineas.unshift(SIN_XP);
  if (lineas.length === 0) return null;
  return (
    <div className={estilos.franja} data-testid="premio">
      {lineas.map((l, i) => (
        <p key={l} className={i === 0 && premio.xp_ganado > 0 ? estilos.xp : undefined}>
          {l}
        </p>
      ))}
    </div>
  );
}
