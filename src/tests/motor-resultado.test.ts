// @QA Bolt 016, historia 2: resultado de una lectura (plan-tecnico.md, 6.1). Función pura: la
// velocidad nunca va sin la comprensión; en automático no hay PPM medida. Escritas antes de
// implementar (D-31).
//
// Interpretaciones fijadas:
// - comprensionPct = aciertos ÷ preguntas × 100, sin redondear (1 de 3 = 33,33…).
// - Manual: ppm = palabras ÷ (tiempoMs ÷ 60 000) y ppmEfectiva = ppm × comprensionPct ÷ 100, sin
//   redondear; ppmConfigurada es null aunque se pase.
// - Manual con tiempo cero: ppm y ppmEfectiva son null (no se divide por cero) y fiable es true.
// - Automático: ppm y ppmEfectiva son null, ppmConfigurada es la recibida y fiable es true.
// - fiable es false solo si ppm > 600 (estricto) y comprensionPct < 60 (estricto).
// - El resultado repite modo, palabras, tiempoMs, aciertos y preguntas.
// - preguntas = 0 no se usa (siempre hay preguntas): no se prueba.
import { describe, expect, it } from "vitest";
import {
  COMPRENSION_SUPERFICIAL,
  calcularResultado,
  PPM_SUPERFICIAL,
  type ResultadoLectura,
} from "../motor/resultado";

describe("constantes de lectura superficial", () => {
  it("600 PPM y 60 % de comprensión", () => {
    expect(PPM_SUPERFICIAL).toBe(600);
    expect(COMPRENSION_SUPERFICIAL).toBe(60);
  });
});

describe("calcularResultado en manual", () => {
  it("65 s, 197 palabras y 4 de 5: comprensión 80 %, PPM y PPM efectiva sin redondear", () => {
    const r = calcularResultado({
      modo: "manual",
      palabras: 197,
      tiempoMs: 65_000,
      aciertos: 4,
      preguntas: 5,
    });
    const ppm = 197 / (65_000 / 60_000);
    expect(r).toEqual<ResultadoLectura>({
      modo: "manual",
      palabras: 197,
      tiempoMs: 65_000,
      aciertos: 4,
      preguntas: 5,
      comprensionPct: expect.closeTo(80, 10) as unknown as number,
      ppm: expect.closeTo(ppm, 8) as unknown as number,
      ppmEfectiva: expect.closeTo(ppm * 0.8, 8) as unknown as number,
      ppmConfigurada: null,
      fiable: true,
    });
    expect(r.ppm as number).toBeCloseTo(181.846, 2);
    expect(r.ppmEfectiva as number).toBeCloseTo(145.477, 2);
  });

  it("PPM = palabras ÷ minutos: 300 palabras en 2 min son 300 ÷ 2 = 150", () => {
    const r = calcularResultado({
      modo: "manual",
      palabras: 300,
      tiempoMs: 120_000,
      aciertos: 5,
      preguntas: 5,
    });
    expect(r.comprensionPct).toBe(100);
    expect(r.ppm).toBeCloseTo(150, 10);
    expect(r.ppmEfectiva).toBeCloseTo(150, 10);
  });

  it("la comprensión no se redondea: 1 de 3 es 33,33… y la PPM efectiva usa ese valor", () => {
    const r = calcularResultado({
      modo: "manual",
      palabras: 200,
      tiempoMs: 60_000,
      aciertos: 1,
      preguntas: 3,
    });
    expect(r.comprensionPct).toBeCloseTo(100 / 3, 10);
    expect(r.comprensionPct).not.toBe(33);
    expect(r.ppm).toBeCloseTo(200, 10);
    expect(r.ppmEfectiva).toBeCloseTo(200 / 3, 10);
  });

  it("cero aciertos: comprensión 0 y PPM efectiva 0 (la PPM sí se mide)", () => {
    const r = calcularResultado({
      modo: "manual",
      palabras: 197,
      tiempoMs: 65_000,
      aciertos: 0,
      preguntas: 5,
    });
    expect(r.comprensionPct).toBe(0);
    expect(r.ppm).toBeCloseTo(197 / (65_000 / 60_000), 8);
    expect(r.ppmEfectiva).toBe(0);
    expect(r.fiable).toBe(true);
  });

  it("tiempo cero: PPM y PPM efectiva null (no se divide por cero) y fiable", () => {
    const r = calcularResultado({
      modo: "manual",
      palabras: 197,
      tiempoMs: 0,
      aciertos: 0,
      preguntas: 5,
    });
    expect(r.ppm).toBeNull();
    expect(r.ppmEfectiva).toBeNull();
    expect(r.comprensionPct).toBe(0);
    expect(r.fiable).toBe(true);
    expect(r.ppmConfigurada).toBeNull();
  });

  it("en manual no hay velocidad configurada, aunque se pase", () => {
    const r = calcularResultado({
      modo: "manual",
      palabras: 100,
      tiempoMs: 30_000,
      aciertos: 3,
      preguntas: 5,
      ppmConfigurada: 250,
    });
    expect(r.ppmConfigurada).toBeNull();
    expect(r.ppm).toBeCloseTo(200, 10);
  });
});

describe("fiable: la regla de lectura superficial y sus bordes", () => {
  /** 100 palabras en `ms` milisegundos, con `aciertos` de `preguntas`. */
  const manual = (ms: number, aciertos: number, preguntas = 5) =>
    calcularResultado({ modo: "manual", palabras: 100, tiempoMs: ms, aciertos, preguntas });

  it("exactamente 600 PPM no es superficial, ni con cero aciertos", () => {
    const r = manual(10_000, 0); // 100 palabras en 10 s = 600 PPM
    expect(r.ppm).toBeCloseTo(600, 10);
    expect(r.fiable).toBe(true);
  });

  it("más de 600 PPM con menos del 60 % es superficial", () => {
    expect(manual(9_000, 2).fiable).toBe(false); // 666,7 PPM, 40 %
    expect(manual(9_999, 0).fiable).toBe(false); // apenas más de 600, 0 %
    expect(manual(1_000, 2).fiable).toBe(false); // 6000 PPM, 40 %
    // 59 de 100: justo bajo el 60 %.
    expect(manual(1_000, 59, 100).fiable).toBe(false);
  });

  it("exactamente 60 % de comprensión es fiable, aunque la PPM sea altísima", () => {
    const r = manual(1_000, 3); // 6000 PPM, 3 de 5 = 60 %
    expect(r.comprensionPct).toBe(60);
    expect(r.fiable).toBe(true);
    expect(manual(1_000, 60, 100).fiable).toBe(true);
  });

  it("menos del 60 % a velocidad normal es fiable", () => {
    expect(manual(65_000, 0).fiable).toBe(true);
    expect(manual(30_000, 2).fiable).toBe(true);
  });

  it("los bordes coinciden con las constantes", () => {
    // ppm justo en el umbral y comprensión justo bajo él: fiable.
    const enUmbral = calcularResultado({
      modo: "manual",
      palabras: PPM_SUPERFICIAL,
      tiempoMs: 60_000,
      aciertos: 0,
      preguntas: 5,
    });
    expect(enUmbral.fiable).toBe(true);
    const encima = calcularResultado({
      modo: "manual",
      palabras: PPM_SUPERFICIAL + 1,
      tiempoMs: 60_000,
      aciertos: COMPRENSION_SUPERFICIAL - 1,
      preguntas: 100,
    });
    expect(encima.fiable).toBe(false);
  });
});

describe("calcularResultado en automático", () => {
  it("sin PPM ni PPM efectiva: solo la velocidad configurada, que no es una medición", () => {
    const r = calcularResultado({
      modo: "automatico",
      palabras: 197,
      tiempoMs: 59_100,
      aciertos: 4,
      preguntas: 5,
      ppmConfigurada: 200,
    });
    expect(r).toEqual<ResultadoLectura>({
      modo: "automatico",
      palabras: 197,
      tiempoMs: 59_100,
      aciertos: 4,
      preguntas: 5,
      comprensionPct: expect.closeTo(80, 10) as unknown as number,
      ppm: null,
      ppmEfectiva: null,
      ppmConfigurada: 200,
      fiable: true,
    });
  });

  it("aunque el tiempo sea cortísimo y no acierte nada, es fiable (no hay PPM medida)", () => {
    const r = calcularResultado({
      modo: "automatico",
      palabras: 197,
      tiempoMs: 1_000,
      aciertos: 0,
      preguntas: 5,
      ppmConfigurada: 500,
    });
    expect(r.ppm).toBeNull();
    expect(r.ppmEfectiva).toBeNull();
    expect(r.ppmConfigurada).toBe(500);
    expect(r.comprensionPct).toBe(0);
    expect(r.fiable).toBe(true);
  });
});

describe("pureza", () => {
  it("no cambia la entrada y repite el mismo resultado", () => {
    const entrada = {
      modo: "manual" as const,
      palabras: 197,
      tiempoMs: 65_000,
      aciertos: 4,
      preguntas: 5,
    };
    const copia = { ...entrada };
    expect(calcularResultado(entrada)).toEqual(calcularResultado(entrada));
    expect(entrada).toEqual(copia);
  });
});
