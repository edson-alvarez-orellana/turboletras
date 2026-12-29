// @QA Bolt 013, historia 1: el repositorio del modo temporal, en un entorno SIN IndexedDB
// (como un navegador que no deja guardar). Este archivo NO carga fake-indexeddb/auto: el único
// IndexedDB que existe es el que cada prueba (o crearRepositorioTemporal) crea en la memoria.
// Firmas supuestas (plan, sección 4):
//   crearRepositorio({ nombreBase?, fabrica?: { indexedDB: IDBFactory; IDBKeyRange: typeof IDBKeyRange } })
//   crearRepositorioTemporal(): Promise<Repositorio>   (src/datos/temporal.ts)
import { IDBFactory as FabricaEnMemoria, IDBKeyRange as RangoEnMemoria } from "fake-indexeddb";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { MAX_PERFILES, type Perfil } from "../datos/contratos";
import { crearRepositorio, type Repositorio } from "../datos/repositorio";
import { crearRepositorioTemporal } from "../datos/temporal";

const cierres: (() => void)[] = [];
afterEach(() => {
  for (const c of cierres.splice(0)) c();
});

const global = globalThis as { indexedDB?: unknown; IDBKeyRange?: unknown };

beforeAll(() => {
  // Si esto falla, el entorno de la prueba no es el que se quiere simular.
  expect(global.indexedDB).toBeUndefined();
  expect(global.IDBKeyRange).toBeUndefined();
});

async function temporal(): Promise<Repositorio> {
  const r = await crearRepositorioTemporal();
  cierres.push(() => r.cerrar());
  return r;
}

async function crear(r: Repositorio, apodo: string): Promise<Perfil> {
  const res = await r.crearPerfil({ apodo, avatar: "zorro" });
  if (!res.ok) throw new Error(`no se pudo crear ${apodo}: ${res.error}`);
  return res.valor;
}

const apodos = async (r: Repositorio) => {
  const l = await r.listarPerfiles();
  if (!l.ok) throw new Error(`no se pudo listar: ${l.error}`);
  return l.valor.map((p) => p.apodo);
};

/** Crear, repetir, límite, borrar, respaldo y reiniciar: todo debe funcionar sin IndexedDB global. */
async function todoFunciona(r: Repositorio) {
  expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
  const ana = await crear(r, "Ana");
  expect(await r.crearPerfil({ apodo: "ana", avatar: "gato" })).toEqual({
    ok: false,
    error: "apodo_repetido",
  });
  for (let i = 2; i <= MAX_PERFILES; i++) await crear(r, `Perfil${i}`);
  expect(await r.crearPerfil({ apodo: "Noveno", avatar: "gato" })).toEqual({
    ok: false,
    error: "limite_perfiles",
  });
  expect(await r.tieneProgreso(ana.id)).toEqual({ ok: true, valor: false });
  // borrar usa rangos (IDBKeyRange): sin el de la fábrica, fallaría aquí.
  expect(await r.borrarPerfil(ana.id)).toEqual({ ok: true, valor: undefined });
  expect(await apodos(r)).toHaveLength(MAX_PERFILES - 1);
  const beto = await crear(r, "Beto");
  const leidos = await r.leerParaRespaldo([beto.id]);
  expect(leidos.ok && leidos.valor.map((x) => x.perfil.apodo)).toEqual(["Beto"]);
  expect(await r.marcarRespaldo([beto.id], "2026-12-20T10:00:00.000Z")).toEqual({
    ok: true,
    valor: undefined,
  });
  const marcado = await r.obtenerPerfil(beto.id);
  expect(marcado.ok && marcado.valor?.ultimo_respaldo).toBe("2026-12-20T10:00:00.000Z");
  expect(await r.reiniciarDatos()).toEqual({ ok: true, valor: undefined });
  expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
}

describe("sin IndexedDB en el navegador", () => {
  it("el repositorio normal responde no_disponible (sin lanzar)", async () => {
    const r = crearRepositorio({ nombreBase: "sin-global" });
    cierres.push(() => r.cerrar());
    expect(await r.listarPerfiles()).toEqual({ ok: false, error: "no_disponible" });
    expect(await r.crearPerfil({ apodo: "Ana", avatar: "zorro" })).toEqual({
      ok: false,
      error: "no_disponible",
    });
    expect(await r.reiniciarDatos()).toEqual({ ok: false, error: "no_disponible" });
  });

  it("con una fábrica propia, todas las operaciones funcionan (también reiniciarDatos)", async () => {
    const r = crearRepositorio({
      nombreBase: "con-fabrica",
      fabrica: { indexedDB: new FabricaEnMemoria(), IDBKeyRange: RangoEnMemoria },
    });
    cierres.push(() => r.cerrar());
    await todoFunciona(r);
  });
});

describe("crearRepositorioTemporal", () => {
  it("devuelve un repositorio vacío y que funciona entero", async () => {
    await todoFunciona(await temporal());
  });

  it("dos llamadas dan memorias independientes (como dos pestañas)", async () => {
    const a = await temporal();
    const b = await temporal();
    await crear(a, "Ana");
    expect(await apodos(b)).toEqual([]);
    await crear(b, "Ana"); // en la otra memoria el apodo está libre
    expect(await apodos(a)).toEqual(["Ana"]);
    await a.reiniciarDatos();
    expect(await apodos(b)).toEqual(["Ana"]);
  });

  it("no instala un IndexedDB global (la app normal seguiría creyendo que el navegador guarda)", async () => {
    const r = await temporal();
    await crear(r, "Ana");
    expect(global.indexedDB).toBeUndefined();
    expect(global.IDBKeyRange).toBeUndefined();
    // Y el repositorio normal sigue sin poder guardar: nada se mezcla con la memoria.
    const normal = crearRepositorio();
    cierres.push(() => normal.cerrar());
    expect(await normal.listarPerfiles()).toEqual({ ok: false, error: "no_disponible" });
  });
});
