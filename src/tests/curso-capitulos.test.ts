// @QA Bolt 022 (docs/bolts/022-capitulo-guiado.md), historia 1: la función pura capitulosEnOrden y
// sus constantes. Escritas antes de implementar (D-31). Contrato (plan, sección 4, y lo acordado):
//   src/curso/capitulos.ts -> ORDEN_GENEROS, NOMBRE_GENERO, capitulosEnOrden(genero, capitulos)
// - Primero va el capítulo del género elegido («mezclar» empieza por misterio, decisión 2).
// - Después, los otros en el orden fijo misterio, aventura, ciencia_ficcion.
// - Al final, los de género null o desconocido (en el orden en que llegaron).
// - No modifica la lista de entrada.
import { describe, expect, it } from "vitest";
import { TEXTOS, type TextoCurso } from "../contenido/textos";
import { capitulosEnOrden, NOMBRE_GENERO, ORDEN_GENEROS } from "../curso/capitulos";
import type { GeneroPreferido } from "../datos/contratos";

/** Un capítulo mínimo para la prueba (la función solo mira el género). */
function cap(id: string, genero: string | null): TextoCurso {
  return {
    id,
    titulo: `Título ${id}`,
    uso: "capitulo",
    genero: genero as TextoCurso["genero"],
    parrafos: ["uno", "dos"],
    es_test: false,
    preguntas: [],
  };
}

const M = cap("m", "misterio");
const A = cap("a", "aventura");
const C = cap("c", "ciencia_ficcion");
const ids = (xs: TextoCurso[]) => xs.map((x) => x.id);

describe("constantes", () => {
  it("ORDEN_GENEROS es el orden fijo misterio, aventura, ciencia_ficcion", () => {
    expect(ORDEN_GENEROS).toEqual(["misterio", "aventura", "ciencia_ficcion"]);
  });

  it("NOMBRE_GENERO da el nombre en pantalla de cada género", () => {
    expect(NOMBRE_GENERO).toEqual({
      misterio: "Misterio",
      aventura: "Aventura",
      ciencia_ficcion: "Ciencia ficción",
    });
  });
});

describe("capitulosEnOrden con los 4 géneros del perfil", () => {
  const casos: [GeneroPreferido, string[]][] = [
    ["misterio", ["m", "a", "c"]],
    ["aventura", ["a", "m", "c"]],
    ["ciencia_ficcion", ["c", "m", "a"]],
    // «Mezclar» empieza por Misterio (decisión 2 del Bolt 022).
    ["mezclar", ["m", "a", "c"]],
  ];
  for (const [genero, esperado] of casos)
    it(`${genero}: ${esperado.join(", ")}`, () => {
      expect(ids(capitulosEnOrden(genero, [M, A, C]))).toEqual(esperado);
    });

  it("el resultado no depende del orden de entrada", () => {
    const permutaciones = [
      [M, A, C],
      [M, C, A],
      [A, M, C],
      [A, C, M],
      [C, M, A],
      [C, A, M],
    ];
    for (const genero of ["misterio", "aventura", "ciencia_ficcion", "mezclar"] as const) {
      const base = ids(capitulosEnOrden(genero, [M, A, C]));
      for (const p of permutaciones)
        expect(ids(capitulosEnOrden(genero, p)), `${genero} con ${ids(p).join("")}`).toEqual(base);
    }
  });

  it("devuelve los mismos objetos (no copias distintas ni textos inventados)", () => {
    const r = capitulosEnOrden("aventura", [M, A, C]);
    expect(r).toHaveLength(3);
    expect(r[0]).toBe(A);
    expect(r[1]).toBe(M);
    expect(r[2]).toBe(C);
  });
});

describe("capitulosEnOrden con capítulos faltantes", () => {
  it("sin el capítulo del género elegido, siguen los otros en el orden fijo", () => {
    expect(ids(capitulosEnOrden("aventura", [C, M]))).toEqual(["m", "c"]);
    expect(ids(capitulosEnOrden("misterio", [C, A]))).toEqual(["a", "c"]);
    expect(ids(capitulosEnOrden("ciencia_ficcion", [A, M]))).toEqual(["m", "a"]);
    expect(ids(capitulosEnOrden("mezclar", [C, A]))).toEqual(["a", "c"]);
  });

  it("con un solo capítulo, lo devuelve; con ninguno, una lista vacía", () => {
    expect(ids(capitulosEnOrden("misterio", [C]))).toEqual(["c"]);
    expect(ids(capitulosEnOrden("aventura", [A]))).toEqual(["a"]);
    expect(capitulosEnOrden("ciencia_ficcion", [])).toEqual([]);
  });
});

describe("capitulosEnOrden con género null o desconocido", () => {
  it("los de género null van al final, después de los tres géneros", () => {
    const sin = cap("sin", null);
    for (const genero of ["misterio", "aventura", "ciencia_ficcion", "mezclar"] as const) {
      const r = ids(capitulosEnOrden(genero, [sin, C, A, M]));
      expect(r[r.length - 1], genero).toBe("sin");
      expect(r).toHaveLength(4);
    }
    expect(ids(capitulosEnOrden("aventura", [sin, C, A, M]))).toEqual(["a", "m", "c", "sin"]);
  });

  it("un género desconocido (o «mezclar» como género de un texto) también va al final", () => {
    const raro = cap("raro", "terror");
    const mezclar = cap("mezclar", "mezclar");
    expect(ids(capitulosEnOrden("ciencia_ficcion", [raro, A, mezclar, C]))).toEqual([
      "c",
      "a",
      "raro",
      "mezclar",
    ]);
  });

  it("varios al final conservan el orden en que llegaron", () => {
    const x = cap("x", null);
    const y = cap("y", "terror");
    const z = cap("z", null);
    expect(ids(capitulosEnOrden("misterio", [x, M, y, z]))).toEqual(["m", "x", "y", "z"]);
    expect(ids(capitulosEnOrden("misterio", [z, y, M, x]))).toEqual(["m", "z", "y", "x"]);
  });
});

describe("capitulosEnOrden es pura", () => {
  it("no modifica la lista de entrada ni sus textos", () => {
    const entrada = [C, cap("sin", null), A, M];
    const copia = structuredClone(entrada);
    const idsAntes = ids(entrada);
    const r = capitulosEnOrden("aventura", entrada);
    expect(ids(entrada)).toEqual(idsAntes);
    expect(entrada).toEqual(copia);
    expect(r).not.toBe(entrada);
  });

  it("funciona con una lista congelada (no la ordena en su lugar)", () => {
    const entrada = Object.freeze([C, A, M]) as unknown as TextoCurso[];
    expect(ids(capitulosEnOrden("misterio", entrada))).toEqual(["m", "a", "c"]);
  });

  it("misma entrada, misma salida", () => {
    const a = ids(capitulosEnOrden("ciencia_ficcion", [M, A, C]));
    const b = ids(capitulosEnOrden("ciencia_ficcion", [M, A, C]));
    expect(a).toEqual(b);
  });
});

describe("con los capítulos reales (textos.json)", () => {
  const capitulos = TEXTOS.filter((t) => t.uso === "capitulo");

  it("hay exactamente un capítulo por género", () => {
    expect(capitulos.map((t) => t.genero).sort()).toEqual(
      ["aventura", "ciencia_ficcion", "misterio"].sort(),
    );
  });

  it("cada género del perfil abre con su capítulo; «mezclar» con el de misterio", () => {
    const primero = (g: GeneroPreferido) => capitulosEnOrden(g, capitulos)[0]?.id;
    expect(primero("misterio")).toBe("cap1-misterio");
    expect(primero("aventura")).toBe("cap1-aventura");
    expect(primero("ciencia_ficcion")).toBe("cap1-ciencia-ficcion");
    expect(primero("mezclar")).toBe("cap1-misterio");
  });

  it("los tres intentos dan tres géneros distintos y el cuarto vuelve al primero (intentos mod 3)", () => {
    for (const g of ["misterio", "aventura", "ciencia_ficcion", "mezclar"] as const) {
      const orden = capitulosEnOrden(g, capitulos);
      const porIntento = [0, 1, 2, 3].map((i) => orden[i % orden.length]?.genero);
      expect(new Set(porIntento.slice(0, 3)).size, g).toBe(3);
      expect(porIntento[3], g).toBe(porIntento[0]);
    }
  });
});
