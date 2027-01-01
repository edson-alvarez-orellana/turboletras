import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { CURSO, type Leccion } from "../../contenido/curso";
import { buscarTexto, type TextoCurso } from "../../contenido/textos";
import { capitulosEnOrden, NOMBRE_GENERO } from "../../curso/capitulos";
import { aprobada, INTENTOS_PARA_AYUDA, NOTA_MINIMA_PCT, textoDelIntento } from "../../curso/nota";
import type { Premio } from "../../datos/contratos";
import { Boton } from "../../diseno/Boton";
import { CuadroConfirmacion } from "../../diseno/CuadroConfirmacion";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { calcularResultado, type ResultadoLectura } from "../../motor/resultado";
import { type Regularidad, regularidadDelRitmo } from "../../motor/ritmo";
import { Celebracion } from "../lector/Celebracion";
import evaluacion from "../lector/Evaluacion.module.css";
import { FranjaPremio } from "../lector/FranjaPremio";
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
  "u1-l4": {
    explicacion:
      "Vas a leer con el punto rojo, igual que en Luciérnaga, el primer capítulo de una historia. Al final hay 5 preguntas.",
    conRitmo: false,
  },
};

/** Lo que dice Safy al terminar cada unidad (Bolt 022). */
const FIN_DE_UNIDAD: Record<number, string> = {
  1: "Ya sabes seguir una guía. En la Unidad 2 vas a dejar de volver atrás sin necesidad.",
};

/** La unidad de la lección, si es la última de su unidad. */
const unidadQueTermina = (id: string) =>
  CURSO.find((u) => u.lecciones[u.lecciones.length - 1]?.id === id)?.numero ?? null;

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
  /** Lo ganado (Bolt 023); null si no se pudo guardar. */
  premio: Premio | null;
  /** Número de la unidad que se acaba de terminar, si es el caso. */
  unidad: number | null;
};

/**
 * Lección de lectura guiada (J-1.1 y J-1.4; Bolts 020 y 022): explicación, lectura con el punto
 * rojo, mini test y resultado con la nota mínima (D-43). Si no se alcanza, se repite con el texto
 * siguiente; desde el segundo fallo se suma una ayuda. Una lección completada nunca vuelve atrás.
 * En «Capítulo guiado» los textos son los capítulos 1, primero el del género del perfil; al
 * aprobar por primera vez la última lección de una unidad, se celebra el fin de la unidad.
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
  /** El texto de la última lectura de esta lección si no aprobó: el intento siguiente no lo repite. */
  const [fallado, setFallado] = useState<string | null>(null);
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
    void Promise.all([
      repositorio.obtenerProgreso(activo.id),
      repositorio.obtenerUltimaLectura(activo.id, leccion.id),
    ]).then(([r, u]) => {
      if (!vigente) return;
      const fila = r.ok ? r.valor.find((p) => p.leccion_id === leccion.id) : undefined;
      const ultima = u.ok ? u.valor : null;
      setFallado(
        ultima && !aprobada({ comprensionPct: ultima.comprension_pct, fiable: ultima.fiable })
          ? ultima.texto_id
          : null,
      );
      setIntentos(fila?.intentos ?? 0);
      setCompletada(fila?.estado === "completada");
    });
    return () => {
      vigente = false;
    };
  }, [activo, repositorio, leccion.id]);

  // Los capítulos de la historia van primero en el género del perfil (Bolt 022); al fallar, otro.
  const lista = (leccion.textos ?? []).map(buscarTexto);
  const esCapitulo = lista.length > 0 && lista.every((t) => t.uso === "capitulo");
  const enOrden = esCapitulo
    ? capitulosEnOrden(activo?.genero_preferido ?? "mezclar", lista).map((t) => t.id)
    : lista.map((t) => t.id);
  // Si el orden cambió (otro género en «Mi meta») y toca justo el texto recién fallado, se salta.
  const elegir = (n: number, saltar: string | null) => {
    const id = textoDelIntento(enOrden, n);
    return id === saltar && enOrden.length > 1 ? textoDelIntento(enOrden, n + 1) : id;
  };
  const texto: TextoCurso | null =
    intentos === null || enOrden.length === 0 ? null : buscarTexto(elegir(intentos, fallado));
  // Al fallar, el intento siguiente salta este texto: se nombra el que de verdad saldrá.
  const siguiente =
    intentos === null || enOrden.length === 0 || !texto
      ? null
      : buscarTexto(elegir(intentos + 1, texto.id));
  const otroTexto =
    esCapitulo && siguiente?.genero
      ? `Vamos con otra historia: ${NOMBRE_GENERO[siguiente.genero]}.`
      : "Vamos con otro texto.";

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
    let premio: Premio | null = null;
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
      if (res.ok) premio = res.valor.premio;
    }
    if (aprobo) setCompletada(true);
    else setFallosVisita((n) => n + 1);
    setFinal({
      resultado,
      aprobo,
      ritmo,
      ayuda: fallidos >= INTENTOS_PARA_AYUDA,
      fallo,
      premio,
      // Si no se pudo guardar, la ruta no avanza: no se celebra el fin de la unidad.
      unidad: aprobo && !completada && !fallo ? unidadQueTermina(leccion.id) : null,
    });
    setEtapa("resultados");
  };

  const intentarOtraVez = () => {
    // Recién ahora cambia el texto: el resultado en pantalla sigue siendo el del intento leído.
    setFallado(final && !final.aprobo && texto ? texto.id : null);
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
          <Safy pose="saludo" tamano={110} animacion="viva" />
          <h2 ref={titulo} tabIndex={-1}>
            {leccion.titulo}
          </h2>
          <p>{propio.explicacion}</p>
          {texto &&
            (esCapitulo && texto.genero ? (
              <p>
                Capítulo 1 de tu historia de <strong>{NOMBRE_GENERO[texto.genero]}</strong>:{" "}
                <em>{texto.titulo}</em>
              </p>
            ) : (
              <p>
                Vas a leer: <strong>{texto.titulo}</strong>
              </p>
            ))}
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
          <Preguntas
            preguntas={texto.preguntas}
            alTerminar={alTerminarPreguntas}
            sonidos={activo?.sonidos ?? false}
          />
        </>
      )}
      {etapa === "resultados" && final && (
        <>
          {final.fallo && (
            <div role="alert">
              <p>No pudimos guardar tu resultado en este dispositivo. Igual puedes verlo aquí.</p>
            </div>
          )}
          <Safy
            pose={final.aprobo ? "celebrando" : "animo"}
            tamano={90}
            animacion={final.aprobo && final.premio ? "festejo" : undefined}
          />
          <Celebracion
            premio={final.premio}
            aprobada={final.aprobo}
            terminaUnidad={final.unidad !== null}
            sonidos={activo?.sonidos ?? false}
          />
          <Resultados
            resultado={final.resultado}
            titulo={
              !final.aprobo
                ? "Esta vez no llegaste"
                : final.unidad !== null
                  ? `¡Terminaste la Unidad ${final.unidad}!`
                  : "¡Lección completada!"
            }
            extra={
              <>
                {final.premio && <FranjaPremio premio={final.premio} aprobo={final.aprobo} />}
                {final.unidad !== null && FIN_DE_UNIDAD[final.unidad] && (
                  <p>{FIN_DE_UNIDAD[final.unidad]}</p>
                )}
                {final.ritmo && (
                  <>
                    <p>{RITMO[final.ritmo].titulo}</p>
                    <p>{RITMO[final.ritmo].frase}</p>
                  </>
                )}
                {!final.aprobo && (
                  <p className={evaluacion.nota}>
                    {final.resultado.fiable
                      ? `Necesitas ${Math.ceil((NOTA_MINIMA_PCT / 100) * final.resultado.preguntas)} de ${final.resultado.preguntas} para completar la lección. ${otroTexto}`
                      : otroTexto}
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
