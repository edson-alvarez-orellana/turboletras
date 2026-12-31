import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { TextoCurso } from "../../contenido/textos";
import { Boton } from "../../diseno/Boton";
import { CuadroConfirmacion } from "../../diseno/CuadroConfirmacion";
import { agrupar } from "../../motor/agrupar";
import { type EstadoAvance, iniciarAvance, siguiente } from "../../motor/avance";
import {
  arrancar,
  type Cronometro,
  crearCronometro,
  pausar,
  tiempoActivo,
} from "../../motor/cronometro";
import { componerRenglones } from "../../motor/renglones";
import type { PreferenciaLetra } from "../../motor/tipos";
import estilos from "./LectorPrueba.module.css";
import { useEscalado } from "./useEscalado";
import { usePuntoGuia } from "./usePuntoGuia";

/** La Unidad 1 trabaja solo la guía: salto 2 fijo (una sola variable a la vez). */
const SALTO = 2;

/** Espacio o flecha pulsados sobre un control que ya los usa (botón, campo, enlace). */
const esControl = (e: EventTarget | null) =>
  e instanceof HTMLElement && !!e.closest("button, input, select, textarea, a, [contenteditable]");

export type LecturaGuiada = {
  /** Tiempo activo, sin pausas. */
  tiempoMs: number;
  palabras: number;
  palabrasPorGrupoMedia: number;
  /** Milisegundos en cada grupo; NaN si hubo una pausa en ese grupo. */
  intervalosMs: number[];
  /** Peso visual de cada grupo, en el mismo orden. */
  pesos: number[];
};

/**
 * Lector de las lecciones (Bolt 020): renglones fijos, punto rojo bajo el grupo actual, avance
 * manual con «Siguiente», Espacio, la flecha derecha o tocando el texto, y sin retroceso. Pausa con
 * el botón o al ocultar la pestaña. «Salir» pide confirmación con el tiempo detenido. Al pasar el
 * último grupo entrega el tiempo y los intervalos (para la regularidad del ritmo).
 */
export function LectorGuiado({
  texto,
  letra,
  alTerminar,
  alSalir,
}: {
  texto: TextoCurso;
  letra: PreferenciaLetra;
  alTerminar: (lectura: LecturaGuiada) => void;
  alSalir: () => void;
}) {
  const [avance, setAvance] = useState<EstadoAvance>(() => iniciarAvance(0));
  const [pausado, setPausado] = useState(false);
  const [salir, setSalir] = useState(false);
  const cronometro = useRef<Cronometro>(crearCronometro());
  const avanceRef = useRef<EstadoAvance>(avance);
  const contenedor = useRef<HTMLDivElement>(null);
  const puntoRef = useRef<HTMLSpanElement>(null);
  const botonSiguiente = useRef<HTMLButtonElement>(null);
  const botonSeguir = useRef<HTMLButtonElement>(null);
  /** Cuándo llegó el punto al grupo actual y si hubo pausa en él. */
  const marca = useRef(0);
  const conPausa = useRef(false);
  const intervalos = useRef<number[]>([]);
  const pausadoPorSalir = useRef(false);

  const { grupos, porParrafo } = useMemo(() => {
    const grupos = agrupar(texto.parrafos, SALTO);
    const renglones = componerRenglones(grupos, SALTO, letra);
    const mapa = new Map<number, typeof renglones>();
    for (const r of renglones) {
      const p = grupos[r.grupos[0] as number]?.parrafo ?? 0;
      mapa.set(p, [...(mapa.get(p) ?? []), r]);
    }
    return { grupos, porParrafo: [...mapa.values()] };
  }, [texto, letra]);

  const tamano = useEscalado(contenedor, porParrafo);
  usePuntoGuia({
    contenedor,
    punto: puntoRef,
    leyendo: true,
    pausado,
    indice: avance.indice,
    tamano,
  });

  // Mientras se lee, sin el encabezado de la app: su logo lleva un punto rojo (diseno-ui.md, 5.6).
  useLayoutEffect(() => {
    document.documentElement.dataset.modoLectura = "";
    return () => {
      delete document.documentElement.dataset.modoLectura;
    };
  }, []);

  // Empieza al montarse: el tiempo corre desde el primer grupo.
  useEffect(() => {
    const ahora = performance.now();
    cronometro.current = arrancar(crearCronometro(), ahora);
    marca.current = ahora;
    conPausa.current = false;
    intervalos.current = [];
    const inicio = iniciarAvance(grupos.length);
    avanceRef.current = inicio;
    setAvance(inicio);
  }, [grupos]);

  const avanzar = useCallback(() => {
    if (pausado || salir || avanceRef.current.terminado) return;
    const ahora = performance.now();
    intervalos.current.push(conPausa.current ? Number.NaN : ahora - marca.current);
    marca.current = ahora;
    conPausa.current = false;
    const e = siguiente(avanceRef.current);
    avanceRef.current = e;
    setAvance(e);
    if (e.terminado) {
      cronometro.current = pausar(cronometro.current, ahora);
      const palabras = grupos.reduce((s, g) => s + g.palabras.length, 0);
      alTerminar({
        tiempoMs: tiempoActivo(cronometro.current, ahora),
        palabras,
        palabrasPorGrupoMedia: grupos.length > 0 ? palabras / grupos.length : 0,
        intervalosMs: [...intervalos.current],
        pesos: grupos.map((g) => g.peso),
      });
    }
  }, [pausado, salir, grupos, alTerminar]);

  const pausarLectura = useCallback(() => {
    cronometro.current = pausar(cronometro.current, performance.now());
    conPausa.current = true;
    setPausado(true);
  }, []);
  const seguirLeyendo = useCallback(() => {
    cronometro.current = arrancar(cronometro.current, performance.now());
    setPausado(false);
  }, []);

  const abrirSalir = () => {
    pausadoPorSalir.current = !pausado;
    if (pausadoPorSalir.current) pausarLectura();
    setSalir(true);
  };
  const cancelarSalir = () => {
    setSalir(false);
    if (pausadoPorSalir.current) seguirLeyendo();
    pausadoPorSalir.current = false;
  };

  // Teclado: Espacio y flecha derecha avanzan (un avance por pulsación); en pausa, Espacio sigue
  // leyendo, como en el test. Espacio sobre un botón es de ese botón.
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || salir) return;
      const espacio = e.key === " " && !esControl(e.target);
      if (pausado) {
        if (espacio) {
          e.preventDefault();
          seguirLeyendo();
        }
        return;
      }
      if (e.key === "ArrowRight" || espacio) {
        e.preventDefault();
        avanzar();
      }
    };
    document.addEventListener("keydown", alPulsar);
    return () => document.removeEventListener("keydown", alPulsar);
  }, [pausado, salir, avanzar, seguirLeyendo]);

  // Si la página pasa a segundo plano, la lectura se pausa sola.
  useEffect(() => {
    if (pausado) return;
    const alCambiar = () => {
      if (document.visibilityState === "hidden") pausarLectura();
    };
    document.addEventListener("visibilitychange", alCambiar);
    return () => document.removeEventListener("visibilitychange", alCambiar);
  }, [pausado, pausarLectura]);

  // El foco acompaña: «Siguiente» al leer y «Seguir leyendo» en pausa.
  useEffect(() => {
    if (salir) return;
    (pausado ? botonSeguir : botonSiguiente).current?.focus();
  }, [pausado, salir]);

  const actual = avance.indice;
  const total = avance.total;
  const ultimo = total > 0 && actual === total - 1;

  return (
    <>
      <div className={estilos.barraArriba}>
        <button type="button" className={estilos.control} onClick={abrirSalir}>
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
        <button
          type="button"
          className={estilos.control}
          onClick={pausarLectura}
          disabled={pausado}
        >
          <span aria-hidden="true">⏸ </span>Pausa
        </button>
      </div>
      <div className={estilos.zona}>
        <p className={estilos.titulo}>{texto.titulo}</p>
        {/* Tocar el texto avanza un grupo; con teclado se usan Espacio y la flecha derecha. */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: el teclado se atiende en todo el documento */}
        {/* biome-ignore lint/a11y/noStaticElementInteractions: el toque es un atajo; «Siguiente» es el control */}
        <div
          ref={contenedor}
          className={`${estilos.texto} ${estilos.leyendo} ${estilos.tocable} ${pausado ? estilos.tapado : ""}`}
          style={{ fontSize: `${tamano}px` }}
          data-testid="texto-lector"
          onClick={avanzar}
        >
          {porParrafo.map((renglones) => (
            <p key={renglones[0]?.grupos[0]}>
              {renglones.map((r, k) => (
                <Fragment key={r.grupos[0]}>
                  {k > 0 && " "}
                  <span className={estilos.renglon} data-testid="renglon">
                    {r.grupos.map((n, j) => (
                      <Fragment key={n}>
                        {j > 0 && " "}
                        <span data-testid="grupo" data-actual={n === actual ? "true" : undefined}>
                          {grupos[n]?.texto}
                        </span>
                      </Fragment>
                    ))}
                  </span>
                </Fragment>
              ))}
            </p>
          ))}
          <span ref={puntoRef} className={estilos.punto} data-testid="punto" aria-hidden="true" />
        </div>
        {pausado && !salir && (
          <div className={estilos.aviso} role="status">
            <p>Lectura en pausa</p>
            <Boton ref={botonSeguir} onClick={seguirLeyendo}>
              Seguir leyendo
            </Boton>
          </div>
        )}
      </div>
      <div className={estilos.barraAbajo}>
        <button
          ref={botonSiguiente}
          type="button"
          className={estilos.siguiente}
          onClick={avanzar}
          disabled={pausado}
        >
          {ultimo ? "Terminé" : "Siguiente"}
          <span aria-hidden="true"> ▶</span>
        </button>
      </div>
      {salir && (
        <CuadroConfirmacion
          titulo="¿Salir?"
          textoConfirmar="Salir"
          textoCancelar="Seguir leyendo"
          alConfirmar={alSalir}
          alCancelar={cancelarSalir}
        >
          <p>La lección empieza de nuevo y no se guarda esta lectura.</p>
        </CuadroConfirmacion>
      )}
    </>
  );
}
