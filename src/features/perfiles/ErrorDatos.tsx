import { Boton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import estilos from "./Perfiles.module.css";

/** No se pudieron leer los datos del dispositivo. Nunca se borra nada por su cuenta. */
export function ErrorDatos({ alReintentar }: { alReintentar: () => void }) {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  return (
    <Pantalla>
      <Safy pose="pensando" tamano={120} />
      <h2 ref={titulo} tabIndex={-1}>
        No pudimos abrir tus datos
      </h2>
      <p className={estilos.centro} role="alert">
        Tus perfiles no se borraron. Prueba de nuevo; si sigue igual, cierra otras pestañas de la
        app y vuelve a intentar.
      </p>
      <Boton onClick={alReintentar}>Reintentar</Boton>
    </Pantalla>
  );
}
