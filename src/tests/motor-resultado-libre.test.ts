// @QA Bolt 018, historia 2: `calcularResultado` en modo «libre» (lectura sin guía del test de
// lectura). Se mide como manual: ppm y ppmEfectiva calculadas, ppmConfigurada null, la misma regla
// de lectura superficial. Escritas antes de implementar (D-31).
import { describe, expect, it } from "vitest";
import { calcularResultado, type ModoLectura } from "../motor/resultado";

const LIBRE: ModoLectura = "libre";

describe("calcularResultado en modo libre", () => {
  it("372 palabras en 2 min con 4 de 5: 186 PPM, 80 % y 148,8 PPM efectiva, sin redondear", () => {
    const r = calcularResultado({
      modo: LIBRE,
      palabras: 372,
      tiempoMs: 120_000,
      aciertos: 4,
      preguntas: 5,
    });
    expect(r).toEqual({
      modo: "libre",
      palabras: 372,
      tiempoMs: 120_000,
      aciertos: 4,
      preguntas: 5,
      comprensionPct: 80,
      ppm: 186,
      ppmEfectiva: 186 * 0.8,
      ppmConfigurada: null,
      fiable: true,
    });
  });

  it("da los mismos números que manual con las mismas entradas", () => {
    for (const [tiempoMs, aciertos] of [
      [65_000, 4],
      [37_000, 0],
      [200_000, 5],
      [1, 3],
    ] as const) {
      const libre = calcularResultado({
        modo: "libre",
        palabras: 372,
        tiempoMs,
        aciertos,
        preguntas: 5,
      });
      const manual = calcularResultado({
        modo: "manual",
        palabras: 372,
        tiempoMs,
        aciertos,
        preguntas: 5,
      });
      expect({ ...libre, modo: "manual" }).toEqual(manual);
    }
  });

  it("ignora una ppmConfigurada (no hay velocidad elegida en el test)", () => {
    const r = calcularResultado({
      modo: "libre",
      palabras: 372,
      tiempoMs: 120_000,
      aciertos: 5,
      preguntas: 5,
      ppmConfigurada: 300,
    });
    expect(r.ppmConfigurada).toBeNull();
    expect(r.ppm).toBe(186);
  });

  it("tiempo cero (tocar «Terminé» al instante con el reloj detenido): ppm null y fiable", () => {
    const r = calcularResultado({
      modo: "libre",
      palabras: 372,
      tiempoMs: 0,
      aciertos: 2,
      preguntas: 5,
    });
    expect(r.ppm).toBeNull();
    expect(r.ppmEfectiva).toBeNull();
    expect(r.comprensionPct).toBe(40);
    expect(r.fiable).toBe(true);
  });

  it("tiempo casi cero (1 s): PPM enorme, no se rompe, y con poca comprensión no es fiable", () => {
    const r = calcularResultado({
      modo: "libre",
      palabras: 372,
      tiempoMs: 1_000,
      aciertos: 1,
      preguntas: 5,
    });
    expect(r.ppm).toBe(22_320);
    expect(Number.isFinite(r.ppmEfectiva)).toBe(true);
    expect(r.fiable).toBe(false);
  });

  it("lectura superficial: más de 600 PPM con menos del 60 % no es fiable; en los bordes sí lo es", () => {
    // 372 palabras en 30 s = 744 PPM.
    const rapido = (aciertos: number) =>
      calcularResultado({ modo: "libre", palabras: 372, tiempoMs: 30_000, aciertos, preguntas: 5 });
    expect(rapido(2).fiable).toBe(false); // 40 %
    expect(rapido(3).fiable).toBe(true); // 60 % no es «menos del 60 %»
    // 300 palabras en 30 s = 600 PPM exactas: no es «más de 600».
    const justo = calcularResultado({
      modo: "libre",
      palabras: 300,
      tiempoMs: 30_000,
      aciertos: 0,
      preguntas: 5,
    });
    expect(justo.ppm).toBe(600);
    expect(justo.fiable).toBe(true);
  });

  it("0 de 5: PPM efectiva 0 (la velocidad sola nunca cuenta)", () => {
    const r = calcularResultado({
      modo: "libre",
      palabras: 372,
      tiempoMs: 120_000,
      aciertos: 0,
      preguntas: 5,
    });
    expect(r.ppm).toBe(186);
    expect(r.ppmEfectiva).toBe(0);
  });
});
