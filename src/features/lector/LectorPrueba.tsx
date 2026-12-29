import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EnlaceBoton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { agrupar } from "../../motor/agrupar";
import { tamanoDeLetra } from "../../motor/escala";
import { componerRenglones } from "../../motor/renglones";
import type { PreferenciaLetra, Salto } from "../../motor/tipos";
import estilos from "./LectorPrueba.module.css";
import { TEXTO_DE_PRUEBA, TITULO_DE_PRUEBA } from "./textoDePrueba";

const SALTOS: Salto[] = [2, 3, 4];
const LETRAS: { valor: PreferenciaLetra; nombre: string }[] = [
  { valor: "pequena", nombre: "Pequeña" },
  { valor: "normal", nombre: "Normal" },
  { valor: "grande", nombre: "Grande" },
];
/** Se deja un pequeño margen para que el redondeo del navegador nunca desborde el renglón. */
const MARGEN = 0.98;

/**
 * «Lector de prueba» (Bolt 014): el texto agrupado y compuesto en renglones fijos, con la letra
 * escalada al ancho. Vista previa: todavía sin punto ni avance, y la elección no se guarda.
 */
export function LectorPrueba() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const [salto, setSalto] = useState<Salto>(2);
  const [letra, setLetra] = useState<PreferenciaLetra>("normal");
  const [tamano, setTamano] = useState(20);
  const contenedor = useRef<HTMLDivElement>(null);

  // Solo se recompone cuando cambia el texto, el salto o la letra; nunca por el tamaño de pantalla.
  const { grupos, porParrafo } = useMemo(() => {
    const grupos = agrupar(TEXTO_DE_PRUEBA, salto);
    const renglones = componerRenglones(grupos, salto, letra);
    const porParrafo = new Map<number, typeof renglones>();
    for (const r of renglones) {
      const parrafo = grupos[r.grupos[0] as number]?.parrafo ?? 0;
      porParrafo.set(parrafo, [...(porParrafo.get(parrafo) ?? []), r]);
    }
    return { grupos, porParrafo: [...porParrafo.values()] };
  }, [salto, letra]);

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

  return (
    <Pantalla>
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
      </div>
      <p className={estilos.titulo}>{TITULO_DE_PRUEBA}</p>
      <div ref={contenedor} className={estilos.texto} style={{ fontSize: `${tamano}px` }}>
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
                        className={n % 2 === 0 ? estilos.grupoPar : estilos.grupoImpar}
                        data-testid="grupo"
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
      </div>
    </Pantalla>
  );
}
