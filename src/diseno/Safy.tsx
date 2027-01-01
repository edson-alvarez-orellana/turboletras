import { DibujoSafy, type PoseSafy } from "./dibujo-safy";
import estilos from "./Safy.module.css";

export type { PoseSafy };

/** «viva»: parpadea y se balancea (en la explicación); «festejo»: un saltito al completar. */
export type AnimacionSafy = "viva" | "festejo";

type Props = { pose: PoseSafy; tamano?: number; rebota?: boolean; animacion?: AnimacionSafy };

/**
 * Safy es decorativo: se oculta a los lectores de pantalla. Nunca se anima durante la lectura ni
 * en los tests; con «reducir movimiento», queda quieto.
 */
export function Safy({ pose, tamano = 190, rebota = false, animacion }: Props) {
  const clases = [estilos.safy];
  if (rebota) clases.push(estilos.rebote);
  if (animacion) clases.push(estilos[animacion]);
  return (
    <div
      data-testid="safy"
      data-pose={pose}
      data-animacion={animacion}
      aria-hidden="true"
      className={clases.join(" ")}
      style={{ width: tamano, height: Math.round(tamano * 0.9) }}
    >
      <DibujoSafy pose={pose} />
    </div>
  );
}
