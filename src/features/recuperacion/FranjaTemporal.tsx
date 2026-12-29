import { Link } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import estilos from "./FranjaTemporal.module.css";

/** Franja fija del modo temporal: no se puede cerrar mientras dure. */
export function FranjaTemporal() {
  const { temporal, activo } = useDatos();
  if (!temporal) return null;
  return (
    <div className={estilos.franja} role="status">
      <span>
        <b>Modo sin guardar:</b> al cerrar esta pestaña se pierde lo que hagas.
      </span>
      {/* Sin perfil activo todavía no hay nada que respaldar. */}
      {activo && (
        <Link className={estilos.enlace} to="/respaldo">
          Guardar un respaldo
        </Link>
      )}
    </div>
  );
}
