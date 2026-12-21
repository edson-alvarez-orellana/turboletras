import { EnlaceBoton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import estilos from "../perfiles/Perfiles.module.css";

/** Pantalla de relleno para lo que llega en un Bolt posterior (importar respaldo, elegir perfil). */
export function Pronto() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  return (
    <Pantalla>
      <EnlaceBoton to="/" variante="volver">
        ← Volver
      </EnlaceBoton>
      <Safy pose="pensando" tamano={120} />
      <h2 ref={titulo} tabIndex={-1}>
        Esto llega pronto
      </h2>
      <p className={estilos.centro}>
        Todavía no se puede guardar ni recuperar nada. Lo estamos preparando con cuidado.
      </p>
    </Pantalla>
  );
}
