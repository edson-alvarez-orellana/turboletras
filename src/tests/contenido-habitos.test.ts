// @QA Bolt 019, historia 1: el contenido del «Detective de hábitos» (src/contenido/habitos.ts, que lee
// src/contenido/habitos.json) es exactamente el de docs/contenido.md, sección 5 (fuente de verdad,
// revisada por Edson en el checkpoint 2, P-04). Escritas antes de implementar (D-31).
//
// Interpretaciones fijadas:
// - HABITOS: un elemento por hábito, en el orden de la tabla (es el desempate), con la frase y la
//   unidad de su fila. Fila «(la misma)»: misma frase que la fila anterior del mismo hábito.
// - PREGUNTAS_HABITOS: las 9 filas en orden, con ids «habito-1» a «habito-9», el hábito, el
//   enunciado exacto y las respuestas «Casi nunca», «A veces» y «Seguido» (0, 1 y 2 puntos).
// - habitos.json tiene la forma { habitos: HABITOS, preguntas: PREGUNTAS_HABITOS } y es lo mismo que
//   exporta habitos.ts (una sola fuente, como textos.json).
// - P-10, punto 2: la pregunta de vocalización habla de labios o murmullo, no de la voz interna.
// - Si Edson cambia el texto en el checkpoint 2, se cambian el documento y habitos.json a la vez.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HABITOS, PREGUNTAS_HABITOS } from "../contenido/habitos";

const CLAVES = [
  "perder_renglon",
  "regresiones",
  "palabra_a_palabra",
  "vocalizacion",
  "distraccion",
  "olvidar_lo_leido",
  "palabras_dificiles",
  "mismo_ritmo",
];

type FilaDoc = { habito: string; enunciado: string; frase: string; unidad: number };

function leerDocumento() {
  const md = readFileSync(join(process.cwd(), "docs", "contenido.md"), "utf8").replace(
    /\r\n/g,
    "\n",
  );
  const inicio = md.indexOf("## 5. Detective de hábitos");
  const fin = md.indexOf("\n## 6.", inicio);
  if (inicio < 0 || fin < 0) throw new Error("No se encontró la sección 5 en docs/contenido.md");
  const seccion = md.slice(inicio, fin);
  const filas: FilaDoc[] = [];
  for (const m of seccion.matchAll(/^\| \d+ \| `([a-z_]+)` \| (.+?) \| (.+?) \| (\d+) \|$/gm)) {
    const habito = m[1] as string;
    let frase = (m[3] as string).trim();
    if (frase === "(la misma)") {
      const previa = [...filas].reverse().find((f) => f.habito === habito);
      if (!previa) throw new Error(`«(la misma)» sin fila previa de ${habito}`);
      frase = previa.frase;
    }
    filas.push({ habito, enunciado: (m[2] as string).trim(), frase, unidad: Number(m[4]) });
  }
  return { filas, seccion };
}

describe("el documento (control de la prueba)", () => {
  it("la tabla tiene 9 filas y las 8 claves de hábito", () => {
    const { filas } = leerDocumento();
    expect(filas).toHaveLength(9);
    expect(new Set(filas.map((f) => f.habito))).toEqual(new Set(CLAVES));
  });
});

describe("HABITOS", () => {
  it("son los 8 hábitos del documento, en el orden de la tabla, con su frase y su unidad", () => {
    const { filas } = leerDocumento();
    const esperado: { habito: string; frase: string; unidad: number }[] = [];
    for (const f of filas)
      if (!esperado.some((e) => e.habito === f.habito))
        esperado.push({ habito: f.habito, frase: f.frase, unidad: f.unidad });
    expect(HABITOS).toEqual(esperado);
  });

  it("cada hábito apunta a la unidad del plan (curso.md) y todas existen (0 a 8)", () => {
    const unidades = Object.fromEntries(HABITOS.map((h) => [h.habito, h.unidad]));
    expect(unidades).toEqual({
      perder_renglon: 1,
      distraccion: 1,
      regresiones: 2,
      palabra_a_palabra: 3,
      vocalizacion: 4,
      olvidar_lo_leido: 5,
      palabras_dificiles: 6,
      mismo_ritmo: 7,
    });
    for (const h of HABITOS) {
      expect(Number.isInteger(h.unidad)).toBe(true);
      expect(h.unidad).toBeGreaterThanOrEqual(0);
      expect(h.unidad).toBeLessThanOrEqual(8);
      expect(h.frase.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("PREGUNTAS_HABITOS", () => {
  it("son las 9 preguntas del documento, en orden, con ids habito-1 a habito-9 y las 3 respuestas", () => {
    const { filas } = leerDocumento();
    expect(PREGUNTAS_HABITOS).toEqual(
      filas.map((f, i) => ({
        id: `habito-${i + 1}`,
        habito: f.habito,
        enunciado: f.enunciado,
        respuestas: ["Casi nunca", "A veces", "Seguido"],
      })),
    );
  });

  it("cada pregunta es de un hábito de HABITOS y cada hábito tiene al menos una (regresiones, dos)", () => {
    const claves = HABITOS.map((h) => h.habito);
    for (const p of PREGUNTAS_HABITOS) expect(claves).toContain(p.habito);
    for (const h of claves)
      expect(PREGUNTAS_HABITOS.filter((p) => p.habito === h).length, h).toBeGreaterThan(0);
    expect(PREGUNTAS_HABITOS.filter((p) => p.habito === "regresiones")).toHaveLength(2);
  });

  it("P-10: la pregunta de vocalización habla de labios o murmullo, no de la voz interna", () => {
    const voc = PREGUNTAS_HABITOS.filter((p) => p.habito === "vocalizacion");
    expect(voc).toHaveLength(1);
    const e = voc[0]?.enunciado ?? "";
    expect(e).toMatch(/labios/i);
    expect(e).toMatch(/murmur/i);
    expect(e).not.toMatch(/voz|escuch|oyes|oír/i);
  });

  it("no hay respuestas buenas ni malas: ninguna respuesta habla de acierto o error", () => {
    for (const p of PREGUNTAS_HABITOS)
      for (const r of p.respuestas) expect(r).not.toMatch(/correct|incorrect|bien|mal\b/i);
  });
});

describe("una sola fuente", () => {
  it("src/contenido/habitos.json es lo que exporta habitos.ts", () => {
    const json = JSON.parse(
      readFileSync(join(process.cwd(), "src", "contenido", "habitos.json"), "utf8"),
    );
    expect(json).toEqual({ habitos: HABITOS, preguntas: PREGUNTAS_HABITOS });
  });

  it("el documento tiene el mensaje de felicitación (lo usan las pruebas de navegador)", () => {
    const { seccion } = leerDocumento();
    expect(seccion).toMatch(/Mensaje cuando ningún hábito suma 2 puntos: «[^»]+»/);
  });
});
