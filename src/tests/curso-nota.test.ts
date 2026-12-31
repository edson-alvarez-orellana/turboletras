// @QA Bolt 020, historia 1: la nota mínima (P-08) y el texto de cada intento. Funciones puras de
// src/curso/nota.ts. Escritas antes de implementar (D-31). Contrato (docs/bolts/020-luciernaga-y-
// nota-minima.md, sección 4, y lo acordado con @Builder):
//   NOTA_MINIMA_PCT = 60, INTENTOS_PARA_AYUDA = 2
//   aprobada({ comprensionPct, fiable }) -> comprensionPct >= 60 && fiable
//   textoDelIntento(textos, intentos) -> textos[intentos mod largo]; intentos negativos o no
//     enteros cuentan como 0; con la lista vacía lanza un error.
import { describe, expect, it } from "vitest";
import { aprobada, INTENTOS_PARA_AYUDA, NOTA_MINIMA_PCT, textoDelIntento } from "../curso/nota";
import { calcularResultado } from "../motor/resultado";

describe("constantes de la nota mínima (en un solo lugar)", () => {
  it("la nota mínima es 60 % (3 de 5) y la ayuda aparece desde el segundo intento fallido", () => {
    expect(NOTA_MINIMA_PCT).toBe(60);
    expect(INTENTOS_PARA_AYUDA).toBe(2);
  });
});

describe("aprobada", () => {
  it("en el borde: 60 aprueba, 59,99 no", () => {
    expect(aprobada({ comprensionPct: 60, fiable: true })).toBe(true);
    expect(aprobada({ comprensionPct: 59.99, fiable: true })).toBe(false);
  });

  it("por encima de la nota aprueba (80 y 100)", () => {
    expect(aprobada({ comprensionPct: 80, fiable: true })).toBe(true);
    expect(aprobada({ comprensionPct: 100, fiable: true })).toBe(true);
  });

  it("por debajo no aprueba (0, 20 y 40)", () => {
    for (const comprensionPct of [0, 20, 40])
      expect(aprobada({ comprensionPct, fiable: true }), String(comprensionPct)).toBe(false);
  });

  it("una lectura no fiable nunca aprueba, aunque acierte todo", () => {
    for (const comprensionPct of [60, 80, 100])
      expect(aprobada({ comprensionPct, fiable: false }), String(comprensionPct)).toBe(false);
    expect(aprobada({ comprensionPct: 0, fiable: false })).toBe(false);
  });

  it("con aciertos de 5 preguntas: 3, 4 y 5 aprueban; 0, 1 y 2 no", () => {
    const de = (aciertos: number) => (aciertos / 5) * 100;
    expect(
      [0, 1, 2, 3, 4, 5].map((a) => aprobada({ comprensionPct: de(a), fiable: true })),
    ).toEqual([false, false, false, true, true, true]);
  });

  it("acepta directamente el resultado de calcularResultado (manual)", () => {
    // 250 palabras en 75 s = 200 PPM: fiable. 3 de 5 aprueba; 2 de 5 no.
    const tres = calcularResultado({
      modo: "manual",
      palabras: 250,
      tiempoMs: 75_000,
      aciertos: 3,
      preguntas: 5,
    });
    const dos = calcularResultado({
      modo: "manual",
      palabras: 250,
      tiempoMs: 75_000,
      aciertos: 2,
      preguntas: 5,
    });
    expect(aprobada(tres)).toBe(true);
    expect(aprobada(dos)).toBe(false);
    // Demasiado rápido (250 palabras en 5 s = 3000 PPM): no fiable, no aprueba con 5 de 5.
    const veloz = calcularResultado({
      modo: "manual",
      palabras: 250,
      tiempoMs: 5_000,
      aciertos: 5,
      preguntas: 5,
    });
    expect(veloz.fiable).toBe(false);
    expect(aprobada(veloz)).toBe(false);
  });

  it("es pura: no modifica la entrada", () => {
    const r = Object.freeze({ comprensionPct: 60, fiable: true });
    expect(aprobada(r)).toBe(true);
    expect(r).toEqual({ comprensionPct: 60, fiable: true });
  });
});

describe("textoDelIntento", () => {
  const TRES = ["practica-1", "practica-2", "practica-3"];

  it("intento 0 es el primero; cada intento fallido pasa al siguiente", () => {
    expect(textoDelIntento(TRES, 0)).toBe("practica-1");
    expect(textoDelIntento(TRES, 1)).toBe("practica-2");
    expect(textoDelIntento(TRES, 2)).toBe("practica-3");
  });

  it("con 3 textos, el primero se repite recién en el cuarto intento (vuelta completa)", () => {
    expect(textoDelIntento(TRES, 3)).toBe("practica-1");
    expect(textoDelIntento(TRES, 4)).toBe("practica-2");
    expect(textoDelIntento(TRES, 5)).toBe("practica-3");
  });

  it("dos intentos seguidos nunca dan el mismo texto (con más de un texto)", () => {
    for (let i = 0; i < 20; i++)
      expect(textoDelIntento(TRES, i + 1), `intento ${i}`).not.toBe(textoDelIntento(TRES, i));
  });

  it("intentos grandes siguen el módulo", () => {
    expect(textoDelIntento(TRES, 300)).toBe("practica-1");
    expect(textoDelIntento(TRES, 1_000_001)).toBe(TRES[1_000_001 % 3]);
    expect(textoDelIntento(TRES, Number.MAX_SAFE_INTEGER)).toBe(TRES[Number.MAX_SAFE_INTEGER % 3]);
  });

  it("con una lista de 1, siempre ese texto", () => {
    for (const i of [0, 1, 2, 7, 100]) expect(textoDelIntento(["unico"], i)).toBe("unico");
  });

  it("con una lista de 2, alterna", () => {
    expect([0, 1, 2, 3].map((i) => textoDelIntento(["a", "b"], i))).toEqual(["a", "b", "a", "b"]);
  });

  it("intentos negativos, no enteros o que no son números cuentan como 0 (sin lanzar)", () => {
    for (const i of [-1, -4, 1.5, 2.9, Number.NaN, Number.POSITIVE_INFINITY, -0])
      expect(textoDelIntento(TRES, i), String(i)).toBe("practica-1");
  });

  it("siempre devuelve un texto de la lista", () => {
    for (let i = 0; i < 50; i++) expect(TRES).toContain(textoDelIntento(TRES, i));
  });

  it("con la lista vacía lanza un error (no devuelve undefined)", () => {
    expect(() => textoDelIntento([], 0)).toThrow();
    expect(() => textoDelIntento([], 3)).toThrow();
  });

  it("es pura: no modifica la lista", () => {
    const lista = [...TRES];
    textoDelIntento(lista, 4);
    expect(lista).toEqual(TRES);
  });
});
