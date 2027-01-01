// @QA Bolt 025: el catálogo fijo de medallas (src/contenido/medallas.ts). Escritas antes de
// implementar (D-31). Contrato (docs/bolts/025-medallas-y-logros.md, sección 4):
//   export type MedallaId = "primera-lectura" | "rapido-y-claro" | "racha-3" | "racha-7"
//     | "lei-sin-ayuda" | "comprension-perfecta" | "unidad-completada" | "mejora-20";
//   export type Medalla = { id: MedallaId; icono: string; nombre: string; condicion: string };
//   export const MEDALLAS: readonly Medalla[]; // en el orden de la tabla del plan
// Textos fijados por @QA: iconos y nombres de la tabla del plan (iguales a la const MED de
// docs/diseno/maqueta/index.html); las condiciones, las de la maqueta. «Rápido y claro» dice la
// velocidad JUNTO con la comprensión (nunca la velocidad sola).
import { describe, expect, it } from "vitest";
import { MEDALLAS, type Medalla, type MedallaId } from "../contenido/medallas";

const ESPERADAS: Medalla[] = [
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

describe("MEDALLAS: el catálogo fijo", () => {
  it("son 8, en el orden de la tabla del plan, con su icono, nombre y condición", () => {
    expect(MEDALLAS.map((m) => ({ ...m }))).toEqual(ESPERADAS);
  });

  it("los ids son los de MedallaId, sin repetirse", () => {
    const ids: MedallaId[] = MEDALLAS.map((m) => m.id);
    expect(new Set(ids).size).toBe(8);
    expect(ids).toEqual([
      "primera-lectura",
      "rapido-y-claro",
      "racha-3",
      "racha-7",
      "lei-sin-ayuda",
      "comprension-perfecta",
      "unidad-completada",
      "mejora-20",
    ]);
  });

  it("nombres y condiciones sin espacios de más; cada condición es una oración con punto final", () => {
    for (const m of MEDALLAS) {
      expect(m.nombre, m.id).toBe(m.nombre.trim());
      expect(m.nombre.length, m.id).toBeGreaterThan(0);
      expect(m.condicion, m.id).toMatch(/^[A-ZÁÉÍÓÚÑ¿¡].*\.$/u);
      expect(m.condicion, m.id).not.toMatch(/\s{2,}/);
      expect(m.icono.trim().length, m.id).toBeGreaterThan(0);
    }
  });

  it("ninguna condición muestra una velocidad (PPM) sin la comprensión", () => {
    for (const m of MEDALLAS)
      if (/\bPPM\b(?! efectiva)/.test(m.condicion))
        expect(m.condicion, m.id).toMatch(/comprensión/);
  });
});
