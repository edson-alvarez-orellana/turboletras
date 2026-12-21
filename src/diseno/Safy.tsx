import { DibujoSafy, type PoseSafy } from "./dibujo-safy";
import estilos from "./Safy.module.css";

export type { PoseSafy };

type Props = { pose: PoseSafy; tamano?: number; rebota?: boolean };

/** Safy es decorativo: se oculta a los lectores de pantalla. */
export function Safy({ pose, tamano = 190, rebota = false }: Props) {
  return (
    <div
      data-testid="safy"
      aria-hidden="true"
      className={rebota ? `${estilos.safy} ${estilos.rebote}` : estilos.safy}
      style={{ width: tamano, height: Math.round(tamano * 0.9) }}
    >
      <DibujoSafy pose={pose} />
    </div>
  );
}
