// @QA Bolt 019, historia 2: en el modo temporal (sin guardar), actualizarPreferencias funciona en la
// memoria de la pestaña con las mismas reglas, y el respaldo del modo temporal lleva las preferencias.
// Este archivo NO carga fake-indexeddb/auto: el único IndexedDB es el que crea crearRepositorioTemporal.
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Repositorio } from "../datos/repositorio";
import { crearRepositorioTemporal } from "../datos/temporal";

const cierres: (() => void)[] = [];
afterEach(() => {
  for (const c of cierres.splice(0)) c();
});

beforeAll(() => {
  expect((globalThis as { indexedDB?: unknown }).indexedDB).toBeUndefined();
});

async function temporal(): Promise<Repositorio> {
  const r = await crearRepositorioTemporal();
  cierres.push(() => r.cerrar());
  return r;
}

describe("preferencias en el modo temporal", () => {
  it("guarda en la memoria, devuelve el perfil y el respaldo las lleva", async () => {
    const r = await temporal();
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    const id = creado.valor.id;
    const res = await r.actualizarPreferencias(id, {
      genero_preferido: "misterio",
      meta_diaria_min: 10,
      tamano_letra: "grande",
    });
    expect(res).toEqual({
      ok: true,
      valor: {
        ...creado.valor,
        genero_preferido: "misterio",
        meta_diaria_min: 10,
        tamano_letra: "grande",
      },
    });
    const leidos = await r.leerParaRespaldo([id]);
    if (!leidos.ok) throw new Error(leidos.error);
    expect(leidos.valor[0]?.perfil).toMatchObject({
      genero_preferido: "misterio",
      meta_diaria_min: 10,
      tamano_letra: "grande",
    });
  });

  it("valores inválidos y perfil inexistente: los mismos errores que en el dispositivo", async () => {
    const r = await temporal();
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    expect(await r.actualizarPreferencias(creado.valor.id, { meta_diaria_min: 7 })).toEqual({
      ok: false,
      error: "preferencia_invalida",
    });
    expect(await r.obtenerPerfil(creado.valor.id)).toEqual({ ok: true, valor: creado.valor });
    expect(await r.actualizarPreferencias("no-existe", { tamano_letra: "grande" })).toEqual({
      ok: false,
      error: "perfil_inexistente",
    });
  });
});
