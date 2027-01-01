import { type RefObject, useCallback, useEffect, useLayoutEffect, useState } from "react";
import { tamanoDeLetra } from "../../motor/escala";

/** Se deja un pequeño margen para que el redondeo del navegador nunca desborde el renglón. */
const MARGEN = 0.98;

/** El ancho del renglón más largo, tal como se ve ahora. */
function anchoMayor(c: HTMLElement): number {
  let mayor = 0;
  for (const r of c.querySelectorAll('[data-testid="renglon"]')) {
    const rango = document.createRange();
    rango.selectNodeContents(r);
    mayor = Math.max(mayor, rango.getBoundingClientRect().width);
  }
  return mayor;
}

/**
 * Tamaño de letra para que el renglón más ancho llene el contenedor (motor-lector.md, 2.4). Se mide
 * con Literata ya cargada, otra vez cada vez que cambia la composición y cada vez que cambia el ancho
 * del contenedor (girar el teléfono, redimensionar). Lo comparten el test de lectura, «Probar el
 * lector» y las lecciones (Bolt 020). `activo` en falso: el contenedor no está en pantalla.
 */
export function useEscalado(
  contenedor: RefObject<HTMLElement | null>,
  composicion: unknown,
  activo = true,
): number {
  const [tamano, setTamano] = useState(20);

  const escalar = useCallback(() => {
    const c = contenedor.current;
    if (!c || c.clientWidth === 0) return;
    const actual = Number.parseFloat(getComputedStyle(c).fontSize);
    const mayor = anchoMayor(c);
    const nuevo = tamanoDeLetra({
      anchoMedido: mayor,
      tamanoMedido: actual,
      anchoDisponible: c.clientWidth * MARGEN,
    });
    const redondeado = Math.floor(nuevo * 10) / 10;
    // Una diferencia de una décima no cambia nada a la vista y evita oscilar entre dos tamaños.
    setTamano((t) => (Math.abs(t - redondeado) <= 0.15 ? t : redondeado));
  }, [contenedor]);

  // El ancho de la letra no siempre es proporcional al tamaño (el redondeo de cada sistema): con
  // la letra nueva ya puesta se mide otra vez y, si un renglón se sale, se achica antes de pintar.
  // Solo achica: así no puede oscilar entre crecer y achicarse.
  useLayoutEffect(() => {
    const c = contenedor.current;
    if (!activo || !c || c.clientWidth === 0) return;
    const mayor = anchoMayor(c);
    if (mayor <= c.clientWidth) return;
    const ajustado = tamanoDeLetra({
      anchoMedido: mayor,
      tamanoMedido: tamano,
      anchoDisponible: c.clientWidth * MARGEN,
    });
    const menor = Math.floor(ajustado * 10) / 10;
    if (menor < tamano) setTamano(menor);
  }, [tamano, activo, contenedor]);

  // `ready` solo espera lo ya pedido: Literata se pide explícitamente.
  // biome-ignore lint/correctness/useExhaustiveDependencies: la composición es el motivo para volver a medir
  useEffect(() => {
    if (!activo) return;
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
  }, [composicion, activo, escalar]);

  // Girar o redimensionar solo reescala la letra: los renglones no cambian.
  useEffect(() => {
    const c = contenedor.current;
    if (!activo || !c || typeof ResizeObserver === "undefined") return;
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
  }, [contenedor, activo, escalar]);

  return tamano;
}
