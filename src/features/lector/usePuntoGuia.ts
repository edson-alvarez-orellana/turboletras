import { type RefObject, useCallback, useEffect, useLayoutEffect } from "react";
import { desplazamientoParaVer } from "../../motor/desplazamiento";
import { posicionDelPunto } from "../../motor/punto";
import type { Caja } from "../../motor/tipos";

const caja = (r: DOMRect): Caja => ({
  izquierda: r.left,
  derecha: r.right,
  arriba: r.top,
  abajo: r.bottom,
});

const sinMovimiento = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * El punto rojo bajo el grupo actual (`data-actual="true"`) y el desplazamiento para que su renglón
 * quede a la vista (motor-lector.md, 2.3). Se reubica al cambiar de grupo, de tamaño, al salir de la
 * pausa y cuando el texto cambia de tamaño. Lo comparten «Probar el lector» y las lecciones.
 */
export function usePuntoGuia(opciones: {
  contenedor: RefObject<HTMLElement | null>;
  punto: RefObject<HTMLElement | null>;
  leyendo: boolean;
  pausado: boolean;
  indice: number;
  tamano: number;
}) {
  const { contenedor, punto, leyendo, pausado, indice, tamano } = opciones;

  const colocarPunto = useCallback(() => {
    const c = contenedor.current;
    const p = punto.current;
    const g = c?.querySelector<HTMLElement>('[data-actual="true"]');
    if (!c || !p || !g) return;
    const { x, y } = posicionDelPunto(
      caja(g.getBoundingClientRect()),
      caja(c.getBoundingClientRect()),
    );
    // El contenedor puede tener desplazamiento lateral (red de seguridad de la letra pequeña).
    const left = x + c.scrollLeft - p.offsetWidth / 2;
    p.style.transform = `translate(${left}px, ${y + c.scrollTop}px)`;
  }, [contenedor, punto]);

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
  }, [contenedor]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: el grupo, la letra y la pausa son los motivos
  useLayoutEffect(() => {
    if (!leyendo || pausado) return;
    colocarPunto();
    desplazar();
  }, [leyendo, pausado, indice, tamano, colocarPunto, desplazar]);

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
  }, [contenedor, leyendo, colocarPunto, desplazar]);
}
