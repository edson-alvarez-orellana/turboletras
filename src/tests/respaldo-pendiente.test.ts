// @QA Bolt 013, historia 2: ¿hay progreso que no está en un respaldo? (función pura).
// Firma supuesta (plan, sección 4): hayProgresoSinRespaldo(perfiles: Perfil[]): boolean
// - ultima_actividad: fecha local "AAAA-MM-DD" o null; ultimo_respaldo: ISO completo o null.
// - Verdadero si algún perfil nunca se respaldó, o tiene actividad en un día POSTERIOR al día de su
//   último respaldo (como el «progreso más reciente» del Bolt 011: se compara con su fecha AAAA-MM-DD).
import { describe, expect, it } from "vitest";
import type { Perfil } from "../datos/contratos";
import { hayProgresoSinRespaldo } from "../respaldo/pendiente";

function perfil(extra: Partial<Perfil> = {}): Perfil {
  return {
    id: `id-${Math.random().toString(36).slice(2)}`,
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

const RESPALDO = "2026-12-05T12:00:00.000Z";
const respaldado = (ultima_actividad: string | null) =>
  perfil({ ultimo_respaldo: RESPALDO, ultima_actividad });

describe("hayProgresoSinRespaldo", () => {
  it("sin perfiles: no hay nada pendiente", () => {
    expect(hayProgresoSinRespaldo([])).toBe(false);
  });

  it("un perfil nunca respaldado (aunque no tenga actividad) está pendiente", () => {
    expect(hayProgresoSinRespaldo([perfil()])).toBe(true);
    expect(hayProgresoSinRespaldo([perfil({ ultima_actividad: "2026-12-04" })])).toBe(true);
  });

  it("respaldado y sin actividad: no está pendiente", () => {
    expect(hayProgresoSinRespaldo([respaldado(null)])).toBe(false);
  });

  it("actividad en un día posterior al del respaldo: pendiente", () => {
    expect(hayProgresoSinRespaldo([respaldado("2026-12-06")])).toBe(true);
    expect(hayProgresoSinRespaldo([respaldado("2027-01-02")])).toBe(true);
  });

  it("respaldado después de la actividad (día anterior o el mismo día): no pendiente", () => {
    expect(hayProgresoSinRespaldo([respaldado("2026-12-04")])).toBe(false);
    expect(hayProgresoSinRespaldo([respaldado("2026-12-05")])).toBe(false);
  });

  it("basta con UN perfil pendiente entre varios", () => {
    expect(hayProgresoSinRespaldo([respaldado(null), respaldado("2026-12-01")])).toBe(false);
    expect(hayProgresoSinRespaldo([respaldado(null), perfil(), respaldado("2026-12-01")])).toBe(
      true,
    );
    expect(hayProgresoSinRespaldo([respaldado("2026-12-04"), respaldado("2026-12-09")])).toBe(true);
  });

  it("es pura: no cambia la lista ni los perfiles que recibe", () => {
    const lista = [respaldado("2026-12-06"), perfil()];
    const copia = structuredClone(lista);
    hayProgresoSinRespaldo(lista);
    expect(lista).toEqual(copia);
  });
});
