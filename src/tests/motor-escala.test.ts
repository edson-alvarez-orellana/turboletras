// @QA Bolt 014: escala de la letra (motor-lector.md, sección 2.4, paso 4). Función pura: el tamaño
// se calcula para que el renglón más ancho llene el ancho disponible, entre 15 y 30 px.
import { describe, expect, it } from "vitest";
import { tamanoDeLetra } from "../motor/escala";

describe("tamanoDeLetra", () => {
  it("es proporcional: el renglón más ancho llena el ancho disponible", () => {
    // Medido a 20 px, el renglón ocupa 200 px: para 250 px hacen falta 25 px.
    expect(tamanoDeLetra({ anchoMedido: 200, tamanoMedido: 20, anchoDisponible: 250 })).toBeCloseTo(
      25,
      1,
    );
    expect(tamanoDeLetra({ anchoMedido: 200, tamanoMedido: 20, anchoDisponible: 180 })).toBeCloseTo(
      18,
      1,
    );
    // Medir con otro tamaño da el mismo resultado (la medida escala con la letra).
    expect(tamanoDeLetra({ anchoMedido: 100, tamanoMedido: 10, anchoDisponible: 250 })).toBeCloseTo(
      25,
      1,
    );
  });

  it("nunca hace que el renglón más ancho se salga del ancho disponible", () => {
    for (const disponible of [288, 300, 333, 358, 401, 448]) {
      const anchoMedido = 517.3; // a 32 px
      const t = tamanoDeLetra({ anchoMedido, tamanoMedido: 32, anchoDisponible: disponible });
      if (t > 15) expect((anchoMedido * t) / 32).toBeLessThanOrEqual(disponible + 0.01);
      // Y no se queda corto de más (llena al menos el 95 % del ancho, salvo en los topes).
      if (t > 15 && t < 30)
        expect((anchoMedido * t) / 32).toBeGreaterThanOrEqual(disponible * 0.95);
    }
  });

  it("no baja de 15 px ni sube de 30 px por defecto", () => {
    expect(tamanoDeLetra({ anchoMedido: 1000, tamanoMedido: 20, anchoDisponible: 200 })).toBe(15);
    expect(tamanoDeLetra({ anchoMedido: 100, tamanoMedido: 20, anchoDisponible: 2000 })).toBe(30);
  });

  it("acepta otros mínimo y máximo", () => {
    expect(
      tamanoDeLetra({ anchoMedido: 1000, tamanoMedido: 20, anchoDisponible: 200, minimo: 12 }),
    ).toBe(12);
    expect(
      tamanoDeLetra({ anchoMedido: 100, tamanoMedido: 20, anchoDisponible: 2000, maximo: 40 }),
    ).toBe(40);
  });

  it("crece con el ancho disponible (nunca baja al agrandar la pantalla)", () => {
    let antes = 0;
    for (let ancho = 200; ancho <= 900; ancho += 25) {
      const t = tamanoDeLetra({ anchoMedido: 400, tamanoMedido: 24, anchoDisponible: ancho });
      expect(t).toBeGreaterThanOrEqual(antes);
      expect(t).toBeGreaterThanOrEqual(15);
      expect(t).toBeLessThanOrEqual(30);
      antes = t;
    }
  });

  it("con medidas imposibles (cero o sin ancho) devuelve un tamaño válido, no NaN ni infinito", () => {
    for (const o of [
      { anchoMedido: 0, tamanoMedido: 20, anchoDisponible: 300 },
      { anchoMedido: 200, tamanoMedido: 20, anchoDisponible: 0 },
      { anchoMedido: 200, tamanoMedido: 0, anchoDisponible: 300 },
    ]) {
      const t = tamanoDeLetra(o);
      expect(Number.isFinite(t), JSON.stringify(o)).toBe(true);
      expect(t).toBeGreaterThanOrEqual(15);
      expect(t).toBeLessThanOrEqual(30);
    }
  });
});
