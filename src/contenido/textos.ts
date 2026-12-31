// Textos del curso con sus preguntas (contenido estático, D-09). La única fuente es textos.json,
// que también lee scripts/validar-contenido.mjs. Bolt 018: el test del punto de partida.
import datos from "./textos.json" with { type: "json" };

export type TipoPregunta = "literal" | "inferencia" | "critica" | "vocabulario" | "idea_principal";
export type Pregunta = {
  id: string;
  tipo: TipoPregunta;
  enunciado: string;
  /** Cuatro opciones. */
  opciones: string[];
  /** Índice de la correcta en `opciones`. */
  correcta: number;
};
export type TextoCurso = {
  id: string;
  titulo: string;
  parrafos: string[];
  es_test: boolean;
  preguntas: Pregunta[];
};

export const TEXTOS = datos as TextoCurso[];

function buscarTexto(id: string): TextoCurso {
  const t = TEXTOS.find((x) => x.id === id);
  if (!t) throw new Error(`Falta el texto ${id} en textos.json`);
  return t;
}

/** El test de lectura del punto de partida (Unidad 0, J-0.1; docs/contenido.md, sección 4). */
export const TEST_INICIAL: TextoCurso = buscarTexto("test-inicial");

/** Palabras de un texto: lo que cuentan la PPM y el validador de contenido. */
export const contarPalabras = (t: TextoCurso): number =>
  t.parrafos.join(" ").split(/\s+/u).filter(Boolean).length;
