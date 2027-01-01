// @QA Bolt 023, historia 2: la racha con su día de gracia. Funciones puras de src/curso/racha.ts.
// Escritas antes de implementar (D-31). Contrato (docs/bolts/023-xp-y-racha.md, sección 4):
//   type EstadoRacha = { racha_actual; racha_maxima; ultima_actividad: "AAAA-MM-DD" | null;
//                        gracia_usada_semana: "2027-W01" | null }
//   semanaIso(dia) -> "AAAA-Www" (semana ISO 8601: empieza el lunes; la semana 1 es la del jueves)
//   actualizarRacha(e, hoy) -> EstadoRacha & { subio; usoGracia }
//   rachaVisible(e, hoy) -> number
// Interpretaciones fijadas (para @Builder):
// - Los días son cadenas AAAA-MM-DD del día LOCAL (diaLocal). Las funciones trabajan con las
//   cadenas, sin depender de la zona horaria del equipo: este archivo corre con la de Bolivia
//   (UTC−4), donde `new Date("2027-01-04")` cae todavía el 3 de enero.
// - `subio` es «hoy cuenta como un día nuevo de racha» (la primera actividad del día): true con
//   ayer, anteayer (con o sin gracia), 3 días o más y nunca; false el mismo día y si el reloj
//   retrocede. La pantalla lo usa para mostrar «🔥 Racha: N días».
// - Hoy: todo igual. Ayer: +1. Anteayer (faltó UN día) con la gracia libre de la semana ISO del DÍA
//   FALTADO: +1, gracia_usada_semana = esa semana, usoGracia true. Anteayer con esa gracia ya usada,
//   3 días o más, o nunca: vuelve a 1 (gracia_usada_semana no cambia). ultima_actividad pasa a hoy.
// - racha_maxima = el mayor valor alcanzado (nunca baja).
// - Reloj que retrocede (hoy < ultima_actividad): el estado queda igual (no baja la racha, no da
//   negativos, ultima_actividad no retrocede), subio y usoGracia false.
// - rachaVisible: la racha guardada si todavía se salva leyendo hoy (hoy, ayer, anteayer con la
//   gracia del día faltado libre, o reloj que retrocede); si no, 0.
process.env.TZ = "America/La_Paz";

import { beforeAll, describe, expect, it } from "vitest";
import { actualizarRacha, type EstadoRacha, rachaVisible, semanaIso } from "../curso/racha";

beforeAll(() => {
  // Si el entorno no respetara TZ, las pruebas de zona no probarían nada: que falle aquí, claro.
  expect(new Date("2027-01-04T01:00:00.000Z").getTimezoneOffset()).toBe(240);
});

function estado(cambios: Partial<EstadoRacha> = {}): EstadoRacha {
  return {
    racha_actual: 0,
    racha_maxima: 0,
    ultima_actividad: null,
    gracia_usada_semana: null,
    ...cambios,
  };
}

describe("semanaIso", () => {
  it("formato AAAA-Www con dos dígitos", () => {
    expect(semanaIso("2027-01-04")).toBe("2027-W01");
    expect(semanaIso("2027-03-01")).toMatch(/^\d{4}-W\d{2}$/);
    expect(semanaIso("2027-03-01")).toBe("2027-W09");
  });

  it("la semana empieza el lunes: domingo 10 y lunes 11 de enero de 2027 están en semanas distintas", () => {
    expect(semanaIso("2027-01-10")).toBe("2027-W01");
    expect(semanaIso("2027-01-11")).toBe("2027-W02");
  });

  it("del lunes al domingo es la misma semana", () => {
    for (const d of ["04", "05", "06", "07", "08", "09", "10"])
      expect(semanaIso(`2027-01-${d}`), `2027-01-${d}`).toBe("2027-W01");
  });

  it("semana 53: el 1 de enero de 2027 (viernes) es de la semana 53 de 2026", () => {
    expect(semanaIso("2026-12-28")).toBe("2026-W53");
    expect(semanaIso("2026-12-31")).toBe("2026-W53");
    expect(semanaIso("2027-01-01")).toBe("2026-W53");
    expect(semanaIso("2027-01-03")).toBe("2026-W53");
  });

  it("semana 53 de 2020 y de 2015, y la semana 1 siguiente", () => {
    expect(semanaIso("2020-12-31")).toBe("2020-W53");
    expect(semanaIso("2021-01-03")).toBe("2020-W53");
    expect(semanaIso("2021-01-04")).toBe("2021-W01");
    expect(semanaIso("2015-12-31")).toBe("2015-W53");
    expect(semanaIso("2016-01-03")).toBe("2015-W53");
    expect(semanaIso("2016-01-04")).toBe("2016-W01");
  });

  it("semana 52: años con 52 semanas", () => {
    expect(semanaIso("2022-12-31")).toBe("2022-W52");
    expect(semanaIso("2023-01-01")).toBe("2022-W52");
    expect(semanaIso("2027-12-31")).toBe("2027-W52");
    expect(semanaIso("2028-01-02")).toBe("2027-W52");
    expect(semanaIso("2028-01-03")).toBe("2028-W01");
    expect(semanaIso("2025-12-28")).toBe("2025-W52");
  });

  it("fines de diciembre que ya son la semana 1 del año siguiente", () => {
    expect(semanaIso("2024-12-30")).toBe("2025-W01");
    expect(semanaIso("2025-12-29")).toBe("2026-W01");
    expect(semanaIso("2026-01-01")).toBe("2026-W01");
  });

  it("año bisiesto: el 29 de febrero", () => {
    expect(semanaIso("2028-02-29")).toBe("2028-W09");
    expect(semanaIso("2027-02-28")).toBe("2027-W08");
  });
});

describe("actualizarRacha: hoy, ayer y nunca", () => {
  it("la última actividad fue hoy: nada cambia (subio false)", () => {
    const e = estado({
      racha_actual: 3,
      racha_maxima: 5,
      ultima_actividad: "2027-01-05",
      gracia_usada_semana: "2026-W53",
    });
    expect(actualizarRacha(e, "2027-01-05")).toEqual({ ...e, subio: false, usoGracia: false });
  });

  it("ayer: sube en 1 y ultima_actividad pasa a hoy", () => {
    const e = estado({ racha_actual: 3, racha_maxima: 3, ultima_actividad: "2027-01-04" });
    expect(actualizarRacha(e, "2027-01-05")).toEqual({
      racha_actual: 4,
      racha_maxima: 4,
      ultima_actividad: "2027-01-05",
      gracia_usada_semana: null,
      subio: true,
      usoGracia: false,
    });
  });

  it("ayer con una racha máxima mayor: la máxima no cambia", () => {
    const e = estado({ racha_actual: 3, racha_maxima: 10, ultima_actividad: "2027-01-04" });
    expect(actualizarRacha(e, "2027-01-05")).toMatchObject({ racha_actual: 4, racha_maxima: 10 });
  });

  it("ayer no gasta ni toca la gracia", () => {
    const e = estado({
      racha_actual: 2,
      racha_maxima: 2,
      ultima_actividad: "2027-01-04",
      gracia_usada_semana: "2026-W53",
    });
    expect(actualizarRacha(e, "2027-01-05")).toMatchObject({
      gracia_usada_semana: "2026-W53",
      usoGracia: false,
    });
  });

  it("nunca (perfil sin actividad, null): empieza en 1", () => {
    expect(actualizarRacha(estado(), "2027-01-05")).toEqual({
      racha_actual: 1,
      racha_maxima: 1,
      ultima_actividad: "2027-01-05",
      gracia_usada_semana: null,
      subio: true,
      usoGracia: false,
    });
  });

  it("nunca, con una racha máxima ya guardada (por ejemplo, de un respaldo): la máxima se conserva", () => {
    const r = actualizarRacha(estado({ racha_maxima: 7 }), "2027-01-05");
    expect(r).toMatchObject({ racha_actual: 1, racha_maxima: 7 });
  });

  it("una racha en 0 con actividad ayer (perfil de antes de este lote) pasa a 1", () => {
    const r = actualizarRacha(estado({ ultima_actividad: "2027-01-04" }), "2027-01-05");
    expect(r).toMatchObject({ racha_actual: 1, racha_maxima: 1, subio: true });
  });

  // Arreglo del revisor del Bolt 023: una racha en 0 (o negativa) nunca se "salva" ni sigue en 0.
  it("una racha en 0 con actividad hoy (perfil de antes de este lote) pasa a 1 y sube", () => {
    const r = actualizarRacha(estado({ ultima_actividad: "2027-01-05" }), "2027-01-05");
    expect(r).toMatchObject({ racha_actual: 1, racha_maxima: 1, subio: true, usoGracia: false });
  });

  it("una racha negativa (llegada de un respaldo) con actividad hoy pasa a 1", () => {
    const r = actualizarRacha(
      estado({ racha_actual: -3, ultima_actividad: "2027-01-05" }),
      "2027-01-05",
    );
    expect(r).toMatchObject({ racha_actual: 1, subio: true, usoGracia: false });
  });
});

describe("actualizarRacha: racha en 0 o negativa con anteayer y la gracia libre (arreglo del Bolt 023)", () => {
  // Domingo 3 (2026-W53), faltó el lunes 4 (2027-W01, gracia libre), hoy martes 5.
  for (const racha of [0, -2]) {
    it(`racha ${racha}: empieza en 1, sin gastar la gracia (no hay racha que salvar)`, () => {
      const e = estado({
        racha_actual: racha,
        racha_maxima: 4,
        ultima_actividad: "2027-01-03",
        gracia_usada_semana: "2026-W50",
      });
      expect(actualizarRacha(e, "2027-01-05")).toEqual({
        racha_actual: 1,
        racha_maxima: 4,
        ultima_actividad: "2027-01-05",
        gracia_usada_semana: "2026-W50",
        subio: true,
        usoGracia: false,
      });
    });
  }

  it("racha 0 sin gracia usada nunca (null): la gracia sigue en null", () => {
    const e = estado({ ultima_actividad: "2027-01-03" });
    expect(actualizarRacha(e, "2027-01-05")).toMatchObject({
      racha_actual: 1,
      gracia_usada_semana: null,
      subio: true,
      usoGracia: false,
    });
  });
});

describe("actualizarRacha: anteayer y el día de gracia", () => {
  it("faltó un día con la gracia libre: sube en 1, gasta la gracia de la semana del día faltado", () => {
    // Domingo 3 (2026-W53), faltó el lunes 4 (2027-W01), hoy martes 5.
    const e = estado({ racha_actual: 5, racha_maxima: 5, ultima_actividad: "2027-01-03" });
    expect(actualizarRacha(e, "2027-01-05")).toEqual({
      racha_actual: 6,
      racha_maxima: 6,
      ultima_actividad: "2027-01-05",
      gracia_usada_semana: "2027-W01",
      subio: true,
      usoGracia: true,
    });
  });

  it("la gracia usada en una semana anterior no cuenta: la de esta semana sigue libre", () => {
    const e = estado({
      racha_actual: 5,
      racha_maxima: 5,
      ultima_actividad: "2027-01-03",
      gracia_usada_semana: "2026-W53",
    });
    expect(actualizarRacha(e, "2027-01-05")).toMatchObject({
      racha_actual: 6,
      gracia_usada_semana: "2027-W01",
      usoGracia: true,
    });
  });

  it("faltó un día y la gracia de esa semana ya estaba usada: vuelve a 1", () => {
    const e = estado({
      racha_actual: 5,
      racha_maxima: 5,
      ultima_actividad: "2027-01-03",
      gracia_usada_semana: "2027-W01",
    });
    expect(actualizarRacha(e, "2027-01-05")).toEqual({
      racha_actual: 1,
      racha_maxima: 5,
      ultima_actividad: "2027-01-05",
      gracia_usada_semana: "2027-W01",
      subio: true,
      usoGracia: false,
    });
  });

  it("cuenta la semana del DÍA FALTADO, no la de hoy: faltó el domingo 10 (W01), hoy lunes 11 (W02)", () => {
    const base = { racha_actual: 4, racha_maxima: 4, ultima_actividad: "2027-01-09" };
    // La gracia de la semana del domingo ya se usó: aunque la semana de hoy esté libre, se pierde.
    expect(
      actualizarRacha(estado({ ...base, gracia_usada_semana: "2027-W01" }), "2027-01-11"),
    ).toMatchObject({ racha_actual: 1, usoGracia: false, gracia_usada_semana: "2027-W01" });
    // Libre: la que se gasta es la de la semana del domingo (W01), no la de hoy (W02).
    expect(actualizarRacha(estado(base), "2027-01-11")).toMatchObject({
      racha_actual: 5,
      usoGracia: true,
      gracia_usada_semana: "2027-W01",
    });
  });

  it("dos faltas aisladas en semanas distintas: las dos se salvan", () => {
    // Faltó el miércoles 6 (W01) y el miércoles 13 (W02).
    let e = estado({ racha_actual: 1, racha_maxima: 1, ultima_actividad: "2027-01-05" });
    e = actualizarRacha(e, "2027-01-07");
    expect(e).toMatchObject({ racha_actual: 2, gracia_usada_semana: "2027-W01" });
    for (const d of ["2027-01-08", "2027-01-09", "2027-01-10", "2027-01-11", "2027-01-12"])
      e = actualizarRacha(e, d);
    expect(e.racha_actual).toBe(7);
    const r = actualizarRacha(e, "2027-01-14");
    expect(r).toMatchObject({ racha_actual: 8, gracia_usada_semana: "2027-W02", usoGracia: true });
  });

  it("dos faltas aisladas en la misma semana: la segunda rompe la racha", () => {
    // Faltó el martes 5 y el jueves 7 (los dos de W01).
    let e = estado({ racha_actual: 3, racha_maxima: 3, ultima_actividad: "2027-01-04" });
    e = actualizarRacha(e, "2027-01-06");
    expect(e).toMatchObject({ racha_actual: 4, gracia_usada_semana: "2027-W01" });
    const r = actualizarRacha(e, "2027-01-08");
    expect(r).toMatchObject({ racha_actual: 1, racha_maxima: 4, usoGracia: false });
  });
});

describe("actualizarRacha: 3 días o más", () => {
  it("faltaron dos días seguidos: vuelve a 1 y no gasta la gracia", () => {
    const e = estado({ racha_actual: 9, racha_maxima: 9, ultima_actividad: "2027-01-02" });
    expect(actualizarRacha(e, "2027-01-05")).toEqual({
      racha_actual: 1,
      racha_maxima: 9,
      ultima_actividad: "2027-01-05",
      gracia_usada_semana: null,
      subio: true,
      usoGracia: false,
    });
  });

  it("un mes sin leer: vuelve a 1", () => {
    const e = estado({ racha_actual: 4, racha_maxima: 6, ultima_actividad: "2026-12-01" });
    expect(actualizarRacha(e, "2027-01-05")).toMatchObject({
      racha_actual: 1,
      racha_maxima: 6,
      usoGracia: false,
    });
  });

  it("un año exacto sin leer (mismo día y mes) no se confunde con «hoy»", () => {
    const e = estado({ racha_actual: 4, racha_maxima: 4, ultima_actividad: "2026-01-05" });
    expect(actualizarRacha(e, "2027-01-05")).toMatchObject({ racha_actual: 1, subio: true });
  });
});

describe("actualizarRacha: cambios de mes y de año", () => {
  const seguidos: [string, string][] = [
    ["2027-01-31", "2027-02-01"],
    ["2027-02-28", "2027-03-01"], // 2027 no es bisiesto
    ["2028-02-28", "2028-02-29"],
    ["2028-02-29", "2028-03-01"],
    ["2027-04-30", "2027-05-01"],
    ["2026-12-31", "2027-01-01"],
    ["2027-12-31", "2028-01-01"],
    ["2027-01-03", "2027-01-04"], // domingo W53 -> lunes W01
  ];
  for (const [ayer, hoy] of seguidos)
    it(`${ayer} -> ${hoy} son días seguidos: +1 sin gracia`, () => {
      const e = estado({ racha_actual: 2, racha_maxima: 2, ultima_actividad: ayer });
      expect(actualizarRacha(e, hoy)).toMatchObject({
        racha_actual: 3,
        ultima_actividad: hoy,
        subio: true,
        usoGracia: false,
        gracia_usada_semana: null,
      });
    });

  it("2028-02-28 -> 2028-03-01 (año bisiesto) faltó el 29: es anteayer, con gracia", () => {
    const e = estado({ racha_actual: 2, racha_maxima: 2, ultima_actividad: "2028-02-28" });
    expect(actualizarRacha(e, "2028-03-01")).toMatchObject({
      racha_actual: 3,
      usoGracia: true,
      gracia_usada_semana: "2028-W09",
    });
  });

  it("2027-02-28 -> 2027-03-02 faltó el 1 de marzo: anteayer, con gracia de la semana 9", () => {
    const e = estado({ racha_actual: 2, racha_maxima: 2, ultima_actividad: "2027-02-28" });
    expect(actualizarRacha(e, "2027-03-02")).toMatchObject({
      racha_actual: 3,
      usoGracia: true,
      gracia_usada_semana: "2027-W09",
    });
  });

  it("fin de año: faltó el 1 de enero de 2027, que es de la semana 2026-W53", () => {
    const e = estado({ racha_actual: 4, racha_maxima: 4, ultima_actividad: "2026-12-31" });
    expect(actualizarRacha(e, "2027-01-02")).toMatchObject({
      racha_actual: 5,
      usoGracia: true,
      gracia_usada_semana: "2026-W53",
    });
  });

  it("fin de año con la gracia de 2026-W53 ya usada: vuelve a 1", () => {
    const e = estado({
      racha_actual: 4,
      racha_maxima: 4,
      ultima_actividad: "2026-12-31",
      gracia_usada_semana: "2026-W53",
    });
    expect(actualizarRacha(e, "2027-01-02")).toMatchObject({ racha_actual: 1, usoGracia: false });
  });

  it("semana 52: faltó el 31 de diciembre de 2027 (2027-W52)", () => {
    const e = estado({ racha_actual: 4, racha_maxima: 4, ultima_actividad: "2027-12-30" });
    expect(actualizarRacha(e, "2028-01-01")).toMatchObject({
      racha_actual: 5,
      gracia_usada_semana: "2027-W52",
    });
  });

  it("fin de diciembre que ya es la semana 1: faltó el 30 de diciembre de 2024 (2025-W01)", () => {
    const e = estado({ racha_actual: 1, racha_maxima: 1, ultima_actividad: "2024-12-29" });
    expect(actualizarRacha(e, "2024-12-31")).toMatchObject({
      racha_actual: 2,
      gracia_usada_semana: "2025-W01",
    });
  });
});

describe("actualizarRacha: racha máxima", () => {
  it("es siempre el mayor valor alcanzado, a lo largo de rachas que suben, se salvan y se cortan", () => {
    // Días en que hubo actividad (con una falta salvada, una que rompe y un corte largo).
    const dias = [
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
      "2027-01-05", // faltó el 4 (W01): gracia
      "2027-01-06",
      "2027-01-08", // faltó el 7 (W01, gracia ya usada): vuelve a 1
      "2027-01-09",
      "2027-01-20", // corte largo
      "2027-01-21",
      "2027-01-22",
      "2027-01-23",
      "2027-01-24",
      "2027-01-25",
      "2027-01-26",
    ];
    let e = estado();
    let mayor = 0;
    const rachas: number[] = [];
    for (const d of dias) {
      const r = actualizarRacha(e, d);
      mayor = Math.max(mayor, r.racha_actual);
      expect(r.racha_maxima, d).toBe(mayor);
      expect(r.racha_maxima, d).toBeGreaterThanOrEqual(r.racha_actual);
      rachas.push(r.racha_actual);
      e = r;
    }
    expect(rachas).toEqual([1, 2, 3, 4, 5, 1, 2, 1, 2, 3, 4, 5, 6, 7]);
    expect(e.racha_maxima).toBe(7);
  });

  it("después de cortarse, la máxima queda en la racha anterior hasta que se supera", () => {
    let e = estado({ racha_actual: 5, racha_maxima: 5, ultima_actividad: "2027-01-01" });
    e = actualizarRacha(e, "2027-01-10");
    expect(e).toMatchObject({ racha_actual: 1, racha_maxima: 5 });
    for (const d of ["2027-01-11", "2027-01-12", "2027-01-13", "2027-01-14"])
      e = actualizarRacha(e, d);
    expect(e).toMatchObject({ racha_actual: 5, racha_maxima: 5 });
    e = actualizarRacha(e, "2027-01-15");
    expect(e).toMatchObject({ racha_actual: 6, racha_maxima: 6 });
  });
});

describe("actualizarRacha: reloj que retrocede y dos pestañas", () => {
  it("hoy es anterior a la última actividad: la racha queda igual, sin negativos y sin retroceder la fecha", () => {
    const e = estado({
      racha_actual: 4,
      racha_maxima: 6,
      ultima_actividad: "2027-01-05",
      gracia_usada_semana: "2027-W01",
    });
    const r = actualizarRacha(e, "2027-01-03");
    expect(r).toEqual({ ...e, subio: false, usoGracia: false });
  });

  it("retrocede mucho (un año): tampoco baja", () => {
    const e = estado({ racha_actual: 2, racha_maxima: 2, ultima_actividad: "2027-01-05" });
    expect(actualizarRacha(e, "2026-01-05")).toEqual({ ...e, subio: false, usoGracia: false });
  });

  it("retrocede con la racha en 0: sigue en 0 (nunca negativa)", () => {
    const e = estado({ ultima_actividad: "2027-01-05" });
    const r = actualizarRacha(e, "2027-01-01");
    expect(r.racha_actual).toBe(0);
    expect(r.racha_maxima).toBe(0);
  });

  it("y cuando el reloj vuelve a la fecha correcta, sigue como si nada", () => {
    const e = estado({ racha_actual: 4, racha_maxima: 4, ultima_actividad: "2027-01-05" });
    const atras = actualizarRacha(e, "2027-01-03");
    expect(actualizarRacha(atras, "2027-01-06")).toMatchObject({ racha_actual: 5 });
  });

  it("dos actividades el mismo día (dos pestañas, doble toque): la racha cuenta una sola vez", () => {
    const e = estado({ racha_actual: 2, racha_maxima: 2, ultima_actividad: "2027-01-04" });
    const una = actualizarRacha(e, "2027-01-05");
    const dos = actualizarRacha(una, "2027-01-05");
    expect(una.racha_actual).toBe(3);
    expect(dos).toMatchObject({ racha_actual: 3, subio: false, usoGracia: false });
  });

  it("la gracia se gasta una sola vez aunque se guarde dos veces ese día", () => {
    const e = estado({ racha_actual: 2, racha_maxima: 2, ultima_actividad: "2027-01-03" });
    const una = actualizarRacha(e, "2027-01-05");
    const dos = actualizarRacha(una, "2027-01-05");
    expect(una).toMatchObject({ racha_actual: 3, usoGracia: true });
    expect(dos).toMatchObject({ racha_actual: 3, usoGracia: false });
  });
});

describe("actualizarRacha es pura", () => {
  it("no cambia el estado que recibe", () => {
    const e = estado({ racha_actual: 5, racha_maxima: 5, ultima_actividad: "2027-01-03" });
    const copia = { ...e };
    actualizarRacha(e, "2027-01-05");
    expect(e).toEqual(copia);
  });

  it("no depende de la hora del equipo: con la zona de Bolivia, los días son los de las cadenas", () => {
    // Un error típico: new Date("2027-01-04") es el 3 de enero a las 20:00 en La Paz.
    const e = estado({ racha_actual: 1, racha_maxima: 1, ultima_actividad: "2027-01-03" });
    expect(actualizarRacha(e, "2027-01-04")).toMatchObject({ racha_actual: 2, usoGracia: false });
  });
});

describe("rachaVisible", () => {
  it("sin actividad (null): 0", () => {
    expect(rachaVisible(estado(), "2027-01-05")).toBe(0);
  });

  it("última actividad hoy: la racha guardada", () => {
    expect(
      rachaVisible(estado({ racha_actual: 7, ultima_actividad: "2027-01-05" }), "2027-01-05"),
    ).toBe(7);
  });

  it("ayer: todavía se salva leyendo hoy, la racha guardada", () => {
    expect(
      rachaVisible(estado({ racha_actual: 7, ultima_actividad: "2027-01-04" }), "2027-01-05"),
    ).toBe(7);
  });

  it("anteayer con la gracia del día faltado libre: la racha guardada", () => {
    expect(
      rachaVisible(estado({ racha_actual: 7, ultima_actividad: "2027-01-03" }), "2027-01-05"),
    ).toBe(7);
    expect(
      rachaVisible(
        estado({
          racha_actual: 7,
          ultima_actividad: "2027-01-03",
          gracia_usada_semana: "2026-W53",
        }),
        "2027-01-05",
      ),
    ).toBe(7);
  });

  it("anteayer con la gracia de esa semana ya usada: 0 (ya no se salva hoy)", () => {
    expect(
      rachaVisible(
        estado({
          racha_actual: 7,
          ultima_actividad: "2027-01-03",
          gracia_usada_semana: "2027-W01",
        }),
        "2027-01-05",
      ),
    ).toBe(0);
  });

  it("la semana que cuenta es la del día faltado: faltó el domingo 10 con su gracia usada, hoy lunes 11", () => {
    expect(
      rachaVisible(
        estado({
          racha_actual: 4,
          ultima_actividad: "2027-01-09",
          gracia_usada_semana: "2027-W01",
        }),
        "2027-01-11",
      ),
    ).toBe(0);
  });

  it("3 días o más: 0", () => {
    expect(
      rachaVisible(estado({ racha_actual: 7, ultima_actividad: "2027-01-02" }), "2027-01-05"),
    ).toBe(0);
    expect(
      rachaVisible(estado({ racha_actual: 7, ultima_actividad: "2026-11-02" }), "2027-01-05"),
    ).toBe(0);
  });

  it("cambio de año: ayer (31 dic) se ve; anteayer se salva con la gracia de 2026-W53", () => {
    const e = estado({ racha_actual: 3, ultima_actividad: "2026-12-31" });
    expect(rachaVisible(e, "2027-01-01")).toBe(3);
    expect(rachaVisible(e, "2027-01-02")).toBe(3);
    expect(rachaVisible({ ...e, gracia_usada_semana: "2026-W53" }, "2027-01-02")).toBe(0);
  });

  it("reloj que retrocede: no baja la racha guardada", () => {
    expect(
      rachaVisible(estado({ racha_actual: 4, ultima_actividad: "2027-01-05" }), "2027-01-03"),
    ).toBe(4);
  });

  it("nunca es negativa ni mayor que la guardada", () => {
    const casos: [Partial<EstadoRacha>, string][] = [
      [{ racha_actual: 0, ultima_actividad: "2027-01-05" }, "2027-01-05"],
      [{ racha_actual: 3, ultima_actividad: "2027-01-04" }, "2027-01-05"],
      [{ racha_actual: 3, ultima_actividad: "2027-01-01" }, "2027-01-05"],
    ];
    for (const [c, hoy] of casos) {
      const v = rachaVisible(estado(c), hoy);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(c.racha_actual ?? 0);
    }
  });

  it("coincide con actualizarRacha: si la racha se ve, leer hoy la hace subir en 1; si se ve 0, vuelve a 1", () => {
    const casos: Partial<EstadoRacha>[] = [
      { racha_actual: 5, racha_maxima: 5, ultima_actividad: "2027-01-04" },
      { racha_actual: 5, racha_maxima: 5, ultima_actividad: "2027-01-03" },
      {
        racha_actual: 5,
        racha_maxima: 5,
        ultima_actividad: "2027-01-03",
        gracia_usada_semana: "2027-W01",
      },
      { racha_actual: 5, racha_maxima: 5, ultima_actividad: "2027-01-01" },
    ];
    for (const c of casos) {
      const e = estado(c);
      const visible = rachaVisible(e, "2027-01-05");
      const tras = actualizarRacha(e, "2027-01-05").racha_actual;
      expect(tras, JSON.stringify(c)).toBe(visible === 0 ? 1 : visible + 1);
    }
  });
});
