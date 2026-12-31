import { Navigate, useNavigate, useParams } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { buscarLeccion } from "../../contenido/curso";
import { Boton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";

/** Abre una lección de la ruta. En el Bolt 017 todas muestran «En preparación». */
export function Leccion() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const { activo } = useDatos();
  const { id = "" } = useParams();
  const navegar = useNavigate();
  if (!activo) return <Navigate to="/" replace />;
  const leccion = buscarLeccion(id);
  if (!leccion) return <Navigate to="/inicio" replace />;
  return (
    <Pantalla>
      <Safy pose="saludo" tamano={130} />
      <h2 ref={titulo} tabIndex={-1}>
        {leccion.titulo}
      </h2>
      <p>En preparación. Esta lección llega muy pronto.</p>
      <Boton onClick={() => navegar("/inicio")}>Volver a la ruta</Boton>
    </Pantalla>
  );
}
