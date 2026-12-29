/** Medidas de lectura (motor-lector.md, sección 1). Funciones puras. */

/** Palabras por minuto; null si el tiempo es cero (no se divide por cero). */
export function ppm(palabras: number, tiempoMs: number): number | null {
  if (!(tiempoMs > 0)) return null;
  return palabras / (tiempoMs / 60_000);
}

/** PPM × comprensión (de 0 a 1): la velocidad que no engaña. */
export function ppmEfectiva(ppm: number, comprension: number): number {
  return ppm * comprension;
}

/** «m:ss», con los segundos redondeados hacia abajo y sin horas (1 h es «60:00»). */
export function formatoTiempo(ms: number): string {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const minutos = Math.floor(total / 60);
  const segundos = total % 60;
  return `${minutos}:${String(segundos).padStart(2, "0")}`;
}
