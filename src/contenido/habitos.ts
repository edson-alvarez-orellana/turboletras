// Cuestionario del Detective de hábitos (Unidad 0, J-0.2; docs/contenido.md, sección 5). La única
// fuente es habitos.json, que también lee scripts/validar-contenido.mjs. Bolt 019.
import datos from "./habitos.json" with { type: "json" };

export type Habito =
  | "perder_renglon"
  | "regresiones"
  | "palabra_a_palabra"
  | "vocalizacion"
  | "distraccion"
  | "olvidar_lo_leido"
  | "palabras_dificiles"
  | "mismo_ritmo";
export type PreguntaHabito = {
  id: string;
  habito: Habito;
  enunciado: string;
  respuestas: [string, string, string];
};
/** En el orden de desempate: si dos hábitos suman lo mismo, gana el que va antes. */
export const HABITOS = datos.habitos as { habito: Habito; frase: string; unidad: number }[];
export const PREGUNTAS_HABITOS = datos.preguntas as PreguntaHabito[];
