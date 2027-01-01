// @QA Bolt 017, historia 2: en el modo temporal (sin guardar), completarLeccion y obtenerProgreso
// funcionan en la memoria de la pestaña y la ruta avanza. Este archivo NO carga
// fake-indexeddb/auto: el único IndexedDB es el que crea crearRepositorioTemporal en la memoria.
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { CURSO } from "../contenido/curso";
import { estadoDeLaRuta } from "../curso/ruta";
import type { Repositorio } from "../datos/repositorio";
import { crearRepositorioTemporal } from "../datos/temporal";

const cierres: (() => void)[] = [];
afterEach(() => {
  for (const c of cierres.splice(0)) c();
});

beforeAll(() => {
  // Si esto falla, el entorno de la prueba no es el que se quiere simular.
  expect((globalThis as { indexedDB?: unknown }).indexedDB).toBeUndefined();
});

async function temporal(): Promise<Repositorio> {
  const r = await crearRepositorioTemporal();
  cierres.push(() => r.cerrar());
  return r;
}

describe("progreso en el modo temporal", () => {
  it("completar Test de lectura hace avanzar la ruta, sin IndexedDB en el navegador", async () => {
    const r = await temporal();
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    const id = creado.valor.id;

    expect(await r.obtenerProgreso(id)).toEqual({ ok: true, valor: [] });
    const res = await r.completarLeccion(id, "u0-l1", {
      comprension: 70,
      cuando: "2026-12-31T10:00:00.000Z",
    });
    expect(res).toEqual({
      ok: true,
      valor: {
        perfil_id: id,
        leccion_id: "u0-l1",
        estado: "completada",
        mejor_comprension: 70,
        intentos: 1,
        completada_en: "2026-12-31T10:00:00.000Z",
      },
    });
    const leido = await r.obtenerProgreso(id);
    if (!leido.ok) throw new Error(leido.error);
    // Bolt 020: después vienen las 4 lecciones de la Unidad 1, bloqueadas.
    expect(estadoDeLaRuta(CURSO, leido.valor).map((n) => n.estado)).toEqual([
      "hecha",
      "actual",
      "bloqueada",
      "bloqueada",
      "bloqueada",
      "bloqueada",
      "bloqueada",
    ]);
  });

  it("perfil inexistente también da perfil_inexistente en la memoria", async () => {
    const r = await temporal();
    expect(
      await r.completarLeccion("nadie", "u0-l1", { comprension: null, cuando: "2026-12-31" }),
    ).toEqual({ ok: false, error: "perfil_inexistente" });
  });

  it("cada memoria nueva empieza sin progreso (nada se guarda en el dispositivo)", async () => {
    const r1 = await temporal();
    const a = await r1.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!a.ok) throw new Error(a.error);
    await r1.completarLeccion(a.valor.id, "u0-l1", { comprension: 80, cuando: "2026-12-31" });
    const r2 = await temporal();
    expect(await r2.listarPerfiles()).toEqual({ ok: true, valor: [] });
    const p = await r2.obtenerProgreso(a.valor.id);
    if (p.ok) expect(p.valor).toEqual([]);
    else expect(p.error).toBe("perfil_inexistente");
  });
});
