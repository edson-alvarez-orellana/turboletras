// @QA Bolt 020, historia 1: los textos del curso según su uso (src/contenido/textos.json, tipado en
// textos.ts). Escritas antes de implementar (D-31). Contrato (plan del Bolt 020, sección 4):
// - TextoCurso suma `uso: "test" | "practica" | "capitulo"` y
//   `genero: "misterio" | "aventura" | "ciencia_ficcion" | null` (null salvo en «capitulo»);
// - el test inicial queda con uso "test" y genero null;
// - 3 textos de práctica nuevos, practica-1 a practica-3: originales, de 200 a 300 palabras, con 5
//   preguntas de 4 opciones (2 literales, 2 de inferencia y 1 de idea principal) y es_test false.
// El texto en sí lo revisa Edson en el checkpoint 2 (P-04); aquí solo las reglas.
import { describe, expect, it } from "vitest";
import {
  contarPalabras,
  TEST_INICIAL,
  TEXTOS,
  type TextoCurso,
  type TipoPregunta,
} from "../contenido/textos";

const PRACTICA = ["practica-1", "practica-2", "practica-3"];
const practica = (id: string): TextoCurso => {
  const t = TEXTOS.find((x) => x.id === id);
  if (!t) throw new Error(`Falta ${id} en textos.json`);
  return t;
};

describe("el test inicial con su uso", () => {
  it("uso «test», genero null y es_test true", () => {
    expect(TEST_INICIAL.uso).toBe("test");
    expect(TEST_INICIAL.genero).toBeNull();
    expect(TEST_INICIAL.es_test).toBe(true);
  });
});

describe("todos los textos", () => {
  it("ids únicos; uso conocido; genero null salvo en capítulo; es_test solo en el uso «test»", () => {
    expect(new Set(TEXTOS.map((t) => t.id)).size).toBe(TEXTOS.length);
    for (const t of TEXTOS) {
      expect(["test", "practica", "capitulo"], t.id).toContain(t.uso);
      expect(t.es_test, t.id).toBe(t.uso === "test");
      if (t.uso === "capitulo")
        expect(["misterio", "aventura", "ciencia_ficcion"], t.id).toContain(t.genero);
      else expect(t.genero, t.id).toBeNull();
    }
  });

  it("los ids de pregunta no se repiten entre textos (las respuestas guardadas los usan)", () => {
    const ids = TEXTOS.flatMap((t) => t.preguntas.map((p) => p.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("los 3 textos de práctica", () => {
  it("existen practica-1, practica-2 y practica-3, con uso «practica», sin género y sin ser test", () => {
    for (const id of PRACTICA) {
      const t = practica(id);
      expect(t.uso, id).toBe("practica");
      expect(t.genero, id).toBeNull();
      expect(t.es_test, id).toBe(false);
    }
    expect(TEXTOS.filter((t) => t.uso === "practica").map((t) => t.id)).toEqual(
      expect.arrayContaining(PRACTICA),
    );
  });

  it("cada uno tiene título propio y entre 200 y 300 palabras (contadas como el lector)", () => {
    const titulos = new Set<string>();
    for (const id of PRACTICA) {
      const t = practica(id);
      expect(t.titulo.trim().length, id).toBeGreaterThan(0);
      titulos.add(t.titulo);
      const n = contarPalabras(t);
      expect(n, id).toBeGreaterThanOrEqual(200);
      expect(n, id).toBeLessThanOrEqual(300);
    }
    // Los títulos se distinguen: así se nota en pantalla que «otro texto» es otro.
    expect(titulos.size).toBe(PRACTICA.length);
    expect(titulos.has(TEST_INICIAL.titulo)).toBe(false);
  });

  it("párrafos: al menos 2, ninguno vacío ni con espacios sobrantes", () => {
    for (const id of PRACTICA) {
      const t = practica(id);
      expect(t.parrafos.length, id).toBeGreaterThanOrEqual(2);
      for (const p of t.parrafos) {
        expect(p.trim(), id).toBe(p);
        expect(p.length, id).toBeGreaterThan(0);
        expect(p, id).not.toMatch(/\s{2,}|\n/);
      }
    }
  });

  it("son textos distintos entre sí y del test (no hay párrafos copiados)", () => {
    const todos = [...PRACTICA.map((id) => practica(id)), TEST_INICIAL].flatMap((t) => t.parrafos);
    expect(new Set(todos).size).toBe(todos.length);
  });

  it("5 preguntas: 2 literales, 2 de inferencia y 1 de idea principal", () => {
    for (const id of PRACTICA) {
      const t = practica(id);
      expect(t.preguntas, id).toHaveLength(5);
      const cuenta = (tipo: TipoPregunta) => t.preguntas.filter((p) => p.tipo === tipo).length;
      expect(cuenta("literal"), id).toBe(2);
      expect(cuenta("inferencia"), id).toBe(2);
      expect(cuenta("idea_principal"), id).toBe(1);
    }
  });

  it("cada pregunta: id, enunciado, 4 opciones distintas no vacías y una sola correcta (0 a 3)", () => {
    for (const id of PRACTICA) {
      for (const p of practica(id).preguntas) {
        const et = `${id} / ${p.id}`;
        expect(p.id.trim().length, et).toBeGreaterThan(0);
        expect(p.enunciado.trim().length, et).toBeGreaterThan(0);
        expect(p.opciones, et).toHaveLength(4);
        const normal = p.opciones.map((o) => o.trim().toLocaleLowerCase("es"));
        expect(new Set(normal).size, et).toBe(4);
        for (const o of p.opciones) expect(o.trim().length, et).toBeGreaterThan(0);
        expect(Number.isInteger(p.correcta), et).toBe(true);
        expect(p.correcta, et).toBeGreaterThanOrEqual(0);
        expect(p.correcta, et).toBeLessThan(4);
      }
    }
  });

  it("la correcta no siempre está en la misma posición ni es siempre la más larga", () => {
    for (const id of PRACTICA) {
      const t = practica(id);
      expect(new Set(t.preguntas.map((p) => p.correcta)).size, id).toBeGreaterThan(1);
      const masLarga = t.preguntas.filter((p) => {
        const largos = p.opciones.map((o) => o.length);
        return largos[p.correcta] === Math.max(...largos);
      });
      expect(masLarga.length, id).toBeLessThan(t.preguntas.length);
    }
  });
});

// ---------- Bolt 022: los capítulos 1 de la historia (docs/bolts/022-capitulo-guiado.md) ----------
// Un capítulo 1 por género, de uso «capitulo», de 300 a 600 palabras (unas 360), con 5 preguntas
// (2 literales, 2 de inferencia y 1 de idea principal) de 4 opciones. El texto lo revisa Edson en el
// checkpoint 2 (P-04); aquí solo las reglas.
const CAPITULOS = [
  ["cap1-misterio", "misterio", "El reloj que no marcaba la hora"],
  ["cap1-aventura", "aventura", "El mapa del río escondido"],
  ["cap1-ciencia-ficcion", "ciencia_ficcion", "La planta que hablaba en colores"],
] as const;

describe("Bolt 022: los 3 capítulos 1", () => {
  it("existen los tres, con uso «capitulo», su género, su título y sin ser test", () => {
    for (const [id, genero, titulo] of CAPITULOS) {
      const t = practica(id);
      expect(t.uso, id).toBe("capitulo");
      expect(t.genero, id).toBe(genero);
      expect(t.titulo, id).toBe(titulo);
      expect(t.es_test, id).toBe(false);
    }
  });

  it("hay exactamente un capítulo por género (ni falta ni sobra ninguno)", () => {
    const capitulos = TEXTOS.filter((t) => t.uso === "capitulo");
    expect(capitulos.map((t) => t.id).sort()).toEqual(CAPITULOS.map(([id]) => id).sort());
    expect(new Set(capitulos.map((t) => t.genero)).size).toBe(3);
  });

  it("cada uno tiene entre 300 y 600 palabras (contadas como el lector)", () => {
    for (const [id] of CAPITULOS) {
      const n = contarPalabras(practica(id));
      expect(n, id).toBeGreaterThanOrEqual(300);
      expect(n, id).toBeLessThanOrEqual(600);
    }
  });

  it("párrafos: al menos 2, ninguno vacío ni con espacios sobrantes; no copiados de otros textos", () => {
    for (const [id] of CAPITULOS) {
      const t = practica(id);
      expect(t.parrafos.length, id).toBeGreaterThanOrEqual(2);
      for (const p of t.parrafos) {
        expect(p.trim(), id).toBe(p);
        expect(p.length, id).toBeGreaterThan(0);
        expect(p, id).not.toMatch(/\s{2,}|\n/);
      }
    }
    const todos = TEXTOS.flatMap((t) => t.parrafos);
    expect(new Set(todos).size).toBe(todos.length);
  });

  it("títulos distintos entre sí y de los demás textos", () => {
    const titulos = TEXTOS.map((t) => t.titulo);
    expect(new Set(titulos).size).toBe(titulos.length);
  });

  it("5 preguntas: 2 literales, 2 de inferencia y 1 de idea principal, de 4 opciones bien formadas", () => {
    for (const [id] of CAPITULOS) {
      const t = practica(id);
      expect(t.preguntas, id).toHaveLength(5);
      const cuenta = (tipo: TipoPregunta) => t.preguntas.filter((p) => p.tipo === tipo).length;
      expect(cuenta("literal"), id).toBe(2);
      expect(cuenta("inferencia"), id).toBe(2);
      expect(cuenta("idea_principal"), id).toBe(1);
      for (const p of t.preguntas) {
        const et = `${id} / ${p.id}`;
        expect(p.enunciado.trim().length, et).toBeGreaterThan(0);
        expect(p.opciones, et).toHaveLength(4);
        const normal = p.opciones.map((o) => o.trim().toLocaleLowerCase("es"));
        expect(new Set(normal).size, et).toBe(4);
        for (const o of p.opciones) expect(o.trim().length, et).toBeGreaterThan(0);
        expect(Number.isInteger(p.correcta), et).toBe(true);
        expect(p.correcta, et).toBeGreaterThanOrEqual(0);
        expect(p.correcta, et).toBeLessThan(4);
      }
    }
  });

  it("la correcta no siempre está en la misma posición ni es siempre la más larga", () => {
    for (const [id] of CAPITULOS) {
      const t = practica(id);
      expect(new Set(t.preguntas.map((p) => p.correcta)).size, id).toBeGreaterThan(1);
      const masLarga = t.preguntas.filter((p) => {
        const largos = p.opciones.map((o) => o.length);
        return largos[p.correcta] === Math.max(...largos);
      });
      expect(masLarga.length, id).toBeLessThan(t.preguntas.length);
    }
  });
});
