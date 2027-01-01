import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { buscarLeccion, CURSO } from "../../contenido/curso";
import { type EstadoNodo, estadoDeLaRuta } from "../../curso/ruta";
import { Boton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { Detective } from "../habitos/Detective";
import { MiMeta } from "../habitos/MiMeta";
import { DedoYLapiz } from "../leccion/DedoYLapiz";
import { EncuentraRenglon } from "../leccion/EncuentraRenglon";
import { LeccionLectura } from "../leccion/LeccionLectura";
import { PuntoDePartida } from "../test-lectura/PuntoDePartida";
import { TestLectura } from "../test-lectura/TestLectura";

/** Lecciones que todavía no existen (o que todavía no tienen sus textos). */
function EnPreparacion({ titulo: t }: { titulo: string }) {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const navegar = useNavigate();
  return (
    <Pantalla>
      <Safy pose="saludo" tamano={130} />
      <h2 ref={titulo} tabIndex={-1}>
        {t}
      </h2>
      <p>En preparación. Esta lección llega muy pronto.</p>
      <Boton onClick={() => navegar("/inicio")}>Volver a la ruta</Boton>
    </Pantalla>
  );
}

/**
 * Abre una lección de la ruta. Una bloqueada (por ejemplo, escribiendo su dirección) vuelve a la
 * ruta, para que no se pueda saltar el test. El test hecho muestra el punto de partida guardado.
 */
export function Leccion() {
  const { activo, repositorio } = useDatos();
  const { id = "" } = useParams();
  // El estado se guarda con el id de su lección: al cambiar de lección no se usa uno viejo.
  const [leido, setLeido] = useState<{ id: string; estado: EstadoNodo } | null>(null);
  useEffect(() => {
    if (!activo) return;
    let vigente = true;
    void repositorio.obtenerProgreso(activo.id).then((r) => {
      if (!vigente) return;
      const lista = r.ok ? estadoDeLaRuta(CURSO, r.valor) : [];
      setLeido({ id, estado: lista.find((n) => n.leccionId === id)?.estado ?? "bloqueada" });
    });
    return () => {
      vigente = false;
    };
  }, [activo, repositorio, id]);
  const estado = leido?.id === id ? leido.estado : null;
  if (!activo) return <Navigate to="/" replace />;
  const leccion = buscarLeccion(id);
  if (!leccion) return <Navigate to="/inicio" replace />;
  if (estado === null) return null;
  if (estado === "bloqueada") return <Navigate to="/inicio" replace />;
  if (leccion.tipo === "test_lectura")
    return estado === "hecha" ? <PuntoDePartida /> : <TestLectura key={id} />;
  if (leccion.tipo === "cuestionario_habitos") return <Detective key={id} />;
  if (leccion.tipo === "mi_meta") return <MiMeta key={id} />;
  if (leccion.tipo === "lectura_guiada" && leccion.textos?.length)
    return <LeccionLectura key={id} leccion={leccion} />;
  if (leccion.tipo === "encuentra_renglon" && leccion.textos?.length)
    return <EncuentraRenglon key={id} leccion={leccion} />;
  if (leccion.tipo === "dedo_y_lapiz") return <DedoYLapiz key={id} leccion={leccion} />;
  return <EnPreparacion titulo={leccion.titulo} />;
}
