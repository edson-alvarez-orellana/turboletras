import type { Caja, Punto } from "./tipos";

/**
 * Centro visual del grupo, justo debajo del renglón, relativo al contenedor (motor-lector.md, 2.3).
 * `x` es el centro del punto; `y`, su borde de arriba (1 px por debajo del grupo).
 */
export function posicionDelPunto(grupo: Caja, contenedor: Caja): Punto {
  return {
    x: (grupo.izquierda + grupo.derecha) / 2 - contenedor.izquierda,
    y: grupo.abajo - contenedor.arriba + 1,
  };
}
