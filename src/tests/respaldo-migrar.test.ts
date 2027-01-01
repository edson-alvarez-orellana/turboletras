// @QA Bolt 011, historia 1: la cadena de migración del archivo.
// Bolt 024 (D-44): el esquema pasa a la versión 2; el paso 1 → 2 agrega `resultados_juego: []` a
// cada perfil y no cambia nada más.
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
  it("el esquema actual es la versión 2", () => {
    expect(VERSION_ESQUEMA).toBe(2);
  });

  it("desde la versión actual es la identidad (mismo contenido)", async () => {
    const v2 = () => ({
      ...objeto(),
      version_formato: 2,
      version_esquema: 2,
      perfiles: objeto().perfiles.map((p) => ({
        ...p,
        resultados_juego: [{ id: "j1", perfil_id: "p1", juego: "dedo_y_lapiz", puntaje: 9 }],
      })),
    });
    expect(await migrarRespaldo(v2(), VERSION_ESQUEMA)).toEqual(v2());
  });

  it("Bolt 024: de la versión 1 a la 2 agrega resultados_juego vacío y conserva todo lo demás", async () => {
    const entrada = objeto();
    const salida = (await migrarRespaldo(entrada, 1)) as ReturnType<typeof objeto> & {
      perfiles: (ReturnType<typeof objeto>["perfiles"][number] & {
        resultados_juego: unknown[];
      })[];
    };
    expect(salida.version_esquema).toBe(2);
    expect(salida.perfiles).toHaveLength(1);
    const [p] = salida.perfiles;
    const [o] = objeto().perfiles;
    expect(p?.resultados_juego).toEqual([]);
    expect(p?.perfil).toMatchObject(o?.perfil ?? {});
    expect(p?.progreso_leccion).toEqual(o?.progreso_leccion);
    expect(p?.sesiones).toEqual(o?.sesiones);
    expect(p?.respuestas).toEqual(o?.respuestas);
    expect(p?.medallas_perfil).toEqual(o?.medallas_perfil);
    // La entrada no se modifica (la migración es en memoria sobre una copia).
    expect(entrada).toEqual(objeto());
  });

  it("Bolt 024: un archivo v1 con varios perfiles: cada uno recibe su lista vacía", async () => {
    const dos = { ...objeto(), perfiles: [...objeto().perfiles, ...objeto().perfiles] };
    const salida = (await migrarRespaldo(dos, 1)) as { perfiles: { resultados_juego: unknown }[] };
    expect(salida.perfiles.map((p) => p.resultados_juego)).toEqual([[], []]);
  });

  it("el resultado queda en el esquema actual", async () => {
    const salida = (await migrarRespaldo(objeto(), 1)) as { version_esquema: number };
    expect(salida.version_esquema).toBe(VERSION_ESQUEMA);
  });

  it("si falta un paso de la cadena (versión 0, que nunca existió), falla con un error claro", async () => {
    await expect((async () => migrarRespaldo(objeto(), 0))()).rejects.toThrow(/0|version|versión/i);
  });
});
