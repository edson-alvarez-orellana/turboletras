// @QA Bolt 009: errores de almacenamiento. El repositorio no lanza, devuelve el error y no modifica nada.
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RepositorioProgreso } from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { crearRepositorio } from "../datos/repositorio";

type Repo = RepositorioProgreso & { cerrar(): void };

let n = 0;
const nombreUnico = () => `err-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
const cierres: (() => void)[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  for (const c of cierres.splice(0)) c();
});
function repo(nombreBase: string): Repo {
  const r = crearRepositorio({ nombreBase });
  cierres.push(() => r.cerrar());
  return r;
}

/** Ejecuta las cinco operaciones y comprueba que ninguna lanza y todas devuelven el mismo error. */
async function todasFallanCon(r: Repo, error: string, idExistente = "x") {
  const resultados = await Promise.all([
    r.listarPerfiles(),
    r.obtenerPerfil(idExistente),
    r.crearPerfil({ apodo: "Mateo", avatar: "zorro" }),
    r.tieneProgreso(idExistente),
    r.borrarPerfil(idExistente),
  ]);
  for (const res of resultados) expect(res).toEqual({ ok: false, error });
}

/** Abre una base con la API nativa (sin Dexie). Sirve para crear bases ajenas o de version mayor. */
function abrirNativa(
  nombre: string,
  version: number | undefined,
  alActualizar?: (db: IDBDatabase) => void,
): Promise<IDBDatabase> {
  return new Promise((ok, mal) => {
    const req = indexedDB.open(nombre, version);
    req.onupgradeneeded = () => alActualizar?.(req.result);
    req.onsuccess = () => ok(req.result);
    req.onerror = () => mal(req.error);
  });
}
const leer = (db: IDBDatabase, almacen: string) =>
  new Promise<unknown[]>((ok, mal) => {
    const req = db.transaction(almacen).objectStore(almacen).getAll();
    req.onsuccess = () => ok(req.result);
    req.onerror = () => mal(req.error);
  });

describe("IndexedDB no disponible (bloqueado, p. ej. navegacion privada)", () => {
  it("devuelve no_disponible en todas las operaciones y no lanza", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    await todasFallanCon(repo(nombreUnico()), "no_disponible");
  });
});

describe("cuota llena", () => {
  it("crearPerfil devuelve cuota_llena, no lanza y no deja nada escrito", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    expect((await r.listarPerfiles()).ok).toBe(true); // abre la base antes de simular el fallo
    const cuota = () => {
      throw new DOMException("sin espacio", "QuotaExceededError");
    };
    vi.spyOn(IDBObjectStore.prototype, "add").mockImplementation(cuota);
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(cuota);

    const res = await r.crearPerfil({ apodo: "Mateo", avatar: "zorro" });
    expect(res).toEqual({ ok: false, error: "cuota_llena" });

    vi.restoreAllMocks();
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
  });

  it("con perfiles ya guardados, un fallo por cuota no modifica los existentes", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    const cuota = () => {
      throw new DOMException("sin espacio", "QuotaExceededError");
    };
    vi.spyOn(IDBObjectStore.prototype, "add").mockImplementation(cuota);
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(cuota);
    expect(await r.crearPerfil({ apodo: "Beto", avatar: "gato" })).toEqual({
      ok: false,
      error: "cuota_llena",
    });
    vi.restoreAllMocks();
    const lista = await r.listarPerfiles();
    expect(lista).toEqual({ ok: true, valor: [creado.ok && creado.valor] });
  });
});

describe("base danada (version actual pero sin las tablas del esquema)", () => {
  async function crearBaseDanada(nombre: string) {
    // Se averigua la version real de IndexedDB que usa el esquema v1 y se recrea la base vacia.
    const db = abrirBase(nombre);
    await db.open();
    db.close();
    const real = await abrirNativa(nombre, undefined);
    const version = real.version;
    real.close();
    await new Promise<void>((ok, mal) => {
      const del = indexedDB.deleteDatabase(nombre);
      del.onsuccess = () => ok();
      del.onerror = () => mal(del.error);
    });
    (await abrirNativa(nombre, version)).close(); // misma version, sin almacenes
  }

  it("devuelve base_danada en todas las operaciones, sin lanzar", async () => {
    const nombre = nombreUnico();
    await crearBaseDanada(nombre);
    await todasFallanCon(repo(nombre), "base_danada");
  });

  it("no crea ni borra nada por su cuenta (nunca borra automaticamente)", async () => {
    const nombre = nombreUnico();
    await crearBaseDanada(nombre);
    const r = repo(nombre);
    await r.listarPerfiles();
    await r.crearPerfil({ apodo: "Mateo", avatar: "zorro" });
    r.cerrar();
    const nativa = await abrirNativa(nombre, undefined);
    expect([...nativa.objectStoreNames]).toEqual([]);
    nativa.close();
  });
});

describe("version desconocida (base creada por una version mas nueva de la app)", () => {
  const VERSION_MAYOR = 9999;
  async function crearBaseNueva(nombre: string) {
    const db = await abrirNativa(nombre, VERSION_MAYOR, (d) => {
      const s = d.createObjectStore("perfiles", { keyPath: "id" });
      s.add({ id: "futuro", apodo: "Futuro", campo_nuevo: true });
      d.createObjectStore("tabla_futura", { keyPath: "id" }).add({ id: 1 });
    });
    db.close();
  }

  it("devuelve version_desconocida en todas las operaciones, sin lanzar", async () => {
    const nombre = nombreUnico();
    await crearBaseNueva(nombre);
    await todasFallanCon(repo(nombre), "version_desconocida");
  });

  it("no borra ni modifica nada: version, almacenes y filas quedan intactos", async () => {
    const nombre = nombreUnico();
    await crearBaseNueva(nombre);
    const r = repo(nombre);
    await r.listarPerfiles();
    await r.crearPerfil({ apodo: "Mateo", avatar: "zorro" });
    await r.borrarPerfil("futuro");
    r.cerrar();

    const nativa = await abrirNativa(nombre, undefined);
    expect(nativa.version).toBe(VERSION_MAYOR);
    expect([...nativa.objectStoreNames].sort()).toEqual(["perfiles", "tabla_futura"]);
    expect(await leer(nativa, "perfiles")).toEqual([
      { id: "futuro", apodo: "Futuro", campo_nuevo: true },
    ]);
    expect(await leer(nativa, "tabla_futura")).toEqual([{ id: 1 }]);
    nativa.close();
  });
});

describe("error inesperado", () => {
  it("un fallo no clasificado devuelve desconocido y no lanza", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    expect((await r.listarPerfiles()).ok).toBe(true);
    vi.spyOn(IDBObjectStore.prototype, "add").mockImplementation(() => {
      throw new Error("algo raro");
    });
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
      throw new Error("algo raro");
    });
    const res = await r.crearPerfil({ apodo: "Mateo", avatar: "zorro" });
    expect(res).toEqual({ ok: false, error: "desconocido" });
  });
});
