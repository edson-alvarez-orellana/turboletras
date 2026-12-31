import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { HABITOS, PREGUNTAS_HABITOS } from "../../contenido/habitos";
import { perfilDeHabitos } from "../../curso/habitos";
import { Boton } from "../../diseno/Boton";
import { CuadroConfirmacion } from "../../diseno/CuadroConfirmacion";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import estilos from "../lector/Evaluacion.module.css";

const LECCION = "u0-l2";

/**
 * Detective de hábitos (Bolt 019, J-0.2): explicación, 9 preguntas de una por pantalla y los dos
 * hábitos para trabajar. No hay respuestas buenas ni malas (sin verde ni ámbar). El resultado no se
 * guarda (decisión 1): «Continuar» solo completa la lección.
 */
export function Detective() {
  const { activo, repositorio } = useDatos();
  const navegar = useNavigate();
  const [paso, setPaso] = useState(-1);
  const [resp, setResp] = useState<Record<string, 0 | 1 | 2>>({});
  const [salir, setSalir] = useState(false);
  const [fallo, setFallo] = useState(false);
  const guardando = useRef(false);
  const foco = useRef<HTMLHeadingElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: el paso es el motivo
  useEffect(() => {
    foco.current?.focus();
  }, [paso]);
  const total = PREGUNTAS_HABITOS.length;
  async function continuar() {
    if (guardando.current || !activo) return;
    guardando.current = true;
    const r = await repositorio.completarLeccion(activo.id, LECCION, {
      comprension: null,
      cuando: new Date().toISOString(),
    });
    if (r.ok) navegar("/inicio");
    else {
      guardando.current = false;
      setFallo(true);
    }
  }
  let cuerpo: React.ReactNode;
  if (paso < 0)
    cuerpo = (
      <>
        <Safy pose="saludo" tamano={110} />
        <h2 ref={foco} tabIndex={-1}>
          Detective de hábitos
        </h2>
        <p>No hay respuestas buenas ni malas: responde cómo lees de verdad.</p>
        <Boton onClick={() => setPaso(0)}>Empezar</Boton>
      </>
    );
  else if (paso < total) {
    const p = PREGUNTAS_HABITOS[paso];
    if (!p) return null;
    cuerpo = (
      <section className={estilos.preguntas} key={p.id}>
        <p className={estilos.numero}>
          Pregunta {paso + 1} de {total}
        </p>
        <h2 ref={foco} tabIndex={-1} className={estilos.enunciado}>
          {p.enunciado}
        </h2>
        <div className={estilos.opciones}>
          {p.respuestas.map((o, k) => (
            <button
              key={`${p.id}-${o}`}
              type="button"
              className={estilos.opcion}
              aria-pressed={resp[p.id] === k}
              onClick={() => {
                setResp({ ...resp, [p.id]: k as 0 | 1 | 2 });
                setPaso(paso + 1);
              }}
            >
              {o}
            </button>
          ))}
        </div>
        {paso > 0 && (
          <Boton variante="secundario" onClick={() => setPaso(paso - 1)}>
            Atrás
          </Boton>
        )}
      </section>
    );
  } else {
    const lista = perfilDeHabitos(resp);
    cuerpo = (
      <>
        <Safy pose="saludo" tamano={110} />
        {lista.length ? (
          <>
            <h2 ref={foco} tabIndex={-1}>
              {lista.length === 1 ? "Tu hábito para trabajar" : "Tus dos hábitos para trabajar"}
            </h2>
            <ul>
              {lista.map((h) => {
                const x = HABITOS.find((y) => y.habito === h);
                return (
                  <li key={h}>
                    {x?.frase} <strong>Unidad {x?.unidad}</strong>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <h2 ref={foco} tabIndex={-1}>
            ¡Bien! No vemos hábitos que te frenen mucho. Igual vas a practicar para leer todavía
            mejor.
          </h2>
        )}
        {fallo && <p role="alert">No pudimos guardar. Prueba de nuevo.</p>}
        <Boton onClick={continuar}>Continuar</Boton>
      </>
    );
  }
  return (
    <Pantalla>
      {cuerpo}
      {paso < total && (
        <Boton variante="secundario" onClick={() => setSalir(true)}>
          Salir
        </Boton>
      )}
      {salir && (
        <CuadroConfirmacion
          titulo="¿Salir?"
          textoConfirmar="Salir"
          textoCancelar="Seguir respondiendo"
          alConfirmar={() => navegar("/inicio")}
          alCancelar={() => setSalir(false)}
        >
          <p>Tus respuestas no se guardan</p>
        </CuadroConfirmacion>
      )}
    </Pantalla>
  );
}
