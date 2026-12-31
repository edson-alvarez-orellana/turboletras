import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import type { Leccion } from "../../contenido/curso";
import { buscarTexto, type TextoCurso } from "../../contenido/textos";
import { aprobada, INTENTOS_PARA_AYUDA, NOTA_MINIMA_PCT, textoDelIntento } from "../../curso/nota";
import { Boton } from "../../diseno/Boton";
import { CuadroConfirmacion } from "../../diseno/CuadroConfirmacion";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { calcularResultado, type ResultadoLectura } from "../../motor/resultado";
import { type Regularidad, regularidadDelRitmo } from "../../motor/ritmo";
import evaluacion from "../lector/Evaluacion.module.css";
import { LectorGuiado, type LecturaGuiada } from "../lector/LectorGuiado";
import estilos from "../lector/LectorPrueba.module.css";
import { Preguntas } from "../lector/Preguntas";
import { Resultados } from "../lector/Resultados";

type Etapa = "explicacion" | "lectura" | "preguntas" | "resultados";

/** Lo propio de cada lección de lectura guiada; el esquema es el mismo (Bolt 020). */
const PROPIO: Record<string, { explicacion: string; conRitmo: boolean }> = {
  "u1-l1": {
    explicacion:
      "Vas a seguir el punto rojo. Toca Siguiente (o Espacio, o la flecha derecha) cuando termines de leer cada grupo. No es una carrera: lo que importa es un ritmo parejo y entender.",
    conRitmo: true,
  },
};

const RITMO: Record<Regularidad, { titulo: string; frase: string }> = {
  parejo: { titulo: "Tu ritmo fue parejo.", frase: "¡Así se lee con guía!" },
  algo_irregular: {
    titulo: "Tu ritmo fue algo irregular.",
    frase: "Intenta avanzar con un ritmo más constante, sin apurarte.",
  },
  irregular: {
    titulo: "Tu ritmo fue irregular.",
    frase: "Intenta avanzar como un reloj tranquilo: sin carreras ni frenadas.",
  },
};

type Final = {
  resultado: ResultadoLectura;
  aprobo: boolean;
  ritmo: Regularidad | null;
  ayuda: boolean;
  fallo: boolean;
};

/**
 * Lección de lectura guiada (J-1.1; Bolt 020): explicación, lectura con el punto rojo, mini test y
 * resultado con la nota mínima (D-43). Si no se alcanza, se repite con el texto siguiente; desde el
 * segundo fallo se suma una ayuda. Una lección completada nunca vuelve atrás.
 */
export function LeccionLectura({ leccion }: { leccion: Leccion }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const { activo, repositorio } = useDatos();
  const navegar = useNavigate();
  const [etapa, setEtapa] = useState<Etapa>("explicacion");
  const [salir, setSalir] = useState(false);
  /** Intentos guardados más los de esta visita: deciden el texto. null mientras se lee. */
  const [intentos, setIntentos] = useState<number | null>(null);
  const [completada, setCompletada] = useState(false);
  const [fallosVisita, setFallosVisita] = useState(0);
  const [lectura, setLectura] = useState<LecturaGuiada | null>(null);
  const [final, setFinal] = useState<Final | null>(null);
  const [guardando, setGuardando] = useState(false);
  const propio = PROPIO[leccion.id] ?? { explicacion: "", conRitmo: false };

  // Cada vez que se vuelve a la explicación (al entrar o con «Intentar otra vez»): arriba y foco
  // en el título, para no dejar el foco en un botón que ya no existe.
  useEffect(() => {
    if (etapa !== "explicacion") return;
    scrollTo({ top: 0, behavior: "instant" });
    titulo.current?.focus();
  }, [etapa]);

  useEffect(() => {
    if (!activo) return;
    let vigente = true;
    void repositorio.obtenerProgreso(activo.id).then((r) => {
      if (!vigente) return;
      const fila = r.ok ? r.valor.find((p) => p.leccion_id === leccion.id) : undefined;
      setIntentos(fila?.intentos ?? 0);
      setCompletada(fila?.estado === "completada");
    });
    return () => {
      vigente = false;
    };
  }, [activo, repositorio, leccion.id]);

  const texto: TextoCurso | null =
    intentos === null || !leccion.textos?.length
      ? null
      : buscarTexto(textoDelIntento(leccion.textos, intentos));

  const terminarLectura = useCallback((l: LecturaGuiada) => {
    setLectura(l);
    setEtapa("preguntas");
    scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const alTerminarPreguntas = async (aciertos: number, elegidas: number[]) => {
    if (guardando || !texto || !lectura || intentos === null) return;
    const resultado = calcularResultado({
      modo: "manual",
      palabras: lectura.palabras,
      tiempoMs: lectura.tiempoMs,
      aciertos,
      preguntas: texto.preguntas.length,
    });
    const aprobo = aprobada(resultado);
    // Fallidos de esta lección contando este: si no estaba completada, todos los intentos lo fueron.
    const fallidos = aprobo ? 0 : completada ? fallosVisita + 1 : intentos + 1;
    const ritmo = propio.conRitmo ? regularidadDelRitmo(lectura.intervalosMs, lectura.pesos) : null;
    let fallo = true;
    if (activo && elegidas.length === texto.preguntas.length) {
      setGuardando(true);
      const res = await repositorio.guardarLectura(
        activo.id,
        {
          texto_id: texto.id,
          leccion_id: leccion.id,
          palabras: lectura.palabras,
          tiempo_ms: lectura.tiempoMs,
          ppm: resultado.ppm,
          comprension_pct: resultado.comprensionPct,
          ppm_efectiva: resultado.ppmEfectiva,
          modo: "manual",
          tamano_salto: 2,
          palabras_por_grupo_media: lectura.palabrasPorGrupoMedia,
          con_guia: true,
          ppm_configurada: null,
          es_test: false,
          fiable: resultado.fiable,
          creado_en: new Date().toISOString(),
        },
        texto.preguntas.map((p, i) => ({
          pregunta_id: p.id,
          opcion_elegida: elegidas[i] as number,
          correcta: elegidas[i] === p.correcta,
        })),
        { id: leccion.id, aprobada: aprobo },
      );
      setGuardando(false);
      fallo = !res.ok;
    }
    if (aprobo) setCompletada(true);
    else setFallosVisita((n) => n + 1);
    setFinal({ resultado, aprobo, ritmo, ayuda: fallidos >= INTENTOS_PARA_AYUDA, fallo });
    setEtapa("resultados");
  };

  const intentarOtraVez = () => {
    setIntentos((n) => (n ?? 0) + 1);
    setLectura(null);
    setFinal(null);
    setEtapa("explicacion");
  };

  // El resultado se muestra con el intento ya contado: el siguiente texto queda elegido al volver.
  const volverALaRuta = () => navegar("/inicio");

  return (
    <Pantalla>
      {etapa === "explicacion" && (
        <>
          <Safy pose="saludo" tamano={110} />
          <h2 ref={titulo} tabIndex={-1}>
            {leccion.titulo}
          </h2>
          <p>{propio.explicacion}</p>
          {texto && (
            <p>
              Vas a leer: <strong>{texto.titulo}</strong>
            </p>
          )}
          <Boton onClick={() => setEtapa("lectura")} disabled={!texto}>
            Empezar a leer
          </Boton>
          <button type="button" className={estilos.control} onClick={() => setSalir(true)}>
            <span aria-hidden="true">✕ </span>Salir
          </button>
        </>
      )}
      {etapa === "lectura" && texto && (
        <LectorGuiado
          texto={texto}
          letra={activo?.tamano_letra ?? "normal"}
          alTerminar={terminarLectura}
          alSalir={volverALaRuta}
        />
      )}
      {etapa === "preguntas" && texto && (
        <>
          <button type="button" className={estilos.control} onClick={() => setSalir(true)}>
            <span aria-hidden="true">✕ </span>Salir
          </button>
          <Preguntas preguntas={texto.preguntas} alTerminar={alTerminarPreguntas} />
        </>
      )}
      {etapa === "resultados" && final && (
        <>
          {final.fallo && (
            <div role="alert">
              <p>No pudimos guardar tu resultado en este dispositivo. Igual puedes verlo aquí.</p>
            </div>
          )}
          <Safy pose={final.aprobo ? "celebrando" : "pensando"} tamano={90} />
          <Resultados
            resultado={final.resultado}
            titulo={final.aprobo ? "¡Lección completada!" : "Esta vez no llegaste"}
            extra={
              <>
                {final.ritmo && (
                  <>
                    <p>{RITMO[final.ritmo].titulo}</p>
                    <p>{RITMO[final.ritmo].frase}</p>
                  </>
                )}
                {!final.aprobo && (
                  <p className={evaluacion.nota}>
                    {final.resultado.fiable
                      ? `Necesitas ${Math.ceil((NOTA_MINIMA_PCT / 100) * final.resultado.preguntas)} de ${final.resultado.preguntas} para completar la lección. Vamos con otro texto.`
                      : "Vamos con otro texto."}
                  </p>
                )}
                {!final.aprobo && final.ayuda && (
                  <p>Lee un poco más despacio: aquí la velocidad no suma, entender sí.</p>
                )}
              </>
            }
            acciones={
              final.aprobo ? (
                <Boton onClick={volverALaRuta}>Continuar</Boton>
              ) : (
                <>
                  <Boton onClick={intentarOtraVez}>Intentar otra vez</Boton>
                  <Boton variante="secundario" onClick={volverALaRuta}>
                    Volver a la ruta
                  </Boton>
                </>
              )
            }
          />
        </>
      )}
      {salir && (
        <CuadroConfirmacion
          titulo="¿Salir?"
          textoConfirmar="Salir"
          textoCancelar="Seguir leyendo"
          alConfirmar={volverALaRuta}
          alCancelar={() => setSalir(false)}
        >
          <p>La lección empieza de nuevo y no se guarda esta lectura.</p>
        </CuadroConfirmacion>
      )}
    </Pantalla>
  );
}
