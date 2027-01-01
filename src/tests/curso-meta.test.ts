// @QA Bolt 024, historia 1: las funciones puras de la meta diaria (src/curso/meta.ts).
// Contratos (docs/bolts/024-meta-diaria-y-juegos.md, sección 4):
//   XP_META = 10
//   minutosDelDia(actividades: { creado_en: string; duracion_ms: number }[], hoy: string): number
//     suma SOLO las actividades del día LOCAL `hoy` (AAAA-MM-DD, como diaLocal) y redondea hacia
//     abajo la SUMA (no cada actividad) a minutos enteros.
//   metaCumplidaAhora(antes, despues, meta, yaCumplidaHoy): boolean
//     verdadero solo cuando los minutos cruzan la meta (antes < meta <= despues) y no se había
//     cumplido hoy (aunque después se cambie la meta).
// La zona horaria se fija en Bolivia (UTC−4): entre las 20:00 y las 23:59 el día UTC ya es otro.
process.env.TZ = "America/La_Paz";

import { beforeAll, describe, expect, it } from "vitest";
import { metaCumplidaAhora, minutosDelDia, XP_META } from "../curso/meta";

const HOY = "2027-01-04";
const MIN = 60_000;
const act = (creado_en: string, duracion_ms: number) => ({ creado_en, duracion_ms });

beforeAll(() => {
  // Si el entorno no respetara TZ, las pruebas de medianoche no probarían nada.
  expect(new Date("2027-01-04T12:00:00.000Z").getTimezoneOffset()).toBe(240);
});

describe("XP_META", () => {
  it("cumplir la meta del día da 10 XP", () => {
    expect(XP_META).toBe(10);
  });
});

describe("minutosDelDia", () => {
  it("una lista vacía da 0", () => {
    expect(minutosDelDia([], HOY)).toBe(0);
  });

  it("suma lecturas y juegos del día (tiempo activo en ms)", () => {
    const lista = [
      act("2027-01-04T12:00:00.000Z", 75_000), // Luciérnaga
      act("2027-01-04T13:00:00.000Z", 120_000), // Dedo y lápiz
      act("2027-01-04T14:00:00.000Z", 45_000), // Encuentra tu renglón
    ];
    expect(minutosDelDia(lista, HOY)).toBe(4);
  });

  it("redondea hacia abajo: 59 999 ms es 0; 60 000 es 1; 299 999 es 4", () => {
    expect(minutosDelDia([act("2027-01-04T12:00:00.000Z", 59_999)], HOY)).toBe(0);
    expect(minutosDelDia([act("2027-01-04T12:00:00.000Z", 60_000)], HOY)).toBe(1);
    expect(minutosDelDia([act("2027-01-04T12:00:00.000Z", 5 * MIN - 1)], HOY)).toBe(4);
  });

  it("redondea la SUMA, no cada actividad: dos de 90 s son 3 minutos (no 2)", () => {
    const lista = [
      act("2027-01-04T12:00:00.000Z", 90_000),
      act("2027-01-04T13:00:00.000Z", 90_000),
    ];
    expect(minutosDelDia(lista, HOY)).toBe(3);
  });

  it("una duración 0 (hábitos, «Mi meta») no suma nada", () => {
    expect(minutosDelDia([act("2027-01-04T12:00:00.000Z", 0)], HOY)).toBe(0);
    const lista = [act("2027-01-04T12:00:00.000Z", 0), act("2027-01-04T13:00:00.000Z", 2 * MIN)];
    expect(minutosDelDia(lista, HOY)).toBe(2);
  });

  it("no cuenta las actividades de otros días", () => {
    const lista = [
      act("2027-01-03T12:00:00.000Z", 10 * MIN), // ayer
      act("2027-01-04T12:00:00.000Z", 2 * MIN),
      act("2027-01-05T12:00:00.000Z", 10 * MIN), // mañana (reloj que retrocedió)
    ];
    expect(minutosDelDia(lista, HOY)).toBe(2);
  });

  it("medianoche local: 23:59:59 de ayer no cuenta; 00:00 de hoy sí", () => {
    // En La Paz, 2027-01-04T04:00:00Z son las 00:00 del 4 de enero.
    const justoAntes = act("2027-01-04T03:59:59.999Z", 3 * MIN);
    const justoDespues = act("2027-01-04T04:00:00.000Z", 2 * MIN);
    expect(minutosDelDia([justoAntes], HOY)).toBe(0);
    expect(minutosDelDia([justoDespues], HOY)).toBe(2);
    expect(minutosDelDia([justoAntes, justoDespues], HOY)).toBe(2);
    expect(minutosDelDia([justoAntes], "2027-01-03")).toBe(3);
  });

  it("usa el día LOCAL, no el UTC: las 21:00 de hoy (ya mañana en UTC) cuentan para hoy", () => {
    const noche = act("2027-01-05T01:00:00.000Z", 4 * MIN); // 21:00 del 4 en La Paz
    expect(minutosDelDia([noche], HOY)).toBe(4);
    expect(minutosDelDia([noche], "2027-01-05")).toBe(0);
  });

  it("no modifica la lista recibida", () => {
    const lista = [act("2027-01-04T12:00:00.000Z", 2 * MIN)];
    const copia = JSON.parse(JSON.stringify(lista));
    minutosDelDia(lista, HOY);
    expect(lista).toEqual(copia);
  });
});

describe("metaCumplidaAhora", () => {
  it("cruza la meta por primera vez en el día: verdadero", () => {
    expect(metaCumplidaAhora(3, 5, 5, false)).toBe(true);
    expect(metaCumplidaAhora(4, 7, 5, false)).toBe(true);
    expect(metaCumplidaAhora(0, 20, 20, false)).toBe(true);
  });

  it("llegar justo a la meta cuenta (5 de 5)", () => {
    expect(metaCumplidaAhora(4, 5, 5, false)).toBe(true);
  });

  it("todavía no llega: falso", () => {
    expect(metaCumplidaAhora(0, 4, 5, false)).toBe(false);
    expect(metaCumplidaAhora(8, 9, 10, false)).toBe(false);
  });

  it("una actividad de duración 0 no cruza nada: falso", () => {
    expect(metaCumplidaAhora(4, 4, 5, false)).toBe(false);
    expect(metaCumplidaAhora(0, 0, 5, false)).toBe(false);
  });

  it("ya cumplida hoy: falso, aunque vuelva a cruzarla", () => {
    expect(metaCumplidaAhora(3, 5, 5, true)).toBe(false);
    expect(metaCumplidaAhora(5, 9, 5, true)).toBe(false);
  });

  it("meta cambiada después de cumplirla (de 5 a 10): al llegar a 10 no se vuelve a dar", () => {
    expect(metaCumplidaAhora(8, 10, 10, true)).toBe(false);
  });

  it("con una meta más alta, pasar los 5 minutos no la cumple", () => {
    expect(metaCumplidaAhora(3, 6, 10, false)).toBe(false);
    expect(metaCumplidaAhora(9, 10, 10, false)).toBe(true);
  });
});
