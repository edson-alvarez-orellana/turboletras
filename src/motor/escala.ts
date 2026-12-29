/**
 * Tamaño de letra para que el renglón más ancho llene el ancho disponible (motor-lector.md, 2.4,
 * paso 4). Solo escala: la composición de renglones no cambia. Pura y sin medir la pantalla.
 */
export function tamanoDeLetra(opciones: {
  /** Ancho del renglón más largo medido con `tamanoMedido`. */
  anchoMedido: number;
  tamanoMedido: number;
  anchoDisponible: number;
  minimo?: number;
  maximo?: number;
}): number {
  const { anchoMedido, tamanoMedido, anchoDisponible, minimo = 15, maximo = 30 } = opciones;
  const proporcional = (tamanoMedido * anchoDisponible) / anchoMedido;
  // Con medidas imposibles (cero, negativas o no finitas) se usa el mínimo legible.
  if (!Number.isFinite(proporcional) || proporcional <= 0) return minimo;
  return Math.min(maximo, Math.max(minimo, proporcional));
}
