import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import type { Leccion } from "../../contenido/curso";
import { buscarTexto } from "../../contenido/textos";
import { textoDelIntento } from "../../curso/nota";
import { PPM_RONDA_RENGLON, RONDAS_RENGLON, rondasDeRenglon } from "../../curso/renglon";
import type { Premio } from "../../datos/contratos";
import { Boton } from "../../diseno/Boton";
import { CuadroConfirmacion } from "../../diseno/CuadroConfirmacion";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { agrupar } from "../../motor/agrupar";
import { arrancar, crearCronometro, pausar, tiempoActivo } from "../../motor/cronometro";
import { componerRenglones } from "../../motor/renglones";
import { tiemposDelTexto } from "../../motor/ritmo";
import { prepararAudio } from "../../sonido/sonidos";
import { Celebracion } from "../lector/Celebracion";
import evaluacion from "../lector/Evaluacion.module.css";
import { FranjaPremio } from "../lector/FranjaPremio";
import estilos from "../lector/LectorPrueba.module.css";
import { useEscalado } from "../lector/useEscalado";
import { usePuntoGuia } from "../lector/usePuntoGuia";

type Etapa = "explicacion" | "juego" | "resultado";
type Fase = "punto" | "pregunta" | "respondida";

const segundos = (ms: number) =>
  (ms / 1000).toLocaleString("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/**
 * Encuentra tu renglón (J-1.2; Bolt 021). En cada ronda el punto recorre un renglón a ritmo
 * tranquilo; al terminar, el texto se tapa y se elige con qué palabra empieza el renglón siguiente.
 * Es un calentamiento: no tiene nota mínima y se completa al terminar las rondas.
 */
export function EncuentraRenglon({ leccion }: { leccion: Leccion }) {
  const { activo, repositorio } = useDatos();
  const navegar = useNavigate();
  const titulo = useRef<HTMLHeadingElement>(null);
  const pregunta = useRef<HTMLHeadingElement>(null);
  const botonSiguiente = useRef<HTMLButtonElement>(null);
  const botonSeguir = useRef<HTMLButtonElement>(null);
  const contenedor = useRef<HTMLDivElement>(null);
  const puntoRef = useRef<HTMLSpanElement>(null);
  const crono = useRef(crearCronometro());
  const [intentos, setIntentos] = useState<number | null>(null);
  const [etapa, setEtapa] = useState<Etapa>("explicacion");
  const [ronda, setRonda] = useState(0);
  const [fase, setFase] = useState<Fase>("punto");
  const [paso, setPaso] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [salir, setSalir] = useState(false);
  const [elegida, setElegida] = useState<number | null>(null);
  const [aciertos, setAciertos] = useState(0);
  const [respuestas, setRespuestas] = useState<number[]>([]);
  const [fallo, setFallo] = useState(false);
  const [premio, setPremio] = useState<Premio | null>(null);
  const pausadoPorSalir = useRef(false);
  const ocupado = useRef(false);
  /** Tiempo activo de toda la partida, sin pausas ni segundo plano: cuenta para la meta (Bolt 024). */
  const partida = useRef(crearCronometro());
  const botonPausa = useRef<HTMLButtonElement>(null);
  const primeraOpcion = useRef<HTMLButtonElement>(null);
  const letra = activo?.tamano_letra ?? "normal";

  useEffect(() => {
    if (!activo) return;
    let vigente = true;
    void repositorio.obtenerProgreso(activo.id).then((r) => {
      if (!vigente) return;
      const fila = r.ok ? r.valor.find((p) => p.leccion_id === leccion.id) : undefined;
      setIntentos(fila?.intentos ?? 0);
    });
    return () => {
      vigente = false;
    };
  }, [activo, repositorio, leccion.id]);

  const texto =
    intentos === null || !leccion.textos?.length
      ? null
      : buscarTexto(textoDelIntento(leccion.textos, intentos));

  const armado = useMemo(() => {
    if (!texto || intentos === null) return null;
    const grupos = agrupar(texto.parrafos, 2);
    const renglones = componerRenglones(grupos, 2, letra);
    const porParrafo = new Map<number, typeof renglones>();
    for (const r of renglones) {
      const p = grupos[r.grupos[0] as number]?.parrafo ?? 0;
      porParrafo.set(p, [...(porParrafo.get(p) ?? []), r]);
    }
    const rondas = rondasDeRenglon(
      renglones.map((r) => {
        const g = grupos[r.grupos[0] as number];
        return { primeraPalabra: g?.palabras[0] ?? "", parrafo: g?.parrafo ?? 0 };
      }),
      RONDAS_RENGLON,
      intentos + 1,
    );
    return {
      grupos,
      renglones,
      porParrafo: [...porParrafo.values()],
      rondas,
      tiempos: tiemposDelTexto(grupos, renglones, PPM_RONDA_RENGLON),
    };
  }, [texto, letra, intentos]);

  const actual = armado?.rondas[ronda];
  const gruposDelRenglon = actual ? (armado?.renglones[actual.renglon]?.grupos ?? []) : [];
  const grupoActual = gruposDelRenglon[paso] ?? -1;
  const jugando = etapa === "juego";

  const tamano = useEscalado(contenedor, armado?.porParrafo, jugando);
  usePuntoGuia({
    contenedor,
    punto: puntoRef,
    leyendo: jugando && fase === "punto",
    pausado,
    indice: grupoActual,
    tamano,
  });

  // Mientras se juega, sin el encabezado de la app: su logo lleva un punto rojo (diseno-ui.md, 5.6).
  useLayoutEffect(() => {
    if (!jugando) return;
    document.documentElement.dataset.modoLectura = "";
    return () => {
      delete document.documentElement.dataset.modoLectura;
    };
  }, [jugando]);

  // El punto avanza solo, grupo por grupo; al pasar el último del renglón, se pregunta.
  useEffect(() => {
    if (!jugando || fase !== "punto" || pausado || salir || grupoActual < 0) return;
    const espera = setTimeout(() => {
      if (paso + 1 < gruposDelRenglon.length) setPaso(paso + 1);
      else {
        crono.current = arrancar(crearCronometro(), performance.now());
        setFase("pregunta");
      }
    }, armado?.tiempos[grupoActual] ?? 0);
    return () => clearTimeout(espera);
  }, [jugando, fase, pausado, salir, paso, grupoActual, gruposDelRenglon.length, armado]);

  const pausarJuego = () => {
    const ahora = performance.now();
    if (fase === "pregunta") crono.current = pausar(crono.current, ahora);
    partida.current = pausar(partida.current, ahora);
    setPausado(true);
  };
  const seguir = () => {
    const ahora = performance.now();
    if (fase === "pregunta") crono.current = arrancar(crono.current, ahora);
    partida.current = arrancar(partida.current, ahora);
    setPausado(false);
  };

  // Si la página pasa a segundo plano, el juego se pausa solo.
  // biome-ignore lint/correctness/useExhaustiveDependencies: pausarJuego cambia con la fase
  useEffect(() => {
    if (!jugando || pausado) return;
    const alCambiar = () => {
      if (document.visibilityState === "hidden") pausarJuego();
    };
    document.addEventListener("visibilitychange", alCambiar);
    return () => document.removeEventListener("visibilitychange", alCambiar);
  }, [jugando, pausado, fase]);

  // El foco acompaña: el título en la explicación y el resultado, la pregunta al preguntar,
  // «Siguiente ronda» al responder y «Seguir» en pausa.
  useEffect(() => {
    if (salir) return;
    if (etapa !== "juego") {
      scrollTo({ top: 0, behavior: "instant" });
      titulo.current?.focus();
    } else if (pausado) botonSeguir.current?.focus();
    else if (fase === "punto") botonPausa.current?.focus();
    else if (fase === "pregunta") primeraOpcion.current?.focus();
    else if (fase === "respondida") botonSiguiente.current?.focus();
  }, [etapa, fase, pausado, salir]);

  const empezar = () => {
    // Dentro del toque: así el sonido del final puede sonar también en Safari (Bolt 027).
    prepararAudio(activo?.sonidos ?? false);
    partida.current = arrancar(crearCronometro(), performance.now());
    setRonda(0);
    setPaso(0);
    setFase("punto");
    setAciertos(0);
    setRespuestas([]);
    setElegida(null);
    setPausado(false);
    setEtapa("juego");
  };

  const elegir = (i: number) => {
    if (fase !== "pregunta" || pausado || !actual) return;
    const ahora = performance.now();
    crono.current = pausar(crono.current, ahora);
    setRespuestas((r) => [...r, tiempoActivo(crono.current, ahora)]);
    if (i === actual.correcta) setAciertos((n) => n + 1);
    setElegida(i);
    setFase("respondida");
  };

  const siguienteRonda = async () => {
    if (!armado) return;
    if (ronda + 1 < armado.rondas.length) {
      setRonda(ronda + 1);
      setPaso(0);
      setElegida(null);
      setFase("punto");
      return;
    }
    // Un doble toque no debe completar la lección dos veces (sumaría dos intentos).
    if (ocupado.current) return;
    ocupado.current = true;
    let mal = true;
    if (activo) {
      const r = await repositorio.guardarJuego(activo.id, {
        leccion_id: leccion.id,
        juego: "encuentra_renglon",
        puntaje: aciertos,
        total: armado.rondas.length,
        duracion_ms: Math.max(0, Math.round(tiempoActivo(partida.current, performance.now()))),
        creado_en: new Date().toISOString(),
      });
      mal = !r.ok;
      setPremio(r.ok ? r.valor : null);
    }
    setFallo(mal);
    setEtapa("resultado");
  };

  const abrirSalir = () => {
    pausadoPorSalir.current = jugando && !pausado;
    if (pausadoPorSalir.current) pausarJuego();
    setSalir(true);
  };
  const cancelarSalir = () => {
    setSalir(false);
    if (pausadoPorSalir.current) seguir();
    pausadoPorSalir.current = false;
  };

  const botonSalir = (
    <button type="button" className={estilos.control} onClick={abrirSalir}>
      <span aria-hidden="true">✕ </span>Salir
    </button>
  );
  const total = armado?.rondas.length ?? RONDAS_RENGLON;
  const correcta = actual ? actual.opciones[actual.correcta] : "";
  const promedio =
    respuestas.length > 0 ? respuestas.reduce((s, t) => s + t, 0) / respuestas.length : 0;

  return (
    <Pantalla>
      {etapa === "explicacion" && (
        <>
          <Safy pose="saludo" tamano={110} animacion="viva" />
          <h2 ref={titulo} tabIndex={-1}>
            {leccion.titulo}
          </h2>
          <p>
            Sigue el punto hasta el final del renglón. Después te vamos a preguntar con qué palabra
            empieza el renglón que sigue.
          </p>
          <Boton onClick={empezar} disabled={!armado || armado.rondas.length === 0}>
            Empezar
          </Boton>
          {botonSalir}
        </>
      )}

      {jugando && armado && actual && (
        <>
          <div className={estilos.barraArriba}>
            {botonSalir}
            <p>
              Ronda {ronda + 1} de {total}
            </p>
            <button
              ref={botonPausa}
              type="button"
              className={estilos.control}
              onClick={pausarJuego}
              disabled={pausado || fase === "respondida"}
            >
              <span aria-hidden="true">⏸ </span>Pausa
            </button>
          </div>
          <div className={estilos.zona}>
            <p className={estilos.titulo}>{texto?.titulo}</p>
            <div
              ref={contenedor}
              className={`${estilos.texto} ${estilos.leyendo} ${pausado || fase !== "punto" ? estilos.tapado : ""}`}
              style={{ fontSize: `${tamano}px` }}
              data-testid="texto-lector"
            >
              {armado.porParrafo.map((renglones) => (
                <p key={renglones[0]?.grupos[0]}>
                  {renglones.map((r, k) => (
                    <Fragment key={r.grupos[0]}>
                      {k > 0 && " "}
                      <span className={estilos.renglon} data-testid="renglon">
                        {r.grupos.map((n, j) => (
                          <Fragment key={n}>
                            {j > 0 && " "}
                            <span
                              data-testid="grupo"
                              data-actual={
                                fase === "punto" && n === grupoActual ? "true" : undefined
                              }
                            >
                              {armado.grupos[n]?.texto}
                            </span>
                          </Fragment>
                        ))}
                      </span>
                    </Fragment>
                  ))}
                </p>
              ))}
              <span
                ref={puntoRef}
                className={estilos.punto}
                data-testid="punto"
                aria-hidden="true"
              />
            </div>
            {pausado && !salir && (
              <div className={estilos.aviso} role="status">
                <p>En pausa</p>
                <Boton ref={botonSeguir} onClick={seguir}>
                  Seguir
                </Boton>
              </div>
            )}
          </div>
          {fase !== "punto" && !pausado && (
            <section>
              <h3 ref={pregunta} tabIndex={-1}>
                ¿Con qué palabra empieza el renglón siguiente?
              </h3>
              <div className={evaluacion.opciones}>
                {actual.opciones.map((o, i) => (
                  <button
                    key={o}
                    ref={i === 0 ? primeraOpcion : undefined}
                    type="button"
                    className={`${evaluacion.opcion} ${
                      elegida === null
                        ? ""
                        : i === actual.correcta
                          ? evaluacion.correcta
                          : i === elegida
                            ? evaluacion.elegidaMal
                            : ""
                    }`}
                    aria-pressed={elegida === i}
                    disabled={fase === "respondida"}
                    onClick={() => elegir(i)}
                  >
                    {o}
                  </button>
                ))}
              </div>
              <div role="status">
                {elegida !== null &&
                  (elegida === actual.correcta ? (
                    <p>¡Bien! Empezaba con «{correcta}».</p>
                  ) : (
                    <p>Empezaba con «{correcta}».</p>
                  ))}
              </div>
              {fase === "respondida" && (
                <Boton ref={botonSiguiente} onClick={() => void siguienteRonda()}>
                  {ronda + 1 < total ? "Siguiente ronda" : "Ver resultado"}
                </Boton>
              )}
            </section>
          )}
        </>
      )}

      {etapa === "resultado" && (
        <>
          {fallo && (
            <div role="alert">
              <p>No pudimos guardar tu avance en este dispositivo. Igual puedes verlo aquí.</p>
            </div>
          )}
          <Safy pose="celebrando" tamano={90} animacion={premio ? "festejo" : undefined} />
          <Celebracion premio={premio} aprobada sonidos={activo?.sonidos ?? false} />
          <h2 ref={titulo} tabIndex={-1}>
            ¡Lección completada!
          </h2>
          {premio && <FranjaPremio premio={premio} aprobo />}
          <p>
            Acertaste {aciertos} de {total}
          </p>
          <p>Respondiste en {segundos(promedio)} s en promedio</p>
          <Boton onClick={() => navegar("/inicio")}>Continuar</Boton>
        </>
      )}

      {salir && (
        <CuadroConfirmacion
          titulo="¿Salir?"
          textoConfirmar="Salir"
          textoCancelar="Seguir jugando"
          alConfirmar={() => navegar("/inicio")}
          alCancelar={cancelarSalir}
        >
          <p>El juego empieza de nuevo la próxima vez.</p>
        </CuadroConfirmacion>
      )}
    </Pantalla>
  );
}
