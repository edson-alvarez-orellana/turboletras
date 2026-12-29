import { TOPE_POR_SALTO } from "./agrupar";
import type { Grupo, PreferenciaLetra, Renglon, Salto } from "./tipos";

/** Caracteres por renglón según la preferencia de letra (motor-lector.md, 2.4; D-40). */
export const CARACTERES_POR_RENGLON: Record<PreferenciaLetra, number> = {
  pequena: 40,
  normal: 32,
  grande: 26,
};

/** Un fin de oración cierra el renglón desde este porcentaje de R. */
const CIERRE_ORACION = 0.6;
/** Una frontera blanda cierra el renglón desde este porcentaje de R. */
const CIERRE_BLANDO = 0.7;
/** Un renglón final de párrafo más corto que esto se reparte con el anterior. */
const MINIMO_FINAL = 0.35;

const largoDe = (grupos: Grupo[]) => grupos.map((g) => g.texto).join(" ").length;

/**
 * Empaqueta grupos completos en renglones de hasta R caracteres. Pura: no mide la pantalla, así que
 * el mismo texto, salto y letra dan los mismos renglones en cualquier aparato.
 */
export function componerRenglones(
  grupos: Grupo[],
  salto: Salto,
  letra: PreferenciaLetra,
): Renglon[] {
  // R nunca puede ser menor que el tope del salto: un grupo del tope tiene que caber.
  const R = Math.max(CARACTERES_POR_RENGLON[letra], TOPE_POR_SALTO[salto]);
  const renglones: Grupo[][] = [];

  let parrafo: Grupo[][] = [];
  let actual: Grupo[] = [];
  const cerrarRenglon = () => {
    if (actual.length > 0) parrafo.push(actual);
    actual = [];
  };
  const cerrarParrafo = () => {
    cerrarRenglon();
    repartirFinal(parrafo, R);
    renglones.push(...parrafo);
    parrafo = [];
  };

  grupos.forEach((g, i) => {
    const anterior = grupos[i - 1];
    if (anterior && anterior.parrafo !== g.parrafo) cerrarParrafo();
    if (actual.length > 0 && largoDe([...actual, g]) > R) cerrarRenglon();
    actual.push(g);
    const largo = largoDe(actual);
    if (g.finDeOracion && largo >= CIERRE_ORACION * R) cerrarRenglon();
    else if (g.fronteraBlanda && largo >= CIERRE_BLANDO * R) cerrarRenglon();
  });
  cerrarParrafo();

  return renglones.map((rs) => {
    const texto = rs.map((g) => g.texto).join(" ");
    return { grupos: rs.map((g) => g.indice), texto, largo: texto.length };
  });
}

/** Evita un renglón final de párrafo muy corto pasándole grupos del renglón anterior. */
function repartirFinal(parrafo: Grupo[][], R: number) {
  const ultimo = parrafo[parrafo.length - 1];
  const anterior = parrafo[parrafo.length - 2];
  if (!ultimo || !anterior) return;
  while (largoDe(ultimo) < MINIMO_FINAL * R && anterior.length >= 2) {
    const pasa = anterior[anterior.length - 1] as Grupo;
    if (largoDe([pasa, ...ultimo]) > R) return;
    anterior.pop();
    ultimo.unshift(pasa);
  }
}
