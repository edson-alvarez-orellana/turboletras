// @QA Bolt 016, historia 2: las cinco preguntas de comprensión del cuento de «Lector de prueba»,
// aprobadas por Edson el 2026-12-29 (plan del Bolt 016, sección 4, y docs/contenido.md, sección 3).
// Escritas antes de implementar (D-31).
//
// Interpretación fijada: el plan escribe algunas opciones con punto final y contenido.md sin él;
// el punto final de una opción (o de un enunciado) no se compara. Todo lo demás, letra por letra.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PREGUNTAS_DE_PRUEBA, type TipoPregunta } from "../features/lector/preguntasDePrueba";

const sinPunto = (t: string) => t.trim().replace(/\.$/u, "");

const ESPERADAS: { tipo: TipoPregunta; enunciado: string; opciones: string[]; correcta: number }[] =
  [
    {
      tipo: "literal",
      enunciado: "¿Qué hora marcaban las manecillas del reloj de la plaza?",
      opciones: ["3:07", "3:17", "7:13", "1:37"],
      correcta: 1,
    },
    {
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

const TIPOS: TipoPregunta[] = ["literal", "inferencia", "idea_principal", "vocabulario", "critica"];

describe("PREGUNTAS_DE_PRUEBA", () => {
  it("son exactamente las cinco del plan, en ese orden", () => {
    expect(PREGUNTAS_DE_PRUEBA).toHaveLength(5);
    PREGUNTAS_DE_PRUEBA.forEach((p, i) => {
      const e = ESPERADAS[i];
      if (!e) throw new Error(`Sobra la pregunta ${i + 1}`);
      expect(p.tipo, `pregunta ${i + 1}: tipo`).toBe(e.tipo);
      expect(sinPunto(p.enunciado), `pregunta ${i + 1}: enunciado`).toBe(sinPunto(e.enunciado));
      expect(p.opciones.map(sinPunto), `pregunta ${i + 1}: opciones`).toEqual(
        e.opciones.map(sinPunto),
      );
      expect(p.correcta, `pregunta ${i + 1}: correcta`).toBe(e.correcta);
    });
  });

  it("cada una tiene 4 opciones distintas, no vacías, y un índice correcto válido", () => {
    for (const p of PREGUNTAS_DE_PRUEBA) {
      expect(p.opciones, p.enunciado).toHaveLength(4);
      expect(new Set(p.opciones.map((o) => sinPunto(o).toLowerCase())).size, p.enunciado).toBe(4);
      for (const o of p.opciones) expect(o.trim().length, p.enunciado).toBeGreaterThan(0);
      expect(Number.isInteger(p.correcta), p.enunciado).toBe(true);
      expect(p.correcta, p.enunciado).toBeGreaterThanOrEqual(0);
      expect(p.correcta, p.enunciado).toBeLessThan(p.opciones.length);
      expect(p.enunciado.trim().length).toBeGreaterThan(0);
    }
  });

  it("tipos válidos, ids únicos y no vacíos", () => {
    for (const p of PREGUNTAS_DE_PRUEBA) {
      expect(TIPOS).toContain(p.tipo);
      expect(typeof p.id).toBe("string");
      expect(p.id.trim().length).toBeGreaterThan(0);
    }
    expect(new Set(PREGUNTAS_DE_PRUEBA.map((p) => p.id)).size).toBe(PREGUNTAS_DE_PRUEBA.length);
  });

  it("la respuesta correcta no está siempre en la misma posición", () => {
    expect(new Set(PREGUNTAS_DE_PRUEBA.map((p) => p.correcta)).size).toBeGreaterThan(1);
  });

  it("coinciden con las de docs/contenido.md (sección 3, versión con opciones)", () => {
    const md = readFileSync(join(process.cwd(), "docs/contenido.md"), "utf8").replace(
      /\r\n/g,
      "\n",
    );
    const desde = md.indexOf("**Versión con opciones");
    expect(desde).toBeGreaterThan(-1);
    const seccion = md.slice(desde, md.indexOf("\n## ", desde));
    PREGUNTAS_DE_PRUEBA.forEach((p, i) => {
      const linea = seccion.split("\n").find((l) => l.startsWith(`${i + 1}. `));
      if (!linea) throw new Error(`contenido.md no tiene la pregunta ${i + 1}`);
      const limpia = linea.replace(/\*\*/g, "");
      expect(limpia, `pregunta ${i + 1}`).toContain(sinPunto(p.enunciado));
      p.opciones.forEach((o, k) => {
        expect(limpia, `pregunta ${i + 1}, opción ${k + 1}`).toContain(sinPunto(o));
        // La correcta va en negrita en el documento.
        const enNegrita = linea.includes(`**${sinPunto(o)}**`) || linea.includes(`**${o}**`);
        expect(enNegrita, `pregunta ${i + 1}, opción ${k + 1} en negrita`).toBe(k === p.correcta);
      });
    });
  });
});
