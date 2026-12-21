import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { Bienvenida } from "../inicio/Bienvenida";
import { ErrorDatos } from "./ErrorDatos";
import { useListaPerfiles } from "./useListaPerfiles";

/** «/»: decide a dónde ir según cuántos perfiles hay (D-32: ignora cualquier parámetro). */
export function Entrada() {
  const { estado, recargar } = useListaPerfiles();
  const { fijarActivo } = useDatos();
  const navegar = useNavigate();
  const cantidad = estado.tipo === "listo" ? estado.perfiles.length : -1;
  const unico = estado.tipo === "listo" && cantidad === 1 ? estado.perfiles[0] : undefined;

  useEffect(() => {
    if (unico) {
      fijarActivo(unico);
      navegar("/inicio", { replace: true });
    } else if (cantidad >= 2) {
      fijarActivo(null);
      navegar("/elegir", { replace: true });
    }
  }, [unico, cantidad, fijarActivo, navegar]);

  if (estado.tipo === "error") return <ErrorDatos alReintentar={recargar} />;
  if (estado.tipo === "listo" && cantidad === 0) return <Bienvenida />;
  return null;
}
