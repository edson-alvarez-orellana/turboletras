import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useDatos } from "../../app/DatosContexto";
import { Boton, EnlaceBoton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { agrupar } from "../../motor/agrupar";
import { anterior, type EstadoAvance, iniciarAvance, siguiente } from "../../motor/avance";
import {
  arrancar,
  type Cronometro,
  crearCronometro,
  pausar,
  tiempoActivo,
} from "../../motor/cronometro";
import { desplazamientoParaVer } from "../../motor/desplazamiento";
import { tamanoDeLetra } from "../../motor/escala";
import { formatoTiempo } from "../../motor/medidas";
import { posicionDelPunto } from "../../motor/punto";
import { componerRenglones } from "../../motor/renglones";
import { calcularResultado, type ModoLectura, type ResultadoLectura } from "../../motor/resultado";
import { PASO_PPM, PPM_INICIAL, PPM_MAXIMA, PPM_MINIMA, tiemposDelTexto } from "../../motor/ritmo";
import type { Caja, PreferenciaLetra, Salto } from "../../motor/tipos";
import estilos from "./LectorPrueba.module.css";
import { Preguntas } from "./Preguntas";
import { PREGUNTAS_DE_PRUEBA } from "./preguntasDePrueba";
import { Resultados } from "./Resultados";
import { TEXTO_DE_PRUEBA, TITULO_DE_PRUEBA } from "./textoDePrueba";

const SALTOS: Salto[] = [2, 3, 4];
const LETRAS: { valor: PreferenciaLetra; nombre: string }[] = [
  { valor: "pequena", nombre: "Pequeña" },
  { valor: "normal", nombre: "Normal" },
  { valor: "grande", nombre: "Grande" },
];
/** Se deja un pequeño margen para que el redondeo del navegador nunca desborde el renglón. */
const MARGEN = 0.98;
/** En esta pantalla se puede retroceder; en la Unidad 2 se bloqueará. */
const RETROCESO = { retrocesoPermitido: true };

type Modo = "vista" | "lectura" | "fin" | "preguntas" | "resultados";
const MODOS_LECTURA: { valor: ModoLectura; nombre: string }[] = [
  { valor: "manual", nombre: "Manual" },
  { valor: "automatico", nombre: "Automático" },
];

const caja = (r: DOMRect): Caja => ({
  izquierda: r.left,
  derecha: r.right,
  arriba: r.top,
  abajo: r.bottom,
});

const sinMovimiento = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Espacio o flecha pulsados sobre un control que ya los usa (botón, campo, enlace). */
const esControl = (e: EventTarget | null) =>
  e instanceof HTMLElement && !!e.closest("button, input, select, textarea, a, [contenteditable]");

/**
 * «Lector de prueba». En la vista previa (Bolt 014) se ve cómo quedan los grupos y los renglones.
 * Con «Empezar a leer» (Bolt 015) se lee con el punto rojo, avance manual, desplazamiento
 * automático y cronómetro con pausa. En modo automático (Bolt 016) el punto avanza solo; al
 * terminar hay preguntas y resultados con la comprensión. No se guarda nada.
 */
export function LectorPrueba() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const [salto, setSalto] = useState<Salto>(2);
  const { activo } = useDatos();
  // Empieza con el tamaño del perfil (Mi meta); cambiarlo aquí vale solo para esta lectura.
  const [letra, setLetra] = useState<PreferenciaLetra>(activo?.tamano_letra ?? "normal");
  const [tamano, setTamano] = useState(20);
  const [modo, setModo] = useState<Modo>("vista");
  const [avance, setAvance] = useState<EstadoAvance>(() => iniciarAvance(0));
  const [pausado, setPausado] = useState(false);
  const [tiempoFinal, setTiempoFinal] = useState(0);
  const [tipo, setTipo] = useState<ModoLectura>("manual");
  const [ppm, setPpm] = useState(PPM_INICIAL);
  const [resultado, setResultado] = useState<ResultadoLectura | null>(null);
  const cronometro = useRef<Cronometro>(crearCronometro());
  const avanceRef = useRef<EstadoAvance>(avance);
  const contenedor = useRef<HTMLDivElement>(null);
  const puntoRef = useRef<HTMLSpanElement>(null);
  const botonSiguiente = useRef<HTMLButtonElement>(null);
  const botonPausa = useRef<HTMLButtonElement>(null);
  const botonSeguir = useRef<HTMLButtonElement>(null);
  const botonEmpezar = useRef<HTMLButtonElement>(null);
  const tituloFin = useRef<HTMLHeadingElement>(null);
  /** Para no mover el foco al abrir la pantalla (lo tiene el título). */
  const modoAnterior = useRef<Modo>("vista");

  const leyendo = modo === "lectura";
  const automatico = tipo === "automatico";

  // Solo se recompone cuando cambia el texto, el salto o la letra; nunca por el tamaño de pantalla.
  const { grupos, renglones, porParrafo } = useMemo(() => {
    const grupos = agrupar(TEXTO_DE_PRUEBA, salto);
    const renglones = componerRenglones(grupos, salto, letra);
    const porParrafo = new Map<number, typeof renglones>();
    for (const r of renglones) {
      const parrafo = grupos[r.grupos[0] as number]?.parrafo ?? 0;
      porParrafo.set(parrafo, [...(porParrafo.get(parrafo) ?? []), r]);
    }
    return { grupos, renglones, porParrafo: [...porParrafo.values()] };
  }, [salto, letra]);

  /** Tiempo de cada grupo en modo automático (motor-lector.md, 2.5). */
  const tiempos = useMemo(() => tiemposDelTexto(grupos, renglones, ppm), [grupos, renglones, ppm]);
  const palabras = useMemo(() => grupos.reduce((s, g) => s + g.palabras.length, 0), [grupos]);

  /** Mide el renglón más ancho con la letra actual y escala para que llene el ancho. */
  const escalar = useCallback(() => {
    const c = contenedor.current;
    if (!c || c.clientWidth === 0) return;
    const actual = Number.parseFloat(getComputedStyle(c).fontSize);
    let mayor = 0;
    for (const r of c.querySelectorAll('[data-testid="renglon"]')) {
      const rango = document.createRange();
      rango.selectNodeContents(r);
      mayor = Math.max(mayor, rango.getBoundingClientRect().width);
    }
    const nuevo = tamanoDeLetra({
      anchoMedido: mayor,
      tamanoMedido: actual,
      anchoDisponible: c.clientWidth * MARGEN,
    });
    const redondeado = Math.floor(nuevo * 10) / 10;
    // Una diferencia de una décima no cambia nada a la vista y evita oscilar entre dos tamaños.
    setTamano((t) => (Math.abs(t - redondeado) <= 0.15 ? t : redondeado));
  }, []);

  // Se mide con Literata ya cargada (se pide explícitamente: `ready` solo espera lo ya pedido),
  // y otra vez cada vez que cambia la composición.
  // biome-ignore lint/correctness/useExhaustiveDependencies: la composición es el motivo para volver a medir
  useEffect(() => {
    let vigente = true;
    const medir = () => {
      if (vigente) escalar();
    };
    document.fonts
      .load('1em "Literata"')
      .then(() => document.fonts.ready)
      .then(medir, medir);
    return () => {
      vigente = false;
    };
  }, [porParrafo, escalar]);

  // Girar o redimensionar solo reescala la letra: los renglones no cambian.
  useEffect(() => {
    const c = contenedor.current;
    if (!c || typeof ResizeObserver === "undefined") return;
    // Solo importa el ancho: el alto cambia con la propia letra y no debe volver a escalar.
    let ultimoAncho = -1;
    const observador = new ResizeObserver(([entrada]) => {
      const ancho = entrada?.contentRect.width ?? 0;
      if (Math.abs(ancho - ultimoAncho) < 0.5) return;
      ultimoAncho = ancho;
      escalar();
    });
    observador.observe(c);
    return () => observador.disconnect();
  }, [escalar]);

  /** Pone el punto bajo el centro del grupo actual (motor-lector.md, 2.3). */
  const colocarPunto = useCallback(() => {
    const c = contenedor.current;
    const p = puntoRef.current;
    const g = c?.querySelector<HTMLElement>('[data-actual="true"]');
    if (!c || !p || !g) return;
    const { x, y } = posicionDelPunto(
      caja(g.getBoundingClientRect()),
      caja(c.getBoundingClientRect()),
    );
    // El contenedor puede tener desplazamiento lateral (red de seguridad de la letra pequeña).
    const left = x + c.scrollLeft - p.offsetWidth / 2;
    p.style.transform = `translate(${left}px, ${y + c.scrollTop}px)`;
  }, []);

  /** Desplaza la ventana para que el renglón actual quede en la franja cómoda. */
  const desplazar = useCallback(() => {
    const g = contenedor.current?.querySelector<HTMLElement>('[data-actual="true"]');
    const r = (g?.closest('[data-testid="renglon"]') ?? g)?.getBoundingClientRect();
    if (!r) return;
    const nuevo = desplazamientoParaVer({
      arribaRenglon: r.top + scrollY,
      abajoRenglon: r.bottom + scrollY,
      altoVisible: innerHeight,
      desplazamientoActual: scrollY,
    });
    if (nuevo !== null) scrollTo({ top: nuevo, behavior: sinMovimiento() ? "instant" : "smooth" });
  }, []);

  // Mientras se lee, la pantalla queda calmada: sin el encabezado de la app (diseno-ui.md, 5.6).
  // Antes de medir y desplazar, para calcular ya sin el encabezado.
  useLayoutEffect(() => {
    if (!leyendo) return;
    document.documentElement.dataset.modoLectura = "";
    return () => {
      delete document.documentElement.dataset.modoLectura;
    };
  }, [leyendo]);

  // Cada vez que cambia el grupo, la letra o se sale de la pausa: punto y desplazamiento.
  // biome-ignore lint/correctness/useExhaustiveDependencies: el grupo, la letra y la pausa son los motivos
  useLayoutEffect(() => {
    if (!leyendo || pausado) return;
    colocarPunto();
    desplazar();
  }, [leyendo, pausado, avance.indice, tamano, colocarPunto, desplazar]);

  // Si el texto cambia de tamaño (giro, ventana, la letra termina de cargar), el punto se reubica.
  useEffect(() => {
    const c = contenedor.current;
    if (!leyendo || !c) return;
    const reubicar = () => {
      colocarPunto();
      desplazar();
    };
    const observador = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(reubicar);
    observador?.observe(c);
    document.fonts.addEventListener("loadingdone", reubicar);
    addEventListener("resize", reubicar);
    return () => {
      observador?.disconnect();
      document.fonts.removeEventListener("loadingdone", reubicar);
      removeEventListener("resize", reubicar);
    };
  }, [leyendo, colocarPunto, desplazar]);

  /**
   * El estado del avance se lleva también en una referencia: varios toques en la misma tarea del
   * navegador avanzan uno cada uno, y el fin se decide en el mismo toque que lo provoca.
   */
  const cambiarAvance = useCallback((e: EstadoAvance) => {
    avanceRef.current = e;
    setAvance(e);
  }, []);

  const avanzar = useCallback(() => {
    if (pausado || avanceRef.current.terminado) return;
    const e = siguiente(avanceRef.current);
    cambiarAvance(e);
    if (e.terminado) {
      // Al pasar del último grupo, el tiempo se detiene y se muestra el fin.
      const ahora = performance.now();
      cronometro.current = pausar(cronometro.current, ahora);
      setTiempoFinal(tiempoActivo(cronometro.current, ahora));
      setModo("fin");
    }
  }, [pausado, cambiarAvance]);

  const retroceder = useCallback(() => {
    if (pausado) return;
    cambiarAvance(anterior(avanceRef.current, RETROCESO));
  }, [pausado, cambiarAvance]);

  // Tocar «Atrás» no deja el foco donde estorba: en automático vuelve a «Pausa» (así Espacio
  // sigue pausando) y, si «Atrás» queda deshabilitado en el primer grupo, pasa a «Siguiente».
  const tocarAtras = () => {
    retroceder();
    if (automatico) botonPausa.current?.focus();
    else if (avanceRef.current.indice === 0) botonSiguiente.current?.focus();
  };

  const pausarLectura = useCallback(() => {
    cronometro.current = pausar(cronometro.current, performance.now());
    setPausado(true);
  }, []);

  const seguirLeyendo = useCallback(() => {
    cronometro.current = arrancar(cronometro.current, performance.now());
    setPausado(false);
  }, []);

  const empezar = () => {
    cronometro.current = arrancar(crearCronometro(), performance.now());
    cambiarAvance(iniciarAvance(grupos.length));
    setPausado(false);
    setModo("lectura");
  };

  /** «Salir» y «Leer otra vez»: de vuelta a la vista previa, sin guardar nada. */
  const aLaVista = () => {
    cronometro.current = crearCronometro();
    setPausado(false);
    setResultado(null);
    setModo("vista");
  };

  /** Después de las preguntas: comprensión y, solo en manual, la velocidad medida. */
  const terminarPreguntas = (aciertos: number) => {
    setResultado(
      calcularResultado({
        modo: tipo,
        palabras,
        tiempoMs: tiempoFinal,
        aciertos,
        preguntas: PREGUNTAS_DE_PRUEBA.length,
        ppmConfigurada: automatico ? ppm : undefined,
      }),
    );
    setModo("resultados");
  };

  // En automático el punto avanza solo: cada grupo espera su tiempo. Al retroceder o al seguir
  // después de una pausa, el grupo vuelve a contar su tiempo completo. Al salir no queda nada.
  useEffect(() => {
    if (!leyendo || !automatico || pausado || avance.terminado) return;
    const espera = setTimeout(avanzar, tiempos[avance.indice] ?? 0);
    return () => clearTimeout(espera);
  }, [leyendo, automatico, pausado, avance.indice, avance.terminado, tiempos, avanzar]);

  // Teclado. Manual: Espacio y flecha derecha avanzan, flecha izquierda retrocede. Automático:
  // Espacio pausa o sigue, flecha izquierda retrocede. Espacio sobre un botón es de ese botón (si
  // no, el botón con el foco actuaría dos veces).
  useEffect(() => {
    if (!leyendo) return;
    const alPulsar = (e: KeyboardEvent) => {
      // Una tecla apretada sin soltar no debe avanzar decenas de grupos: un avance por pulsación.
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      if (automatico) {
        if (e.key === " " && !esControl(e.target)) {
          e.preventDefault();
          if (pausado) seguirLeyendo();
          else pausarLectura();
        } else if (e.key === "ArrowLeft" && !pausado) {
          e.preventDefault();
          retroceder();
        }
        return;
      }
      if (pausado) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        avanzar();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        retroceder();
      } else if (e.key === " " && !esControl(e.target)) {
        e.preventDefault();
        avanzar();
      }
    };
    document.addEventListener("keydown", alPulsar);
    return () => document.removeEventListener("keydown", alPulsar);
  }, [leyendo, automatico, pausado, avanzar, retroceder, pausarLectura, seguirLeyendo]);

  // Si la página pasa a segundo plano (otra app, otra pestaña), la lectura se pausa sola.
  useEffect(() => {
    if (!leyendo || pausado) return;
    const alCambiar = () => {
      if (document.visibilityState === "hidden") pausarLectura();
    };
    document.addEventListener("visibilitychange", alCambiar);
    return () => document.removeEventListener("visibilitychange", alCambiar);
  }, [leyendo, pausado, pausarLectura]);

  // El foco acompaña al modo: «Siguiente» al leer, «Seguir leyendo» en pausa, el título al terminar.
  useEffect(() => {
    const antes = modoAnterior.current;
    modoAnterior.current = modo;
    if (modo === "lectura" && !pausado) (botonSiguiente.current ?? botonPausa.current)?.focus();
    else if (modo === "lectura" && pausado) botonSeguir.current?.focus();
    else if (modo === "fin") {
      scrollTo({ top: 0, behavior: "instant" });
      tituloFin.current?.focus();
    } else if (modo === "preguntas" || modo === "resultados") {
      // Cada una pone el foco en su encabezado.
      scrollTo({ top: 0, behavior: "instant" });
    } else if (antes !== "vista") botonEmpezar.current?.focus();
  }, [modo, pausado]);

  const actual = avance.indice;
  const total = avance.total;

  return (
    <Pantalla>
      {modo === "vista" && (
        <>
          <EnlaceBoton to="/inicio" variante="volver">
            ← Volver
          </EnlaceBoton>
          <h2 ref={titulo} tabIndex={-1}>
            Lector de prueba
          </h2>
          <p>Vista previa: así se agrupan las palabras y se arman los renglones.</p>
          <div className={estilos.controles}>
            <fieldset className={estilos.grupo}>
              <legend>Salto</legend>
              <div className={estilos.opciones}>
                {SALTOS.map((s) => (
                  <label key={s} className={estilos.opcion}>
                    <input
                      type="radio"
                      name="salto"
                      checked={salto === s}
                      onChange={() => setSalto(s)}
                    />
                    {s}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className={estilos.grupo}>
              <legend>Tamaño de letra</legend>
              <div className={estilos.opciones}>
                {LETRAS.map((l) => (
                  <label key={l.valor} className={estilos.opcion}>
                    <input
                      type="radio"
                      name="letra"
                      checked={letra === l.valor}
                      onChange={() => setLetra(l.valor)}
                    />
                    {l.nombre}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className={estilos.grupo}>
              <legend>Modo</legend>
              <div className={estilos.opciones}>
                {MODOS_LECTURA.map((m) => (
                  <label key={m.valor} className={estilos.opcion}>
                    <input
                      type="radio"
                      name="modo"
                      checked={tipo === m.valor}
                      onChange={() => setTipo(m.valor)}
                    />
                    {m.nombre}
                  </label>
                ))}
              </div>
            </fieldset>
            {automatico && (
              <div className={estilos.grupo}>
                <label className={estilos.etiqueta} htmlFor="velocidad">
                  Velocidad
                </label>
                <div className={estilos.velocidad}>
                  <input
                    id="velocidad"
                    type="range"
                    min={PPM_MINIMA}
                    max={PPM_MAXIMA}
                    step={PASO_PPM}
                    value={ppm}
                    aria-valuetext={`${ppm} PPM`}
                    onChange={(e) => setPpm(Number(e.target.value))}
                  />
                  <output htmlFor="velocidad">{ppm} PPM</output>
                </div>
              </div>
            )}
          </div>
          <Boton ref={botonEmpezar} onClick={empezar}>
            Empezar a leer
          </Boton>
        </>
      )}

      {leyendo && (
        <div className={estilos.barraArriba}>
          <button type="button" className={estilos.control} onClick={aLaVista}>
            <span aria-hidden="true">✕ </span>Salir
          </button>
          <div
            className={estilos.progreso}
            role="progressbar"
            aria-label="Progreso de la lectura"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={actual + 1}
            aria-valuetext={`${actual + 1} de ${total}`}
          >
            <div
              className={estilos.progresoLleno}
              style={{ width: `${total > 0 ? ((actual + 1) / total) * 100 : 0}%` }}
            />
          </div>
          {!automatico && (
            <button
              type="button"
              className={estilos.control}
              onClick={pausarLectura}
              disabled={pausado}
            >
              <span aria-hidden="true">⏸ </span>Pausa
            </button>
          )}
        </div>
      )}

      {modo === "fin" && (
        <div className={estilos.fin}>
          <h2 ref={tituloFin} tabIndex={-1}>
            ¡Terminaste!
          </h2>
          <p>Leíste el texto en {formatoTiempo(tiempoFinal)}</p>
          <Boton onClick={() => setModo("preguntas")}>Responder preguntas</Boton>
          <Boton variante="secundario" onClick={aLaVista}>
            Leer otra vez
          </Boton>
          <EnlaceBoton to="/inicio" variante="secundario">
            Volver
          </EnlaceBoton>
        </div>
      )}

      {modo === "preguntas" && (
        <Preguntas preguntas={PREGUNTAS_DE_PRUEBA} alTerminar={terminarPreguntas} />
      )}

      {modo === "resultados" && resultado && (
        <Resultados resultado={resultado} alLeerOtraVez={aLaVista} />
      )}

      <div className={estilos.zona} hidden={modo !== "vista" && !leyendo}>
        <p className={estilos.titulo}>{TITULO_DE_PRUEBA}</p>
        {/* Tocar el texto avanza un grupo; con teclado se usan Espacio y las flechas (arriba). */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: el teclado se atiende en todo el documento */}
        {/* biome-ignore lint/a11y/noStaticElementInteractions: el toque es un atajo; «Siguiente» es el control */}
        <div
          ref={contenedor}
          className={`${estilos.texto} ${leyendo ? estilos.leyendo : ""} ${leyendo && !automatico ? estilos.tocable : ""} ${pausado ? estilos.tapado : ""}`}
          style={{ fontSize: `${tamano}px` }}
          data-testid={leyendo ? "texto-lector" : undefined}
          onClick={leyendo && !automatico ? avanzar : undefined}
        >
          {porParrafo.map((renglones) => (
            <p key={renglones[0]?.grupos[0]}>
              {renglones.map((r, k) => (
                <Fragment key={r.grupos[0]}>
                  {/* Un espacio real entre renglones, para copiar y para lectores de pantalla. */}
                  {k > 0 && " "}
                  <span className={estilos.renglon} data-testid="renglon">
                    {r.grupos.map((n, k) => (
                      <Fragment key={n}>
                        {k > 0 && " "}
                        <span
                          className={
                            leyendo
                              ? undefined
                              : n % 2 === 0
                                ? estilos.grupoPar
                                : estilos.grupoImpar
                          }
                          data-testid="grupo"
                          data-actual={leyendo && n === actual ? "true" : undefined}
                        >
                          {grupos[n]?.texto}
                        </span>
                      </Fragment>
                    ))}
                  </span>
                </Fragment>
              ))}
            </p>
          ))}
          {leyendo && (
            <span ref={puntoRef} className={estilos.punto} data-testid="punto" aria-hidden="true" />
          )}
        </div>
        {leyendo && pausado && (
          <div className={estilos.aviso} role="status">
            <p>Lectura en pausa</p>
            <Boton ref={botonSeguir} onClick={seguirLeyendo}>
              Seguir leyendo
            </Boton>
          </div>
        )}
      </div>

      {leyendo && (
        <div className={estilos.barraAbajo}>
          <button
            type="button"
            className={estilos.control}
            onClick={tocarAtras}
            disabled={pausado || actual === 0}
          >
            <span aria-hidden="true">◀ </span>Atrás
          </button>
          {automatico ? (
            <button
              ref={botonPausa}
              type="button"
              className={estilos.siguiente}
              onClick={pausarLectura}
              disabled={pausado}
            >
              <span aria-hidden="true">⏸ </span>Pausa
            </button>
          ) : (
            <button
              ref={botonSiguiente}
              type="button"
              className={estilos.siguiente}
              onClick={avanzar}
              disabled={pausado}
            >
              Siguiente<span aria-hidden="true"> ▶</span>
            </button>
          )}
        </div>
      )}
    </Pantalla>
  );
}
