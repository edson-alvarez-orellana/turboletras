// @QA cierre del lote A (bloqueante del revisor): el día LOCAL frente al día UTC por la noche.
// `ultima_actividad` es el día local; `ultimo_respaldo` y `exportado_en` son fecha-hora ISO en UTC.
// En Bolivia (UTC−4), entre las 20:00 y las 23:59 el día UTC ya es el siguiente: compararlos con
// `.slice(0, 10)` dejaba el avance del día siguiente sin aviso. Esta prueba fija la zona horaria.
process.env.TZ = "America/La_Paz";

import { beforeAll, describe, expect, it } from "vitest";
import type { Perfil, RegistrosPerfil } from "../datos/contratos";
import { diaLocal } from "../datos/dia";
import { analizarRespaldo } from "../respaldo/analizar";
import { armarRespaldo } from "../respaldo/armar";
import { hayProgresoSinRespaldo } from "../respaldo/pendiente";

// Día D = 2027-01-02. Las 21:00 de D en La Paz son las 01:00 UTC de D+1.
const DIA_D = "2027-01-02";
const DIA_D_MAS_1 = "2027-01-03";
const NOCHE_DE_D = "2027-01-03T01:00:00.000Z";

function perfil(extra: Partial<Perfil> = {}): Perfil {
  return {
    id: "p1",
    apodo: "Ana",
    avatar: "zorro",
    genero_preferido: "mezclar",
    xp_total: 0,
    racha_actual: 0,
    racha_maxima: 0,
    ultima_actividad: null,
    gracia_usada_semana: null,
    meta_diaria_min: 5,
    tamano_letra: "normal",
    tema: "auto",
    creado_en: "2026-12-01T10:00:00.000Z",
    ultimo_respaldo: null,
    meta_cumplida_dia: null,
    recordatorio_respaldo: true,
    sonidos: false, // Bolt 027
    ...extra,
  };
}

function registros(extra: Partial<Perfil> = {}): RegistrosPerfil {
  return {
    perfil: perfil(extra),
    progreso_leccion: [],
    sesiones: [],
    respuestas: [],
    medallas_perfil: [],
    resultados_juego: [],
  };
}

beforeAll(() => {
  // Si el entorno no respetara TZ, las demás pruebas no probarían nada: que falle aquí, claro.
  expect(new Date(NOCHE_DE_D).getTimezoneOffset()).toBe(240);
});

describe("diaLocal con la zona de Bolivia (UTC−4)", () => {
  it("2027-01-03T01:30:00Z es todavía el 2 de enero en La Paz", () => {
    expect(diaLocal("2027-01-03T01:30:00Z")).toBe("2027-01-02");
  });

  it("los bordes de la noche: 23:59 local sigue en D; 00:00 local ya es D+1", () => {
    expect(diaLocal("2027-01-03T03:59:59.999Z")).toBe(DIA_D);
    expect(diaLocal("2027-01-03T04:00:00.000Z")).toBe(DIA_D_MAS_1);
    expect(diaLocal("2027-01-02T23:59:00.000Z")).toBe(DIA_D); // 19:59 local
    expect(diaLocal("2027-01-03T00:00:00.000Z")).toBe(DIA_D); // 20:00 local, ya D+1 en UTC
  });

  it("cambio de año y de mes: 31 de diciembre a las 22:00 local", () => {
    expect(diaLocal("2027-01-01T02:00:00.000Z")).toBe("2026-12-31");
    expect(diaLocal("2027-03-01T03:00:00.000Z")).toBe("2027-02-28");
  });

  it("devuelve siempre AAAA-MM-DD", () => {
    expect(diaLocal("2027-01-05T12:00:00.000Z")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("hayProgresoSinRespaldo con un respaldo hecho por la noche", () => {
  it("respaldo a las 21:00 de D y actividad el día D+1 local: avisa (true)", () => {
    const p = perfil({ ultimo_respaldo: NOCHE_DE_D, ultima_actividad: DIA_D_MAS_1 });
    expect(hayProgresoSinRespaldo([p])).toBe(true);
  });

  it("respaldo a las 21:00 de D y actividad del mismo día D: no avisa (false, aceptado)", () => {
    const p = perfil({ ultimo_respaldo: NOCHE_DE_D, ultima_actividad: DIA_D });
    expect(hayProgresoSinRespaldo([p])).toBe(false);
  });
});

describe("analizarRespaldo: localMasReciente con un archivo exportado por la noche", () => {
  const SIN_SESIONES: Record<string, string> = {};

  async function chocaCon(ultimaActividadLocal: string | null) {
    const texto = JSON.stringify(
      await armarRespaldo([registros({ ultima_actividad: DIA_D })], new Date(NOCHE_DE_D), "0.1.0"),
    );
    const r = await analizarRespaldo(texto, {
      perfiles: [perfil({ ultima_actividad: ultimaActividadLocal })],
      ultimaSesionPorPerfil: SIN_SESIONES,
    });
    if (!r.ok) throw new Error(`se esperaba un archivo válido y dio ${r.error}`);
    return r.informe.perfiles[0]?.choca;
  }

  it("exportado a las 21:00 de D y perfil local con actividad D+1: localMasReciente = true", async () => {
    const choca = await chocaCon(DIA_D_MAS_1);
    expect(choca?.por).toBe("id");
    expect(choca?.localMasReciente).toBe(true);
  });

  it("exportado a las 21:00 de D y perfil local con actividad del mismo día D: false", async () => {
    expect((await chocaCon(DIA_D))?.localMasReciente).toBe(false);
  });
});
