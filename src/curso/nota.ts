// Nota mínima de las lecciones de lectura (P-08, D-43; Bolt 020). Funciones puras.

/** Una lección de lectura se completa con 3 de 5 (60 %) o más, y con una lectura fiable. */
export const NOTA_MINIMA_PCT = 60;
/** Desde este intento fallido se muestra la ayuda «Lee un poco más despacio…». */
export const INTENTOS_PARA_AYUDA = 2;

/** Si la lectura alcanza la nota mínima. Una lectura no fiable nunca aprueba (D-43). */
export function aprobada(r: { comprensionPct: number; fiable: boolean }): boolean {
  return r.fiable && r.comprensionPct >= NOTA_MINIMA_PCT;
}

/**
 * El texto que toca en un intento: cada intento usa el siguiente de la lista, y al terminarla
 * vuelve a empezar. Un número de intentos inválido cuenta como 0.
 */
export function textoDelIntento(textos: string[], intentos: number): string {
  if (textos.length === 0) throw new Error("La lección no tiene textos");
  const n = Number.isInteger(intentos) && intentos > 0 ? intentos : 0;
  return textos[n % textos.length] as string;
}
