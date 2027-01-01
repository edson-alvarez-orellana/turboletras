// @QA Bolt 023, historia 1: la XP de cada actividad. Función pura de src/curso/xp.ts. Escritas antes
// de implementar (D-31). Contrato (docs/bolts/023-xp-y-racha.md, sección 4, y plan-tecnico.md, 6.4):
//   type Actividad =
//     | { tipo: "lectura"; aprobada: boolean; comprensionPct: number }
//     | { tipo: "sin_texto"; primeraVez: boolean };
//   XP_LECCION = 10, XP_COMPRENSION_80 = 5, XP_COMPRENSION_100 = 5
//   xpDeActividad(a) -> number
// Reglas fijadas:
// - Lectura con mini test aprobada: 10, +5 con comprensión >= 80 %, +5 más con 100 %
//   (3/5 -> 10, 4/5 -> 15, 5/5 -> 20). Cada vez que se aprueba (también como práctica: decisión 1).
// - Lectura que no llegó a la nota mínima (o no fiable, que llega como aprobada: false): 0. Nunca
//   un número negativo.
// - Lección sin mini test (test de lectura, hábitos, «Mi meta», «Encuentra tu renglón», «Dedo y
//   lápiz»): 10 la primera vez; 0 al repetirla ya completada (decisión 1).
import { describe, expect, it } from "vitest";
import {
  type Actividad,
  XP_COMPRENSION_80,
  XP_COMPRENSION_100,
  XP_LECCION,
  xpDeActividad,
} from "../curso/xp";

const lectura = (aprobada: boolean, comprensionPct: number): Actividad => ({
  tipo: "lectura",
  aprobada,
  comprensionPct,
});

describe("constantes de XP (plan-tecnico.md, 6.4)", () => {
  it("terminar una lección da 10; 80 % o más, +5; 100 %, +5 extra", () => {
    expect(XP_LECCION).toBe(10);
    expect(XP_COMPRENSION_80).toBe(5);
    expect(XP_COMPRENSION_100).toBe(5);
  });
});

describe("xpDeActividad: lectura con mini test aprobada", () => {
  it("3 de 5 (60 %): 10 XP", () => {
    expect(xpDeActividad(lectura(true, 60))).toBe(10);
  });

  it("4 de 5 (80 %): 15 XP", () => {
    expect(xpDeActividad(lectura(true, 80))).toBe(15);
  });

  it("5 de 5 (100 %): 20 XP", () => {
    expect(xpDeActividad(lectura(true, 100))).toBe(20);
  });

  it("se arma con las constantes: 10, 10 + 5 y 10 + 5 + 5", () => {
    expect(xpDeActividad(lectura(true, 60))).toBe(XP_LECCION);
    expect(xpDeActividad(lectura(true, 80))).toBe(XP_LECCION + XP_COMPRENSION_80);
    expect(xpDeActividad(lectura(true, 100))).toBe(
      XP_LECCION + XP_COMPRENSION_80 + XP_COMPRENSION_100,
    );
  });

  it("en los bordes: 79,99 % no suma el +5; 80 % sí; 99,99 % no suma el extra", () => {
    expect(xpDeActividad(lectura(true, 79.99))).toBe(10);
    expect(xpDeActividad(lectura(true, 80))).toBe(15);
    expect(xpDeActividad(lectura(true, 90))).toBe(15);
    expect(xpDeActividad(lectura(true, 99.99))).toBe(15);
    expect(xpDeActividad(lectura(true, 100))).toBe(20);
  });

  it("siempre es un entero", () => {
    for (const pct of [60, 66.67, 80, 86.5, 100])
      expect(Number.isInteger(xpDeActividad(lectura(true, pct))), `${pct} %`).toBe(true);
  });
});

describe("xpDeActividad: lectura que no llegó a la nota mínima", () => {
  it("0, 1 y 2 de 5: 0 XP", () => {
    for (const pct of [0, 20, 40]) expect(xpDeActividad(lectura(false, pct)), `${pct} %`).toBe(0);
  });

  it("no aprobada con mucha comprensión (lectura no fiable, 100 %): 0 XP, sin bonos", () => {
    expect(xpDeActividad(lectura(false, 100))).toBe(0);
    expect(xpDeActividad(lectura(false, 80))).toBe(0);
    expect(xpDeActividad(lectura(false, 60))).toBe(0);
  });

  it("nunca da un número negativo, ni con valores raros de comprensión", () => {
    for (const aprobada of [true, false])
      for (const pct of [-50, -1, 0, 20, 59.99, 60, 80, 100, 150])
        expect(
          xpDeActividad(lectura(aprobada, pct)),
          `aprobada ${aprobada}, ${pct} %`,
        ).toBeGreaterThanOrEqual(0);
  });
});

describe("xpDeActividad: lección sin mini test", () => {
  it("la primera vez: 10 XP", () => {
    expect(xpDeActividad({ tipo: "sin_texto", primeraVez: true })).toBe(10);
    expect(xpDeActividad({ tipo: "sin_texto", primeraVez: true })).toBe(XP_LECCION);
  });

  it("repetida (ya completada): 0 XP", () => {
    expect(xpDeActividad({ tipo: "sin_texto", primeraVez: false })).toBe(0);
  });
});

describe("xpDeActividad es pura", () => {
  it("la misma actividad da siempre lo mismo y no cambia la entrada", () => {
    const a = lectura(true, 80);
    const copia = { ...a };
    expect(xpDeActividad(a)).toBe(xpDeActividad(a));
    expect(a).toEqual(copia);
  });
});
