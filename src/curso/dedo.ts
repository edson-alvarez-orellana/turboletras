// Dedo y lápiz (J-1.3; Bolt 021). Funciones puras y constantes.

export const DURACION_DEDO_Y_LAPIZ_MS = 120_000;
export const LINEAS_MAXIMAS = 300;

/**
 * Las líneas que escribió la persona: un entero de 0 a 300, o null si no es válido. Los espacios
 * de los costados se ignoran (algunos teclados del celular los agregan).
 */
export function leerLineas(entrada: string): number | null {
  const limpia = entrada.trim();
  if (!/^\d{1,3}$/.test(limpia)) return null;
  const n = Number(limpia);
  return n <= LINEAS_MAXIMAS ? n : null;
}
