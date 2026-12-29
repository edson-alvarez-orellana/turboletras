// @QA Bolt 013: Chrome con los datos del sitio bloqueados responde, al ABRIR la base,
// «UnknownError: The user denied permission to access the database.». Eso es «no deja guardar»
// (no_disponible). Otro UnknownError al abrir, o cualquier UnknownError en una escritura con la
// base ya abierta, NO se confunde con eso.
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { crearRepositorio, type Repositorio } from "../datos/repositorio";

const DENEGADO = "The user denied permission to access the database.";
const DISCO = "Internal error opening backing store for indexedDB.open.";

let n = 0;
const nombreUnico = () => `perm-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
const cierres: (() => void)[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  for (const c of cierres.splice(0)) c();
});
function repo(): Repositorio {
  const r = crearRepositorio({ nombreBase: nombreUnico() });
  cierres.push(() => r.cerrar());
  return r;
}

type Forma = "lanza" | "onerror";

/** Hace que abrir falle con UnknownError: lanzando en el acto o con un onerror asíncrono. */
function abrirFallaCon(mensaje: string, forma: Forma) {
  const error = new DOMException(mensaje, "UnknownError");
  vi.spyOn(indexedDB, "open").mockImplementation(() => {
    if (forma === "lanza") throw error;
    const peticion = {
      error,
      result: undefined,
      transaction: null,
      readyState: "done",
      onerror: null as null | ((ev: Event) => void),
      onsuccess: null,
      onupgradeneeded: null,
      onblocked: null,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    setTimeout(() => peticion.onerror?.(new Event("error")));
    return peticion as unknown as IDBOpenDBRequest;
  });
}

describe("UnknownError al abrir la base", () => {
  for (const forma of ["lanza", "onerror"] as const) {
    it(`(${forma}) con «permiso denegado» → no_disponible, sin lanzar`, async () => {
      abrirFallaCon(DENEGADO, forma);
      const r = repo();
      expect(await r.listarPerfiles()).toEqual({ ok: false, error: "no_disponible" });
      expect(await r.crearPerfil({ apodo: "Ana", avatar: "zorro" })).toEqual({
        ok: false,
        error: "no_disponible",
      });
    });

    it(`(${forma}) con otro mensaje (fallo del disco) → NO es no_disponible`, async () => {
      abrirFallaCon(DISCO, forma);
      const r = repo();
      const lista = await r.listarPerfiles();
      expect(lista.ok).toBe(false);
      expect(!lista.ok && lista.error).not.toBe("no_disponible");
      const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
      expect(creado.ok).toBe(false);
      expect(!creado.ok && creado.error).not.toBe("no_disponible");
    });
  }

  it("cuando el permiso vuelve, la misma instancia abre normal (no se queda pegado)", async () => {
    abrirFallaCon(DENEGADO, "lanza");
    const r = repo();
    expect(await r.listarPerfiles()).toEqual({ ok: false, error: "no_disponible" });
    vi.restoreAllMocks();
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
  });
});

describe("UnknownError en una escritura, con la base ya abierta", () => {
  it("aunque el mensaje hable de permiso, NO es no_disponible y no deja nada escrito", async () => {
    const r = repo();
    expect((await r.listarPerfiles()).ok).toBe(true); // abre la base antes del fallo
    const falla = () => {
      throw new DOMException(DENEGADO, "UnknownError");
    };
    vi.spyOn(IDBObjectStore.prototype, "add").mockImplementation(falla);
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(falla);

    const res = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    expect(res.ok).toBe(false);
    expect(!res.ok && res.error).not.toBe("no_disponible");

    vi.restoreAllMocks();
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
  });
});
