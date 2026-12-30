/**
 * Preguntas de comprensión del texto de prueba («El reloj que no marcaba la hora»), aprobadas por
 * Edson el 2026-12-29 (Bolt 016; docs/contenido.md, sección 3). Viven junto al texto de prueba,
 * no en src/contenido/: el contenido del curso y su validador llegan en la fase 6.
 */
export type TipoPregunta = "literal" | "inferencia" | "idea_principal" | "vocabulario" | "critica";

export type Pregunta = {
  id: string;
  tipo: TipoPregunta;
  enunciado: string;
  /** Cuatro opciones. */
  opciones: string[];
  /** Índice de la correcta en `opciones`. */
  correcta: number;
};

export const PREGUNTAS_DE_PRUEBA: Pregunta[] = [
  {
    id: "reloj-1",
    tipo: "literal",
    enunciado: "¿Qué hora marcaban las manecillas del reloj de la plaza?",
    opciones: ["3:07", "3:17", "7:13", "1:37"],
    correcta: 1,
  },
  {
    id: "reloj-2",
    tipo: "literal",
    enunciado: "¿Qué había pasado hacía un año a esa misma hora?",
    opciones: [
      "El reloj de la plaza se detuvo por primera vez.",
      "Lucía encontró un sobre con tinta plateada.",
      "La biblioteca del barrio se quedó sin su libro más antiguo.",
      "El colegio cerró por la lluvia.",
    ],
    correcta: 2,
  },
  {
    id: "reloj-3",
    tipo: "literal",
    enunciado: "¿Qué decía la frase del sobre?",
    opciones: [
      "«Si buscas la respuesta, mira donde el tiempo termina».",
      "«Si buscas el libro, mira donde el reloj empieza».",
      "«La respuesta está en la biblioteca».",
      "«No es casualidad».",
    ],
    correcta: 0,
  },
  {
    id: "reloj-4",
    tipo: "inferencia",
    enunciado: "¿Por qué Lucía dice que «no es casualidad»?",
    opciones: [
      "Porque Mateo llegó con las zapatillas empapadas.",
      "Porque el sobre no tenía remitente.",
      "Porque el reloj da un chasquido todos los días.",
      "Porque el reloj se detuvo a la misma hora en que desapareció el libro.",
    ],
    correcta: 3,
  },
  {
    id: "reloj-5",
    tipo: "idea_principal",
    enunciado: "¿De qué trata sobre todo el texto?",
    opciones: [
      "Un niño llega tarde al colegio por la lluvia.",
      "Dos amigos encuentran una pista de un misterio ligado al reloj y al libro perdido.",
      "Cómo se arregla un reloj antiguo.",
      "Una niña que colecciona libretas con estrellas.",
    ],
    correcta: 1,
  },
];
