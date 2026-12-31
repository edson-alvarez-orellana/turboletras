import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { contarPalabras, TEST_INICIAL } from "../../contenido/textos";
import { Boton } from "../../diseno/Boton";
import { CuadroConfirmacion } from "../../diseno/CuadroConfirmacion";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { agrupar } from "../../motor/agrupar";
import { arrancar, crearCronometro, pausar, tiempoActivo } from "../../motor/cronometro";
import { tamanoDeLetra } from "../../motor/escala";
import { componerRenglones } from "../../motor/renglones";
import { calcularResultado, type ResultadoLectura } from "../../motor/resultado";
import estilos from "../lector/LectorPrueba.module.css";
import { Preguntas } from "../lector/Preguntas";
import { Resultados } from "../lector/Resultados";

type Etapa = "explicacion" | "lectura" | "preguntas" | "resultados";
const LECCION = "u0-l1";
const esControl = (e: EventTarget | null) =>
  e instanceof HTMLElement && !!e.closest("button, input, select, textarea, a");

/**
 * Test de lectura del punto de partida (Bolt 018, J-0.1): explicación, lectura SIN guía (sin punto
 * ni cronómetro a la vista), 5 preguntas y resultados. Se guarda una sola vez, al ver los resultados;
 * salir antes no guarda nada.
 */
export function TestLectura() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const { activo, repositorio } = useDatos();
  const navegar = useNavigate();
  const [etapa, setEtapa] = useState<Etapa>("explicacion");
  const [pausado, setPausado] = useState(false);
  const [salir, setSalir] = useState(false);
  const [resultado, setResultado] = useState<ResultadoLectura | null>(null);
  const [fallo, setFallo] = useState(false);
  const [tiempo, setTiempo] = useState(0);
  const [tamano, setTamano] = useState(20);
  const [guardando, setGuardando] = useState(false);
  const crono = useRef(crearCronometro());
  // Si «Salir» pausó la lectura, «Seguir con el test» la reanuda; si ya estaba en pausa, sigue así.
  const pausadoPorSalir = useRef(false);
  const botonTermine = useRef<HTMLButtonElement>(null);
  const botonSeguir = useRef<HTMLButtonElement>(null);
  const contenedor = useRef<HTMLDivElement>(null);
  const letra = activo?.tamano_letra ?? "normal";

  // Renglones fijos del lector (motor-lector.md, 2.4), agrupados por párrafo para conservarlos.
  const porParrafo = useMemo(() => {
    const grupos = agrupar(TEST_INICIAL.parrafos, 2);
    const renglones = componerRenglones(grupos, 2, letra);
    const mapa = new Map<number, string[]>();
    for (const r of renglones) {
      const p = grupos[r.grupos[0] as number]?.parrafo ?? 0;
      mapa.set(p, [...(mapa.get(p) ?? []), r.grupos.map((n) => grupos[n]?.texto ?? "").join(" ")]);
    }
    return [...mapa.values()];
  }, [letra]);
  const palabras = contarPalabras(TEST_INICIAL);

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
      anchoDisponible: c.clientWidth * 0.98,
    });
    const r = Math.floor(nuevo * 10) / 10;
    setTamano((t) => (Math.abs(t - r) <= 0.15 ? t : r));
  }, []);

  useEffect(() => {
    if (etapa !== "lectura") return;
    let vigente = true;
    const medir = () => vigente && escalar();
    document.fonts
      .load('1em "Literata"')
      .then(() => document.fonts.ready)
      .then(medir, medir);
    return () => {
      vigente = false;
    };
  }, [etapa, escalar]);

  const pausarL = useCallback(() => {
    crono.current = pausar(crono.current, performance.now());
    setPausado(true);
  }, []);
  const seguir = useCallback(() => {
    crono.current = arrancar(crono.current, performance.now());
    setPausado(false);
  }, []);

  // Mientras se lee, sin el encabezado de la app: su logo lleva un punto rojo (diseno-ui.md, 5.6).
  useLayoutEffect(() => {
    if (etapa !== "lectura") return;
    document.documentElement.dataset.modoLectura = "";
    return () => {
      delete document.documentElement.dataset.modoLectura;
    };
  }, [etapa]);

  // El foco acompaña a la lectura: «Terminé» al leer y «Seguir leyendo» en pausa.
  useEffect(() => {
    if (etapa !== "lectura" || salir) return;
    (pausado ? botonSeguir : botonTermine).current?.focus();
  }, [etapa, pausado, salir]);

  useEffect(() => {
    if (etapa !== "lectura") return;
    const tecla = (e: KeyboardEvent) => {
      if (salir || e.key !== " " || esControl(e.target) || e.repeat) return;
      e.preventDefault();
      if (pausado) seguir();
      else pausarL();
    };
    const vis = () => {
      if (document.visibilityState === "hidden" && !pausado) pausarL();
    };
    document.addEventListener("keydown", tecla);
    document.addEventListener("visibilitychange", vis);
    return () => {
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("visibilitychange", vis);
    };
  }, [etapa, pausado, salir, pausarL, seguir]);

  const empezar = () => {
    crono.current = arrancar(crearCronometro(), performance.now());
    setPausado(false);
    setEtapa("lectura");
  };
  const termine = () => {
    const ahora = performance.now();
    crono.current = pausar(crono.current, ahora);
    setTiempo(tiempoActivo(crono.current, ahora));
    setEtapa("preguntas");
  };
  const abrirSalir = () => {
    pausadoPorSalir.current = etapa === "lectura" && !pausado;
    if (pausadoPorSalir.current) pausarL();
    setSalir(true);
  };
  const cancelarSalir = () => {
    setSalir(false);
    if (pausadoPorSalir.current) seguir();
    pausadoPorSalir.current = false;
  };

  // Los resultados se muestran cuando ya se intentó guardar: si falla, el aviso se ve con ellos.
  const alTerminar = async (aciertos: number, elegidas: number[]) => {
    if (guardando) return;
    const r = calcularResultado({
      modo: "libre",
      palabras,
      tiempoMs: tiempo,
      aciertos,
      preguntas: TEST_INICIAL.preguntas.length,
    });
    if (!activo || elegidas.length !== TEST_INICIAL.preguntas.length) {
      setFallo(true);
      setResultado(r);
      setEtapa("resultados");
      return;
    }
    setGuardando(true);
    const res = await repositorio.guardarLectura(
      activo.id,
      {
        texto_id: TEST_INICIAL.id,
        leccion_id: LECCION,
        palabras,
        tiempo_ms: tiempo,
        ppm: r.ppm,
        comprension_pct: r.comprensionPct,
        ppm_efectiva: r.ppmEfectiva,
        modo: "libre",
        tamano_salto: null,
        palabras_por_grupo_media: null,
        con_guia: false,
        ppm_configurada: null,
        es_test: true,
        fiable: r.fiable,
        creado_en: new Date().toISOString(),
      },
      TEST_INICIAL.preguntas.map((p, i) => ({
        pregunta_id: p.id,
        opcion_elegida: elegidas[i] as number,
        correcta: elegidas[i] === p.correcta,
      })),
      LECCION,
    );
    setFallo(!res.ok);
    setGuardando(false);
    setResultado(r);
    setEtapa("resultados");
  };

  const botonSalir = (
    <button type="button" className={estilos.control} onClick={abrirSalir}>
      <span aria-hidden="true">✕ </span>Salir
    </button>
  );

  return (
    <Pantalla>
      {etapa === "explicacion" && (
        <>
          <Safy pose="saludo" tamano={110} />
          <h2 ref={titulo} tabIndex={-1}>
            Test de lectura
          </h2>
          <p>
            Es una lectura corta, sin guía. Aquí no hay notas malas: lee como siempre, a tu ritmo.
            Al final hay 5 preguntas.
          </p>
          <Boton onClick={empezar}>Empezar a leer</Boton>
          {botonSalir}
        </>
      )}
      {etapa === "lectura" && (
        <>
          <div className={estilos.barraArriba}>
            {botonSalir}
            <button type="button" className={estilos.control} onClick={pausarL} disabled={pausado}>
              <span aria-hidden="true">⏸ </span>Pausa
            </button>
          </div>
          <p className={estilos.titulo}>{TEST_INICIAL.titulo}</p>
          <div
            ref={contenedor}
            className={`${estilos.texto} ${pausado ? estilos.tapado : ""}`}
            style={{ fontSize: `${tamano}px` }}
            data-testid="texto-lector"
          >
            {porParrafo.map((rs) => (
              <p key={rs[0]}>
                {rs.map((r, k) => (
                  <Fragment key={r}>
                    {k > 0 && " "}
                    <span className={estilos.renglon} data-testid="renglon">
                      {r}
                    </span>
                  </Fragment>
                ))}
              </p>
            ))}
          </div>
          {pausado && (
            <div className={estilos.aviso} role="status">
              <p>Lectura en pausa</p>
              <Boton ref={botonSeguir} onClick={seguir}>
                Seguir leyendo
              </Boton>
            </div>
          )}
          <Boton ref={botonTermine} onClick={termine}>
            Terminé
          </Boton>
        </>
      )}
      {etapa === "preguntas" && (
        <>
          {botonSalir}
          <Preguntas preguntas={TEST_INICIAL.preguntas} alTerminar={alTerminar} />
        </>
      )}
      {etapa === "resultados" && resultado && (
        <>
          {fallo && (
            <div role="alert">
              <p>No pudimos guardar tu resultado en este dispositivo. Igual puedes verlo aquí.</p>
            </div>
          )}
          <Resultados resultado={resultado} alContinuar={() => navegar("/inicio")} />
        </>
      )}
      {salir && (
        <CuadroConfirmacion
          titulo="¿Salir?"
          textoConfirmar="Salir"
          textoCancelar="Seguir con el test"
          alConfirmar={() => navegar("/inicio")}
          alCancelar={cancelarSalir}
        >
          <p>El test empieza de nuevo</p>
        </CuadroConfirmacion>
      )}
    </Pantalla>
  );
}
