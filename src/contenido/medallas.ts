/**
 * Las 8 medallas (plan-tecnico.md, 6.6; Bolt 025), en el orden en que se muestran en Logros. Los
 * iconos, nombres y condiciones son los de la maqueta aprobada (Bolt 005).
 */
export type MedallaId =
  | "primera-lectura"
  | "rapido-y-claro"
  | "racha-3"
  | "racha-7"
  | "lei-sin-ayuda"
  | "comprension-perfecta"
  | "unidad-completada"
  | "mejora-20";

export type Medalla = { id: MedallaId; icono: string; nombre: string; condicion: string };

export const MEDALLAS: readonly Medalla[] = [
  {
    id: "primera-lectura",
    icono: "📖",
    nombre: "Primera lectura",
    condicion: "Termina tu primera lectura.",
  },
  {
    id: "rapido-y-claro",
    icono: "⚡",
    nombre: "Rápido y claro",
    condicion: "Llega a 300 PPM con 80 % de comprensión o más.",
  },
  { id: "racha-3", icono: "🔥", nombre: "Racha de 3 días", condicion: "Lee 3 días seguidos." },
  { id: "racha-7", icono: "🌋", nombre: "Racha de 7 días", condicion: "Lee 7 días seguidos." },
  {
    id: "lei-sin-ayuda",
    icono: "🧭",
    nombre: "Leí sin ayuda",
    condicion: "Termina una lectura sin el punto rojo.",
  },
  {
    id: "comprension-perfecta",
    icono: "🎯",
    nombre: "Comprensión perfecta",
    condicion: "Responde bien las 5 preguntas.",
  },
  {
    id: "unidad-completada",
    icono: "🏁",
    nombre: "Unidad completada",
    condicion: "Termina todas las lecciones de una unidad.",
  },
  {
    id: "mejora-20",
    icono: "📈",
    nombre: "Mejora del 20 %",
    condicion: "Supera en un 20 % tu PPM efectiva del punto de partida.",
  },
];

export const esMedalla = (id: unknown): id is MedallaId => MEDALLAS.some((m) => m.id === id);
