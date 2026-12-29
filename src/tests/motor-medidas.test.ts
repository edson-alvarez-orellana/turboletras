// @QA Bolt 015, historia 2: PPM, PPM efectiva y formato del tiempo (motor-lector.md, sección 1).
// Funciones puras. En este Bolt la PPM se calcula y se prueba, pero no se muestra (decisión 1).
// Escritas antes de implementar (D-31).
//
// Redondeo fijado para formatoTiempo: se toman los segundos enteros redondeando hacia abajo
// (Math.floor(ms / 1000)) y se escribe "m:ss": minutos sin ceros a la izquierda y sin tope (no hay
// horas: una hora es "60:00"), segundos siempre con dos cifras. 65 999 ms es "1:05", no "1:06".
import { describe, expect, it } from "vitest";
import { formatoTiempo, ppm, ppmEfectiva } from "../motor/medidas";

describe("ppm", () => {
  it("es palabras ÷ minutos (valores de referencia)", () => {
    expect(ppm(150, 60_000)).toBeCloseTo(150, 6);
    expect(ppm(100, 30_000)).toBeCloseTo(200, 6);
    expect(ppm(200, 120_000)).toBeCloseTo(100, 6);
    expect(ppm(65, 65_000)).toBeCloseTo(60, 6);
    expect(ppm(100, 45_000)).toBeCloseTo(133.333_333, 4);
    // El cuento de prueba, unas 120 palabras, en 1:05.
    expect(ppm(120, 65_000)).toBeCloseTo((120 / 65) * 60, 6);
  });

  it("con tiempo cero no hay PPM (no se divide por cero)", () => {
    expect(ppm(150, 0)).toBeNull();
    expect(ppm(0, 0)).toBeNull();
  });

  it("cero palabras en un tiempo positivo es 0 PPM", () => {
    expect(ppm(0, 60_000)).toBe(0);
  });

  it("nunca devuelve infinito ni NaN", () => {
    for (const [p, t] of [
      [150, 0],
      [150, 1],
      [1, 60_000],
      [10_000, 1_000],
    ] as const) {
      const r = ppm(p, t);
      if (r !== null) expect(Number.isFinite(r)).toBe(true);
    }
  });
});

describe("ppmEfectiva", () => {
  it("es PPM × comprensión", () => {
    expect(ppmEfectiva(200, 0.8)).toBeCloseTo(160, 6);
    expect(ppmEfectiva(150, 0.6)).toBeCloseTo(90, 6);
    expect(ppmEfectiva(182, 0.5)).toBeCloseTo(91, 6);
  });

  it("con comprensión 0 es 0 y con comprensión 1 es la PPM", () => {
    expect(ppmEfectiva(200, 0)).toBe(0);
    expect(ppmEfectiva(200, 1)).toBeCloseTo(200, 6);
    expect(ppmEfectiva(133.5, 1)).toBeCloseTo(133.5, 6);
  });

  it("combinada con ppm: 120 palabras en 1 min con 4 de 5 respuestas son 96", () => {
    const v = ppm(120, 60_000);
    expect(v).not.toBeNull();
    expect(ppmEfectiva(v as number, 4 / 5)).toBeCloseTo(96, 6);
  });
});

describe("formatoTiempo", () => {
  it("muestra minutos y segundos: 65 s son «1:05»", () => {
    expect(formatoTiempo(65_000)).toBe("1:05");
  });

  it("valores de referencia", () => {
    expect(formatoTiempo(0)).toBe("0:00");
    expect(formatoTiempo(1_000)).toBe("0:01");
    expect(formatoTiempo(9_000)).toBe("0:09");
    expect(formatoTiempo(10_000)).toBe("0:10");
    expect(formatoTiempo(59_000)).toBe("0:59");
    expect(formatoTiempo(60_000)).toBe("1:00");
    expect(formatoTiempo(125_000)).toBe("2:05");
    expect(formatoTiempo(600_000)).toBe("10:00");
    expect(formatoTiempo(754_000)).toBe("12:34");
  });

  it("redondea los segundos hacia abajo", () => {
    expect(formatoTiempo(999)).toBe("0:00");
    expect(formatoTiempo(1_999)).toBe("0:01");
    expect(formatoTiempo(59_999)).toBe("0:59");
    expect(formatoTiempo(65_999)).toBe("1:05");
    expect(formatoTiempo(65_400.7)).toBe("1:05");
  });

  it("sin horas: los minutos siguen contando", () => {
    expect(formatoTiempo(3_600_000)).toBe("60:00");
    expect(formatoTiempo(3_661_000)).toBe("61:01");
  });
});
