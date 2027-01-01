// @QA Bolt 026, historia 2: el recordatorio de respaldo. Función pura de src/respaldo/recordatorio.ts.
// Escritas antes de implementar (D-31). Contrato (docs/bolts/026-perfil-y-ajustes.md; plan-tecnico.md, 5.4):
//   DIAS_RECORDATORIO_RESPALDO = 14, SESIONES_SIN_RESPALDO = 5
//   debeRecordarRespaldo(perfil, sesiones, hoy) -> boolean
// Regla:
// - recordatorio_respaldo false: nunca.
// - ultimo_respaldo null: sí cuando sesiones >= 5.
// - Con respaldo: sí cuando los días entre diaLocal(ultimo_respaldo) y hoy son MÁS de 14 (15 o más)
//   Y ultima_actividad (día local o null) es posterior a diaLocal(ultimo_respaldo).
// ultimo_respaldo es ISO en UTC: se compara su día LOCAL, no el de UTC.
process.env.TZ = "America/La_Paz";

import { beforeAll, describe, expect, it } from "vitest";
import type { Perfil } from "../datos/contratos";
import {
  DIAS_RECORDATORIO_RESPALDO,
  debeRecordarRespaldo,
  SESIONES_SIN_RESPALDO,
} from "../respaldo/recordatorio";

type DatosRespaldo = Pick<Perfil, "ultimo_respaldo" | "ultima_actividad" | "recordatorio_respaldo">;

function perfil(datos: Partial<DatosRespaldo> = {}): DatosRespaldo {
  return {
    ultimo_respaldo: null,
    ultima_actividad: null,
    recordatorio_respaldo: true,
    ...datos,
  };
}

beforeAll(() => {
  // Bolivia es UTC-4 todo el año: las 01:00 UTC son las 21:00 del día anterior.
  expect(new Date("2027-01-11T01:00:00.000Z").getTimezoneOffset()).toBe(240);
});

describe("constantes", () => {
  it("son 14 días y 5 sesiones", () => {
    expect(DIAS_RECORDATORIO_RESPALDO).toBe(14);
    expect(SESIONES_SIN_RESPALDO).toBe(5);
  });
});

describe("sin respaldo previo", () => {
  it("con 4 sesiones no avisa", () => {
    expect(debeRecordarRespaldo(perfil(), 4, "2027-01-10")).toBe(false);
  });

  it("con 0 sesiones no avisa", () => {
    expect(debeRecordarRespaldo(perfil(), 0, "2027-01-10")).toBe(false);
  });

  it("con 5 sesiones avisa", () => {
    expect(debeRecordarRespaldo(perfil(), 5, "2027-01-10")).toBe(true);
  });

  it("con más de 5 sesiones avisa", () => {
    expect(debeRecordarRespaldo(perfil({ ultima_actividad: "2027-01-10" }), 30, "2027-01-10")).toBe(
      true,
    );
  });

  it("avisa aunque ultima_actividad sea null (solo cuentan las sesiones)", () => {
    expect(debeRecordarRespaldo(perfil({ ultima_actividad: null }), 5, "2027-01-10")).toBe(true);
  });
});

describe("con respaldo previo", () => {
  // 15:00 UTC = 11:00 en Bolivia: el día local y el de UTC coinciden (2027-01-10).
  const respaldo = "2027-01-10T15:00:00.000Z";

  it("14 días exactos no bastan", () => {
    const p = perfil({ ultimo_respaldo: respaldo, ultima_actividad: "2027-01-20" });
    expect(debeRecordarRespaldo(p, 10, "2027-01-24")).toBe(false);
  });

  it("15 días con actividad posterior avisa", () => {
    const p = perfil({ ultimo_respaldo: respaldo, ultima_actividad: "2027-01-20" });
    expect(debeRecordarRespaldo(p, 10, "2027-01-25")).toBe(true);
  });

  it("muchos días con actividad posterior avisa", () => {
    const p = perfil({ ultimo_respaldo: respaldo, ultima_actividad: "2027-04-01" });
    expect(debeRecordarRespaldo(p, 10, "2027-04-20")).toBe(true);
  });

  it("actividad el día siguiente al respaldo cuenta", () => {
    const p = perfil({ ultimo_respaldo: respaldo, ultima_actividad: "2027-01-11" });
    expect(debeRecordarRespaldo(p, 10, "2027-01-25")).toBe(true);
  });

  it("actividad el mismo día del respaldo no cuenta", () => {
    const p = perfil({ ultimo_respaldo: respaldo, ultima_actividad: "2027-01-10" });
    expect(debeRecordarRespaldo(p, 10, "2027-01-25")).toBe(false);
  });

  it("actividad anterior al respaldo no cuenta", () => {
    const p = perfil({ ultimo_respaldo: respaldo, ultima_actividad: "2027-01-05" });
    expect(debeRecordarRespaldo(p, 10, "2027-01-25")).toBe(false);
  });

  it("sin actividad (null) no avisa aunque pasen muchos días", () => {
    const p = perfil({ ultimo_respaldo: respaldo, ultima_actividad: null });
    expect(debeRecordarRespaldo(p, 10, "2027-06-01")).toBe(false);
  });

  it("con respaldo, la cantidad de sesiones no decide: pocas sesiones también avisan", () => {
    const p = perfil({ ultimo_respaldo: respaldo, ultima_actividad: "2027-01-20" });
    expect(debeRecordarRespaldo(p, 1, "2027-01-25")).toBe(true);
  });

  it("cruce de mes: 14 días no, 15 sí (20-ene a 3/4-feb)", () => {
    const p = perfil({
      ultimo_respaldo: "2027-01-20T15:00:00.000Z",
      ultima_actividad: "2027-02-01",
    });
    expect(debeRecordarRespaldo(p, 10, "2027-02-03")).toBe(false);
    expect(debeRecordarRespaldo(p, 10, "2027-02-04")).toBe(true);
  });

  it("cruce de febrero no bisiesto: 14 días no, 15 sí (20-feb a 6/7-mar)", () => {
    const p = perfil({
      ultimo_respaldo: "2027-02-20T15:00:00.000Z",
      ultima_actividad: "2027-03-01",
    });
    expect(debeRecordarRespaldo(p, 10, "2027-03-06")).toBe(false);
    expect(debeRecordarRespaldo(p, 10, "2027-03-07")).toBe(true);
  });

  it("cruce de año: 14 días no, 15 sí (20-dic a 3/4-ene)", () => {
    const p = perfil({
      ultimo_respaldo: "2026-12-20T15:00:00.000Z",
      ultima_actividad: "2027-01-02",
    });
    expect(debeRecordarRespaldo(p, 10, "2027-01-03")).toBe(false);
    expect(debeRecordarRespaldo(p, 10, "2027-01-04")).toBe(true);
  });
});

describe("zona horaria: se usa el día local del respaldo", () => {
  // 01:00 UTC del 11-ene = 21:00 del 10-ene en Bolivia: el día local del respaldo es 2027-01-10.
  const respaldoNoche = "2027-01-11T01:00:00.000Z";

  it("cuenta los días desde el día local (10-ene), no desde el de UTC (11-ene)", () => {
    // Desde el 10-ene hay 15 días al 25-ene (avisa); desde el 11-ene serían 14 (no avisaría).
    const p = perfil({ ultimo_respaldo: respaldoNoche, ultima_actividad: "2027-01-20" });
    expect(debeRecordarRespaldo(p, 10, "2027-01-25")).toBe(true);
    expect(debeRecordarRespaldo(p, 10, "2027-01-24")).toBe(false);
  });

  it("actividad el 11-ene es posterior al día local del respaldo (10-ene)", () => {
    // Con el día UTC (11-ene) no sería posterior y no avisaría.
    const p = perfil({ ultimo_respaldo: respaldoNoche, ultima_actividad: "2027-01-11" });
    expect(debeRecordarRespaldo(p, 10, "2027-01-25")).toBe(true);
  });

  it("actividad el 10-ene es el mismo día local del respaldo: no cuenta", () => {
    const p = perfil({ ultimo_respaldo: respaldoNoche, ultima_actividad: "2027-01-10" });
    expect(debeRecordarRespaldo(p, 10, "2027-01-30")).toBe(false);
  });
});

describe("recordatorio desactivado", () => {
  it("sin respaldo y con muchas sesiones, no avisa", () => {
    expect(debeRecordarRespaldo(perfil({ recordatorio_respaldo: false }), 50, "2027-01-10")).toBe(
      false,
    );
  });

  it("con respaldo viejo y actividad posterior, no avisa", () => {
    const p = perfil({
      recordatorio_respaldo: false,
      ultimo_respaldo: "2027-01-10T15:00:00.000Z",
      ultima_actividad: "2027-03-01",
    });
    expect(debeRecordarRespaldo(p, 50, "2027-03-10")).toBe(false);
  });
});
