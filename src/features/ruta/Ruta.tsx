import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { CURSO } from "../../contenido/curso";
import { type EstadoNodo, estadoDeLaRuta } from "../../curso/ruta";
import type { ProgresoLeccion } from "../../datos/contratos";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { Nota } from "../../diseno/Tarjeta";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { Contadores } from "./Contadores";
import { ConNavegacion } from "./Navegacion";
import { RecordatorioRespaldo } from "./RecordatorioRespaldo";
import estilos from "./Ruta.module.css";

const AVISO_BLOQUEADA = "Termina la lección anterior para abrir esta";

/** Qué se ve en cada estado, además del color (diseno-ui.md, 5.4). */
const ICONO: Record<EstadoNodo, string> = { hecha: "✓", actual: "★", bloqueada: "🔒" };
/** Igual que en el nombre accesible, para que la etiqueta visible se pueda decir por voz. */
const ETIQUETA: Record<EstadoNodo, string> = {
  hecha: "Hecha",
  actual: "Actual",
  bloqueada: "Bloqueada",
};
/** Desplazamiento lateral de cada nodo para dibujar el camino sinuoso. */
const VAIVEN = [0, 28, -28];

/** Ruta del curso (Bolt 017): la pantalla principal de un perfil, en /inicio. */
export function Ruta() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const { activo, repositorio, temporal } = useDatos();
  const navegar = useNavigate();
  const [progreso, setProgreso] = useState<ProgresoLeccion[] | null>(null);
  const [fallo, setFallo] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    if (!activo) return;
    let vigente = true;
    // Da, sin celebrar, las medallas que el historial ya cumple (Bolt 025, decisión 2).
    void repositorio.revisarMedallas(activo.id);
    void repositorio.obtenerProgreso(activo.id).then((r) => {
      if (!vigente) return;
      if (r.ok) setProgreso(r.valor);
      else setFallo(true);
    });
    return () => {
      vigente = false;
    };
  }, [activo, repositorio]);

  if (!activo) return <Navigate to="/" replace />;

  const estados = new Map(
    progreso ? estadoDeLaRuta(CURSO, progreso).map((n) => [n.leccionId, n.estado]) : [],
  );
  const conLecciones = CURSO.filter((u) => u.lecciones.length > 0);
  const proximas = CURSO.filter((u) => u.lecciones.length === 0);
  const primera = conLecciones[0];

  return (
    <ConNavegacion>
      <Pantalla>
        <Contadores />
        <RecordatorioRespaldo />
        <h2 ref={titulo} tabIndex={-1} className={estilos.unidad}>
          Unidad {primera?.numero}: {primera?.titulo}
        </h2>
        {fallo && (
          <div role="alert">
            <Nota>
              {temporal
                ? "No pudimos leer tu avance. Guarda un respaldo desde Perfil antes de cerrar esta pestaña."
                : "No pudimos leer tu avance. Tus datos no se tocaron: cierra la app y vuelve a abrirla."}
            </Nota>
          </div>
        )}
        {progreso &&
          conLecciones.map((u, k) => (
            <section key={u.numero} aria-labelledby={k === 0 ? undefined : `unidad-${u.numero}`}>
              {k > 0 && (
                <h3 id={`unidad-${u.numero}`} className={estilos.unidad}>
                  Unidad {u.numero}: {u.titulo}
                </h3>
              )}
              <ol className={estilos.camino}>
                {u.lecciones.map((l, i) => {
                  const estado = estados.get(l.id) ?? "bloqueada";
                  return (
                    <li
                      key={l.id}
                      className={estilos.fila}
                      style={{ transform: `translateX(${VAIVEN[i % VAIVEN.length]}px)` }}
                    >
                      {estado === "actual" && (
                        <div className={estilos.safy}>
                          <Safy pose="saludo" tamano={64} />
                          <span className={estilos.burbuja} aria-hidden="true">
                            ¡Vamos!
                          </span>
                        </div>
                      )}
                      <button
                        type="button"
                        className={`${estilos.nodo} ${estilos[estado]}`}
                        aria-label={`${l.titulo}, ${estado}`}
                        onClick={() => {
                          if (estado === "bloqueada") setAviso(AVISO_BLOQUEADA);
                          else navegar(`/leccion/${l.id}`);
                        }}
                      >
                        <span className={estilos.circulo} aria-hidden="true">
                          {ICONO[estado]}
                        </span>
                        <span className={estilos.titulo}>{l.titulo}</span>
                        <span className={estilos.estado}>{ETIQUETA[estado]}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        <div role="status" className={estilos.aviso}>
          {aviso}
        </div>
        {progreso &&
          proximas.map((u) => (
            <p key={u.numero} className={estilos.franja}>
              Unidad {u.numero}: {u.titulo}. Llega pronto
            </p>
          ))}
      </Pantalla>
    </ConNavegacion>
  );
}
