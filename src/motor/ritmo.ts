import type { Grupo, Renglon } from "./tipos";

/** Velocidades del modo automático (motor-lector.md, sección 3; decisión 2 del Bolt 016). */
export const PPM_MINIMA = 100;
export const PPM_MAXIMA = 500;
export const PASO_PPM = 25;
export const PPM_INICIAL = 200;

/** Pausas extra (motor-lector.md, 2.5). Son iniciales y se calibran con el piloto. */
const EXTRA_ORACION = 0.25;
const EXTRA_PARRAFO = 0.5;
const EXTRA_RENGLON = 0.1;

/**
 * Milisegundos de cada grupo en modo automático, en el orden de los grupos (motor-lector.md, 2.5).
 * Cada grupo pesa `0,5 + 0,5 × (peso ÷ peso medio)`, con un extra al final de una oración (+25 %)
 * o de un párrafo (+50 %, sin sumar el de la oración) y al saltar al renglón siguiente dentro del
 * párrafo (+10 %). Se normaliza para que el total sea `palabras ÷ ppm × 60 000`: la velocidad
 * elegida sigue siendo el promedio.
 */
export function tiemposDelTexto(grupos: Grupo[], renglones: Renglon[], ppm: number): number[] {
  if (grupos.length === 0) return [];
  const pesoMedio = grupos.reduce((s, g) => s + g.peso, 0) / grupos.length;

  // Último grupo de cada renglón que no es el último de su párrafo: ahí hay barrido de retorno.
  const conBarrido = new Set<number>();
  for (const [k, r] of renglones.entries()) {
    const ultimo = r.grupos[r.grupos.length - 1];
    const siguiente = renglones[k + 1]?.grupos[0];
    if (ultimo === undefined || siguiente === undefined) continue;
    if (grupos[siguiente]?.parrafo === grupos[ultimo]?.parrafo) conBarrido.add(ultimo);
  }

  const crudos = grupos.map((g, i) => {
    const base = 0.5 + 0.5 * (pesoMedio > 0 ? g.peso / pesoMedio : 1);
    let extra = g.finDeParrafo ? EXTRA_PARRAFO : g.finDeOracion ? EXTRA_ORACION : 0;
    if (conBarrido.has(i)) extra += EXTRA_RENGLON;
    return base * (1 + extra);
  });
  const suma = crudos.reduce((s, c) => s + c, 0);
  const palabras = grupos.reduce((s, g) => s + g.palabras.length, 0);
  const total = (palabras / ppm) * 60_000;
  return crudos.map((c) => (c / suma) * total);
}

/** Qué tan parejo fue el ritmo al tocar «Siguiente» (Luciérnaga, J-1.1; Bolt 020). */
export type Regularidad = "parejo" | "algo_irregular" | "irregular";
/** Umbrales iniciales del coeficiente de variación; se calibran con el piloto. */
export const REGULARIDAD_PAREJO = 0.35;
export const REGULARIDAD_ALGO = 0.6;
export const MINIMO_INTERVALOS = 10;

/**
 * `intervalosMs[i]` es el tiempo que el punto estuvo en el grupo i, y `pesos[i]` su peso visual. Se
 * ignora el primero (arrancar no es ritmo) y todo intervalo que no sea un número positivo (una pausa
 * se marca con NaN) o cuyo peso no sea positivo. Cada intervalo se divide por su peso, porque un
 * grupo largo pide más tiempo; la dispersión de esos valores (coeficiente de variación, con la
 * desviación estándar poblacional) dice qué tan parejo fue el ritmo. Con pocos datos, null.
 */
export function regularidadDelRitmo(intervalosMs: number[], pesos: number[]): Regularidad | null {
  const valores: number[] = [];
  for (let i = 1; i < intervalosMs.length; i++) {
    const t = intervalosMs[i] as number;
    const p = pesos[i];
    if (!Number.isFinite(t) || t <= 0 || p === undefined || !Number.isFinite(p) || p <= 0) continue;
    valores.push(t / p);
  }
  if (valores.length < MINIMO_INTERVALOS) return null;
  const media = valores.reduce((s, v) => s + v, 0) / valores.length;
  const varianza = valores.reduce((s, v) => s + (v - media) ** 2, 0) / valores.length;
  const cv = Math.sqrt(varianza) / media;
  if (cv <= REGULARIDAD_PAREJO) return "parejo";
  if (cv <= REGULARIDAD_ALGO) return "algo_irregular";
  return "irregular";
}
