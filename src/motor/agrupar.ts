import { ANTES_DE_CERRAR, PALABRAS_FUNCIONALES } from "./palabras-funcionales";
import type { Grupo, Salto } from "./tipos";

/** Tope duro de caracteres por grupo, espacios y puntuación incluidos (motor-lector.md, 2.1). */
export const TOPE_POR_SALTO: Record<Salto, number> = { 2: 18, 3: 22, 4: 26 };

/** Signos que pueden ir después del final de una oración: comillas, paréntesis, raya. */
const CIERRES = /[»"”’')\]—]+$/u;
const sinCierres = (p: string) => p.replace(CIERRES, "");

/** Letras y números de la palabra, en minúsculas: lo que cuenta para el peso y la lista. */
const nucleo = (p: string) => p.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Termina una oración (`.`, `?`, `!`, `…`), aunque después vengan comillas o raya. */
const terminaOracion = (p: string) => /[.?!…]$/u.test(sinCierres(p));
/** Después de la palabra hay una frontera dura: fin de oración, dos puntos o punto y coma. */
const terminaEnDura = (p: string) => terminaOracion(p) || /[:;]$/u.test(sinCierres(p));
/** Empieza con raya (diálogo o inciso): siempre abre un grupo nuevo. */
const empiezaConRaya = (p: string) => /^[«"“¿¡(]*—/u.test(p);
const esFuncional = (p: string) => PALABRAS_FUNCIONALES.has(nucleo(p));

/** Peso visual según las letras y cifras, sin la puntuación (2.1). */
export function pesoDePalabra(palabra: string): number {
  const letras = [...nucleo(palabra)].length;
  if (letras === 0) return 0;
  if (letras <= 3) return 0.5;
  if (letras <= 8) return 1;
  if (letras <= 11) return 1.5;
  return 2;
}

const pesoDe = (palabras: string[]) => palabras.reduce((s, p) => s + pesoDePalabra(p), 0);
const largoDe = (palabras: string[]) => palabras.join(" ").length;

/** Agrupa las palabras de un párrafo (reglas 1 a 7 de la sección 2.2). */
function agruparParrafo(palabras: string[], salto: Salto): string[][] {
  const tope = TOPE_POR_SALTO[salto];
  /** Regla 5: pesa lo que el salto o no cabe en el tope; va sola. */
  const esPesada = (p: string) => pesoDePalabra(p) >= salto || p.length > tope;
  const cabe = (g: string[], margen: number) => pesoDe(g) <= salto + margen && largoDe(g) <= tope;

  /**
   * Regla 4: ¿se puede llevar `base` hasta la siguiente palabra de contenido sin pasar de N + 0,5 ni
   * del tope, y sin cruzar una frontera dura ni una raya? Devuelve cuántas palabras hay que sumar.
   */
  const extension = (base: string[], desde: number): number => {
    const tramo = [...base];
    for (let j = desde; j < palabras.length; j++) {
      const p = palabras[j] as string;
      if (empiezaConRaya(p)) return 0;
      tramo.push(p);
      if (!esFuncional(p)) return !esPesada(p) && cabe(tramo, 0.5) ? j - desde + 1 : 0;
      if (terminaEnDura(p)) return 0;
    }
    return 0;
  };

  const grupos: string[][] = [];
  let i = 0;
  while (i < palabras.length) {
    const actual = [palabras[i] as string];
    i++;
    const primera = actual[0] as string;
    if (!esPesada(primera) && !terminaEnDura(primera)) {
      // Regla 1: se suman palabras mientras no pasen del salto ni del tope.
      while (i < palabras.length) {
        const p = palabras[i] as string;
        if (empiezaConRaya(p) || esPesada(p) || !cabe([...actual, p], 0)) break;
        actual.push(p);
        i++;
        if (terminaEnDura(p)) break; // regla 2
        // Regla 3: se prefiere cerrar en una coma, si el grupo ya tiene cuerpo.
        if (p.endsWith(",") && !esFuncional(p) && pesoDe(actual) >= 1) break;
      }
      // Regla 4: no terminar en palabra funcional.
      const ultima = actual[actual.length - 1] as string;
      if (esFuncional(ultima) && !terminaEnDura(ultima) && i < palabras.length) {
        const extra = extension(actual, i);
        if (extra > 0) {
          actual.push(...palabras.slice(i, i + extra));
          i += extra;
        } else {
          // Las funcionales del final pasan al grupo siguiente, si allí sí acompañan a su palabra.
          let desde = actual.length;
          while (
            desde > 0 &&
            esFuncional(actual[desde - 1] as string) &&
            !terminaEnDura(actual[desde - 1] as string)
          )
            desde--;
          if (desde > 0 && extension(actual.slice(desde), i) > 0) {
            i -= actual.length - desde;
            actual.length = desde;
          }
        }
      }
    }
    grupos.push(actual);
  }

  // Regla 7: sin palabra suelta al final de la oración.
  for (let k = 1; k < grupos.length; k++) {
    const suelta = grupos[k] as string[];
    const p = suelta[0] as string;
    const anterior = grupos[k - 1] as string[];
    const ultimaAnterior = anterior[anterior.length - 1] as string;
    if (suelta.length !== 1 || !terminaOracion(p)) continue;
    if (terminaEnDura(ultimaAnterior) || empiezaConRaya(p) || esPesada(p)) continue;
    if (anterior.some(esPesada)) continue;
    const unido = [...anterior, p];
    if (cabe(unido, 0)) {
      grupos.splice(k - 1, 2, unido);
      k--;
      continue;
    }
    // No cabe: se reequilibra pasando la última palabra del grupo anterior.
    if (anterior.length < 2) continue;
    const resto = anterior.slice(0, -1);
    const nuevo = [ultimaAnterior, p];
    if (!esFuncional(resto[resto.length - 1] as string) && cabe(nuevo, 0)) {
      grupos[k - 1] = resto;
      grupos[k] = nuevo;
    }
  }

  // Regla 8 (D-41): una palabra de contenido suelta se lleva las funcionales del grupo siguiente.
  for (let k = 0; k + 1 < grupos.length; k++) {
    const suelta = grupos[k] as string[];
    const siguiente = grupos[k + 1] as string[];
    const p = suelta[0] as string;
    if (suelta.length !== 1 || esFuncional(p) || esPesada(p) || /[^\p{L}\p{N}]$/u.test(p)) continue;
    const primera = siguiente[0] as string;
    if (!esFuncional(primera) || ANTES_DE_CERRAR.has(nucleo(primera)) || empiezaConRaya(primera))
      continue;
    let lleva = 0;
    while (lleva < siguiente.length - 1 && esFuncional(siguiente[lleva] as string)) {
      const actual = siguiente[lleva] as string;
      const cierraEnComa = actual.endsWith(",");
      // Deja al menos una funcional con su palabra, salvo que esta cierre en coma.
      if (!cierraEnComa && !esFuncional(siguiente[lleva + 1] as string)) break;
      if (!cabe([p, ...siguiente.slice(0, lleva + 1)], 0)) break;
      lleva++;
      if (cierraEnComa) break;
    }
    if (lleva > 0) suelta.push(...siguiente.splice(0, lleva));
  }
  return grupos;
}

/** ¿El grupo termina en una frontera blanda (coma, raya de inciso, antes de conjunción o relativo)? */
function esFronteraBlanda(ultima: string, siguiente: string | undefined): boolean {
  if (/[,:;—]$/u.test(ultima)) return true;
  if (siguiente === undefined) return false;
  return empiezaConRaya(siguiente) || ANTES_DE_CERRAR.has(nucleo(siguiente));
}

/** Divide el texto en grupos de palabras por peso visual (motor-lector.md, 2.1 y 2.2; D-40). */
export function agrupar(parrafos: string[], salto: Salto): Grupo[] {
  const resultado: Grupo[] = [];
  parrafos.forEach((texto, parrafo) => {
    const palabras = texto.split(/\s+/u).filter((p) => p.length > 0);
    const grupos = agruparParrafo(palabras, salto);
    grupos.forEach((g, k) => {
      const ultima = g[g.length - 1] as string;
      const siguiente = grupos[k + 1]?.[0];
      resultado.push({
        indice: resultado.length,
        palabras: g,
        texto: g.join(" "),
        peso: pesoDe(g),
        parrafo,
        finDeOracion: terminaOracion(ultima),
        finDeParrafo: k === grupos.length - 1,
        fronteraBlanda: esFronteraBlanda(ultima, siguiente),
      });
    });
  });
  return resultado;
}
