// Capítulo guiado (J-1.4; Bolt 022). Función pura.
import type { GeneroDeHistoria, TextoCurso } from "../contenido/textos";
import type { GeneroPreferido } from "../datos/contratos";

/** Orden fijo de los géneros; «Mezclar» empieza por el primero (decisión 2 del Bolt 022). */
export const ORDEN_GENEROS: GeneroDeHistoria[] = ["misterio", "aventura", "ciencia_ficcion"];

export const NOMBRE_GENERO: Record<GeneroDeHistoria, string> = {
  misterio: "Misterio",
  aventura: "Aventura",
  ciencia_ficcion: "Ciencia ficción",
};

/**
 * Los capítulos en el orden en que se ofrecen: primero el del género elegido (Misterio si es
 * «Mezclar») y después los otros, en el orden fijo. Si al fallar se repite, toca otro género
 * (decisión 1 del Bolt 022). Los textos sin género o de un género desconocido van al final.
 */
export function capitulosEnOrden(genero: GeneroPreferido, capitulos: TextoCurso[]): TextoCurso[] {
  const primero: GeneroDeHistoria = genero === "mezclar" ? "misterio" : genero;
  const orden = [primero, ...ORDEN_GENEROS.filter((g) => g !== primero)];
  const posicion = (t: TextoCurso) => {
    const i = t.genero === null ? -1 : orden.indexOf(t.genero);
    return i < 0 ? orden.length : i;
  };
  return [...capitulos].sort((a, b) => posicion(a) - posicion(b));
}
