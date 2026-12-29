/**
 * Tiempo activo de lectura, sin las pausas (motor-lector.md, sección 1). Funciones puras con el
 * reloj inyectado: la app pasa `performance.now()`, que no salta si cambia la hora del sistema.
 */
export type Cronometro = { acumuladoMs: number; enMarchaDesde: number | null };

export function crearCronometro(): Cronometro {
  return { acumuladoMs: 0, enMarchaDesde: null };
}

/** Arranca o reanuda. Si ya está en marcha, no reinicia el tramo. */
export function arrancar(c: Cronometro, ahora: number): Cronometro {
  if (c.enMarchaDesde !== null) return c;
  return { ...c, enMarchaDesde: ahora };
}

/** Acumula el tramo en marcha y se detiene. Si ya estaba detenido, no cambia. */
export function pausar(c: Cronometro, ahora: number): Cronometro {
  if (c.enMarchaDesde === null) return c;
  return { acumuladoMs: c.acumuladoMs + (ahora - c.enMarchaDesde), enMarchaDesde: null };
}

/** Milisegundos activos hasta `ahora`. */
export function tiempoActivo(c: Cronometro, ahora: number): number {
  return c.acumuladoMs + (c.enMarchaDesde === null ? 0 : ahora - c.enMarchaDesde);
}
