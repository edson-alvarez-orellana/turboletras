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
//   Checkpoint 2 del lote A (2026-12-31): también es false si ppm > 1500 (estricto,
//   PPM_MAXIMA_FIABLE), con cualquier comprensión. notaNoFiable(ppm) da la nota según el caso.
// - El resultado repite modo, palabras, tiempoMs, aciertos y preguntas.
// - preguntas = 0 no se usa (siempre hay preguntas): no se prueba.
import { describe, expect, it } from "vitest";
import {
  COMPRENSION_SUPERFICIAL,
  calcularResultado,
  notaNoFiable,
  PPM_MAXIMA_FIABLE,
  PPM_SUPERFICIAL,
  type ResultadoLectura,
} from "../motor/resultado";

describe("constantes de lectura superficial", () => {
  it("600 PPM y 60 % de comprensión", () => {
    expect(PPM_SUPERFICIAL).toBe(600);
    expect(COMPRENSION_SUPERFICIAL).toBe(60);
  });

  it("el tope de velocidad fiable es 1500 PPM", () => {
    expect(PPM_MAXIMA_FIABLE).toBe(1500);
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
    expect(manual(6_000, 2).fiable).toBe(false); // 1000 PPM, 40 % (bajo el tope de 1500)
    // 59 de 100: justo bajo el 60 %.
    expect(manual(6_000, 59, 100).fiable).toBe(false); // 1000 PPM
  });

  it("exactamente 60 % de comprensión es fiable con más de 600 PPM, mientras no pase de 1500", () => {
    const r = manual(5_000, 3); // 1200 PPM, 3 de 5 = 60 %
    expect(r.comprensionPct).toBe(60);
    expect(r.fiable).toBe(true);
    expect(manual(5_000, 60, 100).fiable).toBe(true);
    expect(manual(4_000, 3).fiable).toBe(true); // 1500 PPM exactas
  });

  it("exactamente 60 % con una PPM altísima (6000) ya no es fiable: pasa de 1500", () => {
    const r = manual(1_000, 3); // 6000 PPM, 3 de 5 = 60 %
    expect(r.comprensionPct).toBe(60);
    expect(r.fiable).toBe(false);
    expect(manual(1_000, 60, 100).fiable).toBe(false);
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

describe("fiable: el tope de 1500 PPM, con cualquier comprensión", () => {
  /** `palabras` en 1 minuto (la PPM es exactamente `palabras`), con `aciertos` de `preguntas`. */
  const enUnMinuto = (palabras: number, aciertos: number, preguntas = 5) =>
    calcularResultado({ modo: "manual", palabras, tiempoMs: 60_000, aciertos, preguntas });

  it("1500 PPM exactas con 100 % es fiable (el tope es estricto)", () => {
    const r = enUnMinuto(1500, 5);
    expect(r.ppm).toBe(1500);
    expect(r.comprensionPct).toBe(100);
    expect(r.fiable).toBe(true);
  });

  it("1501 PPM con 100 % no es fiable", () => {
    const r = enUnMinuto(1501, 5);
    expect(r.ppm).toBe(1501);
    expect(r.fiable).toBe(false);
  });

  it("apenas más de 1500 (fracción) con 100 % no es fiable", () => {
    // 1500 palabras en 59 999 ms: un poco más de 1500 PPM.
    const r = calcularResultado({
      modo: "manual",
      palabras: 1500,
      tiempoMs: 59_999,
      aciertos: 5,
      preguntas: 5,
    });
    expect(r.ppm as number).toBeGreaterThan(1500);
    expect(r.fiable).toBe(false);
  });

  it("más de 1500 no es fiable con cualquier comprensión: 0 %, 60 %, 80 % y 100 %", () => {
    for (const aciertos of [0, 3, 4, 5]) expect(enUnMinuto(1600, aciertos).fiable).toBe(false);
    expect(enUnMinuto(22_320, 5).fiable).toBe(false);
  });

  it("entre 600 y 1500 con buena comprensión es fiable", () => {
    expect(enUnMinuto(601, 3).fiable).toBe(true);
    expect(enUnMinuto(1000, 5).fiable).toBe(true);
    expect(enUnMinuto(1499, 4).fiable).toBe(true);
  });

  it("1500 exactas con menos del 60 % sigue siendo superficial (no fiable)", () => {
    expect(enUnMinuto(1500, 2).fiable).toBe(false);
  });

  it("los bordes coinciden con la constante", () => {
    expect(enUnMinuto(PPM_MAXIMA_FIABLE, 5).fiable).toBe(true);
    expect(enUnMinuto(PPM_MAXIMA_FIABLE + 1, 5).fiable).toBe(false);
  });

  it("la PPM efectiva se sigue calculando aunque no sea fiable (la velocidad va con la comprensión)", () => {
    const r = enUnMinuto(2000, 4);
    expect(r.fiable).toBe(false);
    expect(r.ppm).toBe(2000);
    expect(r.ppmEfectiva).toBeCloseTo(1600, 10);
    expect(r.comprensionPct).toBeCloseTo(80, 10);
  });

  it("tiempo cero sigue siendo fiable (no hay PPM medida)", () => {
    const r = calcularResultado({
      modo: "manual",
      palabras: 1500,
      tiempoMs: 0,
      aciertos: 5,
      preguntas: 5,
    });
    expect(r.ppm).toBeNull();
    expect(r.fiable).toBe(true);
  });
});

describe("notaNoFiable", () => {
  const DEMASIADO_RAPIDO = "Fue tan rápido que no podemos medirlo bien. Lee a tu ritmo de siempre.";
  const SUPERFICIAL = "Leíste muy rápido para lo que recordaste. Prueba un poco más despacio.";

  it("con más de 1500 PPM: «Fue tan rápido…»", () => {
    expect(notaNoFiable(1501)).toBe(DEMASIADO_RAPIDO);
    expect(notaNoFiable(1500.01)).toBe(DEMASIADO_RAPIDO);
    expect(notaNoFiable(22_320)).toBe(DEMASIADO_RAPIDO);
  });

  it("con 1500 exactas o menos: la nota de lectura superficial", () => {
    expect(notaNoFiable(1500)).toBe(SUPERFICIAL);
    expect(notaNoFiable(PPM_MAXIMA_FIABLE)).toBe(SUPERFICIAL);
    expect(notaNoFiable(601)).toBe(SUPERFICIAL);
    expect(notaNoFiable(1116)).toBe(SUPERFICIAL);
  });

  it("sin PPM (null): la nota de lectura superficial, sin romperse", () => {
    expect(notaNoFiable(null)).toBe(SUPERFICIAL);
  });

  it("coincide con calcularResultado: cada lectura no fiable recibe la nota de su caso", () => {
    const rapida = calcularResultado({
      modo: "libre",
      palabras: 372,
      tiempoMs: 10_000,
      aciertos: 5,
      preguntas: 5,
    });
    expect(rapida.fiable).toBe(false);
    expect(notaNoFiable(rapida.ppm)).toBe(DEMASIADO_RAPIDO);
    const superficial = calcularResultado({
      modo: "libre",
      palabras: 372,
      tiempoMs: 20_000,
      aciertos: 2,
      preguntas: 5,
    });
    expect(superficial.fiable).toBe(false);
    expect(notaNoFiable(superficial.ppm)).toBe(SUPERFICIAL);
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

  it("con la velocidad configurada más alta y 5 de 5 sigue siendo fiable (el tope no aplica)", () => {
    const r = calcularResultado({
      modo: "automatico",
      palabras: 197,
      tiempoMs: 1_000,
      aciertos: 5,
      preguntas: 5,
      ppmConfigurada: 500,
    });
    expect(r.ppm).toBeNull();
    expect(r.fiable).toBe(true);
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
