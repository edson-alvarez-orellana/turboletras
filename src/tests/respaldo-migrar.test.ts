// @QA Bolt 011, historia 1: la cadena de migración del archivo (hoy solo existe la versión 1).
// Firma supuesta: migrarRespaldo(objeto, desdeVersion) -> objeto en el esquema actual (puede ser async).
import { describe, expect, it } from "vitest";
import { VERSION_ESQUEMA } from "../datos/contratos";
import { migrarRespaldo } from "../respaldo/migrar";

const objeto = () => ({
  formato: "lectura-respaldo",
  version_formato: 1,
  version_esquema: 1,
  exportado_en: "2026-12-07T15:30:00.000Z",
  app: "0.1.0",
  perfiles: [
    {
      perfil: { id: "p1", apodo: "Ana", avatar: "zorro", xp_total: 40 },
      progreso_leccion: [{ perfil_id: "p1", leccion_id: "u1-l1" }],
      sesiones: [{ id: "p1-s1", perfil_id: "p1", ppm: 200 }],
      respuestas: [{ id: "p1-r1", sesion_id: "p1-s1" }],
      medallas_perfil: [{ perfil_id: "p1", medalla_id: "m1" }],
    },
  ],
});

describe("migrarRespaldo", () => {
  it("el esquema actual es la versión 1", () => {
    expect(VERSION_ESQUEMA).toBe(1);
  });

  it("desde la versión actual es la identidad (mismo contenido)", async () => {
    const entrada = objeto();
    expect(await migrarRespaldo(entrada, VERSION_ESQUEMA)).toEqual(objeto());
  });

  it("el resultado queda en el esquema actual", async () => {
    const salida = (await migrarRespaldo(objeto(), 1)) as { version_esquema: number };
    expect(salida.version_esquema).toBe(VERSION_ESQUEMA);
  });

  it("si falta un paso de la cadena (versión 0, que nunca existió), falla con un error claro", async () => {
    await expect((async () => migrarRespaldo(objeto(), 0))()).rejects.toThrow(/0|version|versión/i);
  });
});
