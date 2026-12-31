// @QA Bolt 018, historia 2: el texto del test de lectura (`TEST_INICIAL` en src/contenido/textos.ts)
// es exactamente el de docs/contenido.md, sección 4 (fuente de verdad, revisado por Edson en el
// checkpoint 2), y cumple las reglas del test: 300 a 600 palabras, varios párrafos, 5 preguntas (2
// literales, 2 de inferencia y 1 de idea principal), 4 opciones distintas por pregunta y una sola
// correcta. Escritas antes de implementar (D-31).
//
// Interpretaciones fijadas:
// - Las palabras se cuentan como en el lector: separando por espacios los párrafos.
// - Las preguntas se leen del documento en orden; la correcta es la opción en negrita.
// - Los ids de las preguntas son «test-inicial-1» a «test-inicial-5», en el orden del documento.
// - Si Edson cambia el texto en el checkpoint 2, se cambia el documento y textos.ts a la vez: esta
//   prueba falla mientras no coincidan.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TEST_INICIAL, type TextoCurso, type TipoPregunta } from "../contenido/textos";

type PreguntaDoc = { tipo: TipoPregunta; enunciado: string; opciones: string[]; correcta: number };

const TIPO_DEL_DOC: Record<string, TipoPregunta> = {
  Literal: "literal",
  Inferencia: "inferencia",
  "Idea principal": "idea_principal",
  Crítica: "critica",
  Vocabulario: "vocabulario",
};

/** Lee la sección 4 de docs/contenido.md: título, párrafos y preguntas. */
function leerDocumento() {
  const md = readFileSync(join(process.cwd(), "docs", "contenido.md"), "utf8").replace(
    /\r\n/g,
    "\n",
  );
  const inicio = md.indexOf("## 4. Test de lectura del punto de partida");
  const fin = md.indexOf("\n## 5.", inicio);
  if (inicio < 0 || fin < 0) throw new Error("No se encontró la sección 4 en docs/contenido.md");
  const seccion = md.slice(inicio, fin);

  const titulo = /\*\*«([^»]+)»\*\* \(id `test-inicial`\)/.exec(seccion)?.[1];
  const parrafos: string[] = [];
  let actual: string[] = [];
  for (const linea of seccion.split("\n")) {
    if (!linea.startsWith(">")) {
      if (actual.length) parrafos.push(actual.join(" "));
      actual = [];
      continue;
    }
    const contenido = linea.replace(/^>\s?/, "").trim();
    if (contenido === "") {
      if (actual.length) parrafos.push(actual.join(" "));
      actual = [];
    } else actual.push(contenido);
  }
  if (actual.length) parrafos.push(actual.join(" "));

  const preguntas: PreguntaDoc[] = [];
  for (const m of seccion.matchAll(/^\d+\. \*\(([^)]+)\)\* (.+\?) (.+)$/gm)) {
    const tipo = TIPO_DEL_DOC[m[1] as string];
    if (!tipo) throw new Error(`Tipo desconocido en el documento: ${m[1]}`);
    const crudas = (m[3] as string).split(" · ");
    const correcta = crudas.findIndex((o) => /^\*\*.+\*\*$/.test(o));
    preguntas.push({
      tipo,
      enunciado: m[2] as string,
      opciones: crudas.map((o) => o.replace(/^\*\*(.+)\*\*$/, "$1")),
      correcta,
    });
  }
  return { titulo, parrafos, preguntas };
}

const contar = (parrafos: string[]) => parrafos.join(" ").split(/\s+/u).filter(Boolean).length;
const DOC = leerDocumento();

describe("el documento (docs/contenido.md, sección 4) se puede leer", () => {
  it("tiene título, 7 párrafos de 372 palabras y 5 preguntas con su correcta", () => {
    expect(DOC.titulo).toBe("El huerto en la azotea");
    expect(DOC.parrafos).toHaveLength(7);
    expect(contar(DOC.parrafos)).toBe(372);
    expect(DOC.preguntas).toHaveLength(5);
    expect(DOC.preguntas.map((p) => p.correcta)).toEqual([1, 2, 3, 0, 1]);
  });
});

describe("TEST_INICIAL es el texto del documento", () => {
  it("id «test-inicial», es_test true y el mismo título", () => {
    expect(TEST_INICIAL.id).toBe("test-inicial");
    expect(TEST_INICIAL.es_test).toBe(true);
    expect(TEST_INICIAL.titulo).toBe(DOC.titulo);
  });

  it("los mismos párrafos, palabra por palabra y en el mismo orden", () => {
    expect(TEST_INICIAL.parrafos).toEqual(DOC.parrafos);
  });

  it("las mismas preguntas: tipo, enunciado, opciones en el mismo orden y la misma correcta", () => {
    expect(
      TEST_INICIAL.preguntas.map(({ tipo, enunciado, opciones, correcta }) => ({
        tipo,
        enunciado,
        opciones,
        correcta,
      })),
    ).toEqual(DOC.preguntas);
  });

  it("ids de las preguntas: test-inicial-1 a test-inicial-5", () => {
    expect(TEST_INICIAL.preguntas.map((p) => p.id)).toEqual([
      "test-inicial-1",
      "test-inicial-2",
      "test-inicial-3",
      "test-inicial-4",
      "test-inicial-5",
    ]);
  });
});

describe("TEST_INICIAL cumple las reglas del test", () => {
  const t: TextoCurso = TEST_INICIAL;

  it("entre 300 y 600 palabras", () => {
    const n = contar(t.parrafos);
    expect(n).toBeGreaterThanOrEqual(300);
    expect(n).toBeLessThanOrEqual(600);
  });

  it("varios párrafos, ninguno vacío ni con espacios sobrantes", () => {
    expect(t.parrafos.length).toBeGreaterThanOrEqual(2);
    for (const p of t.parrafos) {
      expect(p.trim()).toBe(p);
      expect(p.length).toBeGreaterThan(0);
      expect(p).not.toMatch(/\s{2,}|\n/);
    }
  });

  it("5 preguntas: 2 literales, 2 de inferencia y 1 de idea principal", () => {
    expect(t.preguntas).toHaveLength(5);
    const cuenta = (tipo: TipoPregunta) => t.preguntas.filter((p) => p.tipo === tipo).length;
    expect(cuenta("literal")).toBe(2);
    expect(cuenta("inferencia")).toBe(2);
    expect(cuenta("idea_principal")).toBe(1);
  });

  it("cada pregunta: 4 opciones distintas, no vacías, y una sola correcta (índice 0 a 3)", () => {
    for (const p of t.preguntas) {
      expect(p.opciones).toHaveLength(4);
      const normal = p.opciones.map((o) => o.trim().toLocaleLowerCase("es"));
      expect(new Set(normal).size, p.id).toBe(4);
      for (const o of p.opciones) expect(o.trim().length, p.id).toBeGreaterThan(0);
      expect(Number.isInteger(p.correcta), p.id).toBe(true);
      expect(p.correcta, p.id).toBeGreaterThanOrEqual(0);
      expect(p.correcta, p.id).toBeLessThan(4);
    }
  });

  it("ids de pregunta únicos y enunciados no vacíos", () => {
    expect(new Set(t.preguntas.map((p) => p.id)).size).toBe(t.preguntas.length);
    for (const p of t.preguntas) expect(p.enunciado.trim().length).toBeGreaterThan(0);
  });

  it("la correcta no se delata por ser la opción más larga en todas las preguntas", () => {
    const masLarga = t.preguntas.filter((p) => {
      const largos = p.opciones.map((o) => o.length);
      return largos[p.correcta] === Math.max(...largos);
    });
    expect(masLarga.length).toBeLessThan(t.preguntas.length);
  });
});
