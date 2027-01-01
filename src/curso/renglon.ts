// Encuentra tu renglón (J-1.2; Bolt 021). Funciones puras.

export const RONDAS_RENGLON = 8;
/** Ritmo tranquilo del punto en cada ronda; no se mide la velocidad. */
export const PPM_RONDA_RENGLON = 200;

export type RondaRenglon = {
  /** Índice del renglón que recorre el punto. */
  renglon: number;
  /** Tres palabras, ya mezcladas. */
  opciones: string[];
  /** Índice de la correcta en `opciones`. */
  correcta: number;
};

/** La palabra sin los signos del principio y del final («—No,» → «No»). */
export const limpiarPalabra = (p: string): string =>
  p.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

const clave = (p: string) => limpiarPalabra(p).toLocaleLowerCase("es");

/** Generador determinista (mulberry32): la misma semilla da siempre las mismas rondas. */
function generador(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mezclar<T>(lista: T[], azar: () => number): T[] {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [r[i], r[j]] = [r[j] as T, r[i] as T];
  }
  return r;
}

/** Las dos distractoras: primeras palabras de los renglones más cercanos al siguiente. */
function distractoras(primeras: string[], k: number, correcta: string): string[] | null {
  const vistas = new Set([clave(correcta)]);
  const elegidas: string[] = [];
  // Orden de cercanía al renglón siguiente (k + 1): k + 2, k, k + 3, k − 1, k + 4, k − 2…
  for (let d = 1; elegidas.length < 2 && d <= primeras.length; d++) {
    for (const i of [k + 1 + d, k + 1 - d]) {
      const p = primeras[i];
      if (p === undefined || elegidas.length === 2) continue;
      const c = clave(p);
      if (c === "" || vistas.has(c)) continue;
      vistas.add(c);
      elegidas.push(limpiarPalabra(p));
    }
  }
  return elegidas.length === 2 ? elegidas : null;
}

/**
 * Las rondas del juego: renglones distintos (nunca el último, que no tiene siguiente), en orden de
 * lectura. La correcta es la primera palabra del renglón siguiente; el salto entre párrafos vale.
 */
export function rondasDeRenglon(
  renglones: { primeraPalabra: string; parrafo: number }[],
  cantidad: number,
  semilla: number,
): RondaRenglon[] {
  const azar = generador(semilla);
  const primeras = renglones.map((r) => r.primeraPalabra);
  const candidatos = mezclar(
    Array.from({ length: Math.max(0, renglones.length - 1) }, (_, i) => i),
    azar,
  );
  const rondas: RondaRenglon[] = [];
  for (const k of candidatos) {
    if (rondas.length >= cantidad) break;
    const correcta = limpiarPalabra(primeras[k + 1] ?? "");
    if (correcta === "") continue;
    const otras = distractoras(primeras, k, correcta);
    if (!otras) continue;
    const opciones = mezclar([correcta, ...otras], azar);
    rondas.push({ renglon: k, opciones, correcta: opciones.indexOf(correcta) });
  }
  return rondas.sort((a, b) => a.renglon - b.renglon);
}
