// @QA Bolt 012, historia 1 y 2: reiniciarDatos, bases que no se pueden abrir y cuota llena,
// sobre IndexedDB simulada (fake-indexeddb).
// Firma supuesta (plan, sección 4): repositorio.reiniciarDatos(): Promise<Resultado<void>>,
// con el error nuevo "bloqueado" cuando otra conexión impide borrar la base.
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { InformeRespaldo, Perfil, RegistrosPerfil } from "../datos/contratos";
import { crearRepositorio, type Repositorio } from "../datos/repositorio";

let n = 0;
const nombreUnico = () => `rec-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
const cierres: (() => void)[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  for (const c of cierres.splice(0)) c();
});

function repo(nombreBase: string): Repositorio {
  const r = crearRepositorio({ nombreBase });
  cierres.push(() => r.cerrar());
  return r;
}

async function crear(r: Repositorio, apodo: string): Promise<Perfil> {
  const res = await r.crearPerfil({ apodo, avatar: "zorro" });
  if (!res.ok) throw new Error(`no se pudo crear ${apodo}: ${res.error}`);
  return res.valor;
}

/** Versión nativa de IndexedDB que usa el esquema v1 (Dexie guarda la versión × 10). */
const VERSION_NATIVA_V1 = 10;
const TABLAS_V1 = ["perfiles", "progreso_leccion", "sesiones", "respuestas", "medallas_perfil"];
/** Bolt 024 (D-44): la base nueva que deja reiniciar es la del esquema v2, con resultados_juego. */
const VERSION_NATIVA_ACTUAL = 20;
const TABLAS_ACTUALES = [...TABLAS_V1, "resultados_juego"];

/** Abre una base con la API nativa (sin Dexie) y SIN manejador de versionchange: no cede. */
function abrirNativa(
  nombre: string,
  version?: number,
  alActualizar?: (db: IDBDatabase) => void,
): Promise<IDBDatabase> {
  return new Promise((ok, mal) => {
    const req = version === undefined ? indexedDB.open(nombre) : indexedDB.open(nombre, version);
    req.onupgradeneeded = () => alActualizar?.(req.result);
    req.onsuccess = () => ok(req.result);
    req.onerror = () => mal(req.error);
  });
}

type Foto = {
  existe: boolean;
  version: number;
  tablas: string[];
  filas: Record<string, unknown[]>;
};

/** Foto completa de la base (versión, tablas y filas) sin crearla ni modificarla. */
function fotografiar(nombre: string): Promise<Foto> {
  return new Promise((ok, mal) => {
    const req = indexedDB.open(nombre);
    let existia = true;
    req.onupgradeneeded = () => {
      existia = false;
      req.transaction?.abort();
    };
    req.onerror = () => {
      if (!existia) ok({ existe: false, version: 0, tablas: [], filas: {} });
      else mal(req.error);
    };
    req.onsuccess = async () => {
      const db = req.result;
      const tablas = [...db.objectStoreNames].sort();
      const filas: Record<string, unknown[]> = {};
      for (const t of tablas) {
        filas[t] = await new Promise<unknown[]>((bien, error) => {
          const g = db.transaction(t).objectStore(t).getAll();
          g.onsuccess = () => bien(g.result);
          g.onerror = () => error(g.error);
        });
      }
      const version = db.version;
      db.close();
      ok({ existe: true, version, tablas, filas });
    };
  });
}

/** Base de la versión actual a la que le faltan tablas, con filas en las que sí tiene. */
async function crearBaseDanada(nombre: string) {
  const db = await abrirNativa(nombre, VERSION_NATIVA_V1, (d) => {
    const perfiles = d.createObjectStore("perfiles", { keyPath: "id" });
    perfiles.createIndex("apodo_normalizado", "apodo_normalizado");
    perfiles.createIndex("creado_en", "creado_en");
    perfiles.add({ id: "p1", apodo: "Ana", apodo_normalizado: "ana", creado_en: "2026-11-01" });
    const sesiones = d.createObjectStore("sesiones", { keyPath: "id" });
    sesiones.createIndex("perfil_id", "perfil_id");
    sesiones.add({ id: "s1", perfil_id: "p1" });
    // Faltan progreso_leccion, respuestas y medallas_perfil.
  });
  db.close();
}

/** Base creada por una versión más nueva de la app (versión nativa mayor que la nuestra). */
const VERSION_FUTURA = 990;
async function crearBaseFutura(nombre: string) {
  const db = await abrirNativa(nombre, VERSION_FUTURA, (d) => {
    for (const t of TABLAS_V1) {
      const almacen = d.createObjectStore(t, { keyPath: "id" });
      if (t === "perfiles") almacen.add({ id: "p1", apodo: "Futuro" });
    }
    d.createObjectStore("tabla_futura", { keyPath: "id" }).add({ id: 1, nuevo: true });
  });
  db.close();
}

/** Informe mínimo de un perfil (como lo daría analizarRespaldo contra un equipo vacío). */
function informeDe(id: string, apodo: string): InformeRespaldo {
  const perfil: Perfil = {
    id,
    apodo,
    avatar: "gato",
    genero_preferido: "aventura",
    xp_total: 120,
    racha_actual: 3,
    racha_maxima: 6,
    ultima_actividad: "2026-12-06",
    gracia_usada_semana: null,
    meta_diaria_min: 10,
    tamano_letra: "grande",
    tema: "oscuro",
    creado_en: "2026-11-01T10:00:00.000Z",
    ultimo_respaldo: null,
    meta_cumplida_dia: null,
    recordatorio_respaldo: true,
    sonidos: false, // Bolt 027
  };
  const registros = {
    perfil,
    progreso_leccion: [{ perfil_id: id, leccion_id: "u1-l1", estado: "completada" }],
    sesiones: [{ id: `${id}-s1`, perfil_id: id, creado_en: "2026-12-03T10:00:00.000Z" }],
    respuestas: [{ id: `${id}-r1`, sesion_id: `${id}-s1` }],
    medallas_perfil: [{ perfil_id: id, medalla_id: "m1" }],
    resultados_juego: [
      {
        id: `${id}-j1`,
        perfil_id: id,
        leccion_id: "u1-l2",
        juego: "dedo_y_lapiz",
        puntaje: 12,
        total: null,
        duracion_ms: 120_000,
        creado_en: "2026-12-03T10:05:00.000Z",
      },
    ],
  } as RegistrosPerfil;
  return {
    exportado_en: "2026-12-07T15:30:00.000Z",
    perfiles: [{ registros, resumen: { sesiones: 1, xp: 120, medallas: 1 }, choca: null }],
  };
}

/** Hace que toda escritura de IndexedDB falle como si el disco estuviera lleno. */
function simularCuotaLlena() {
  const cuota = () => {
    throw new DOMException("sin espacio", "QuotaExceededError");
  };
  vi.spyOn(IDBObjectStore.prototype, "add").mockImplementation(cuota);
  vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(cuota);
  vi.spyOn(IDBCursor.prototype, "update").mockImplementation(cuota);
}

// Tiempo generoso para las pruebas con una conexión que no cede: el plan no fija los ms.
const ESPERA_BLOQUEO = 20_000;

describe("reiniciarDatos: borra la base completa", () => {
  it("borra todos los perfiles y la siguiente operación ve una base nueva y vacía", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await crear(r, "Ana");
    await crear(r, "Beto");

    expect(await r.reiniciarDatos()).toEqual({ ok: true, valor: undefined });
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });

    // La base nueva es de esta versión, con todas sus tablas y sin filas.
    const foto = await fotografiar(nombre);
    expect(foto.version).toBe(VERSION_NATIVA_ACTUAL);
    expect(foto.tablas).toEqual([...TABLAS_ACTUALES].sort());
    for (const t of TABLAS_ACTUALES) expect(foto.filas[t]).toEqual([]);
  });

  it("después de reiniciar se puede crear un perfil con el mismo apodo", async () => {
    const r = repo(nombreUnico());
    await crear(r, "Ana");
    expect((await r.reiniciarDatos()).ok).toBe(true);
    const ana = await crear(r, "Ana");
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [ana] });
  });

  it("también borra las filas de progreso, sesiones, respuestas y medallas", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    expect((await r.importarRespaldo(informeDe("f1", "Ana"), { f1: "importar" })).ok).toBe(true);
    expect((await r.reiniciarDatos()).ok).toBe(true);
    expect((await r.listarPerfiles()).ok).toBe(true);
    const foto = await fotografiar(nombre);
    for (const t of TABLAS_ACTUALES) expect(foto.filas[t]).toEqual([]);
  });

  it("funciona con una base dañada (le falta una tabla): después la base está completa y vacía", async () => {
    const nombre = nombreUnico();
    await crearBaseDanada(nombre);
    const r = repo(nombre);
    expect(await r.listarPerfiles()).toEqual({ ok: false, error: "base_danada" });

    expect(await r.reiniciarDatos()).toEqual({ ok: true, valor: undefined });
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
    const foto = await fotografiar(nombre);
    expect(foto.version).toBe(VERSION_NATIVA_ACTUAL);
    expect(foto.tablas).toEqual([...TABLAS_ACTUALES].sort());
    expect(foto.filas.perfiles).toEqual([]);
  });

  it("funciona con una base de una versión más nueva: queda una base de esta versión, vacía", async () => {
    const nombre = nombreUnico();
    await crearBaseFutura(nombre);
    const r = repo(nombre);
    expect(await r.listarPerfiles()).toEqual({ ok: false, error: "version_desconocida" });

    expect((await r.reiniciarDatos()).ok).toBe(true);
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
    const foto = await fotografiar(nombre);
    expect(foto.version).toBe(VERSION_NATIVA_ACTUAL);
    expect(foto.tablas).not.toContain("tabla_futura");
  });

  it("si la base no existe todavía, reiniciar no falla", async () => {
    const r = repo(nombreUnico());
    expect((await r.reiniciarDatos()).ok).toBe(true);
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
  });

  it("después de reiniciar con éxito, importar el respaldo deja los perfiles completos", async () => {
    // El camino «Recuperar desde un respaldo»: base dañada → reiniciar → importar todo.
    const nombre = nombreUnico();
    await crearBaseDanada(nombre);
    const r = repo(nombre);
    expect((await r.listarPerfiles()).ok).toBe(false);
    expect((await r.reiniciarDatos()).ok).toBe(true);
    expect(await r.importarRespaldo(informeDe("f1", "Ana"), { f1: "importar" })).toEqual({
      ok: true,
      valor: [{ apodo: "Ana", como: "nuevo" }],
    });
    const foto = await fotografiar(nombre);
    expect(foto.filas.perfiles).toHaveLength(1);
    expect(foto.filas.progreso_leccion).toHaveLength(1);
    expect(foto.filas.sesiones).toHaveLength(1);
    expect(foto.filas.respuestas).toHaveLength(1);
    expect(foto.filas.medallas_perfil).toHaveLength(1);
    expect(foto.filas.resultados_juego).toHaveLength(1);
  });

  it("nunca lanza: si el navegador no deja usar IndexedDB devuelve un error", async () => {
    const r = repo(nombreUnico());
    const negado = () => {
      throw new DOMException("acceso denegado", "SecurityError");
    };
    vi.spyOn(indexedDB, "open").mockImplementation(negado);
    vi.spyOn(indexedDB, "deleteDatabase").mockImplementation(negado);
    const res = await r.reiniciarDatos();
    expect(res.ok).toBe(false);
  });

  it("otra conexión que cierra sola al pedírselo (como hace Dexie en otra pestaña) no impide borrar", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await crear(r, "Ana");
    const otra = await abrirNativa(nombre);
    otra.onversionchange = () => otra.close();
    expect((await r.reiniciarDatos()).ok).toBe(true);
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
  });
});

describe("reiniciarDatos: otra conexión que no cede", () => {
  it(
    "devuelve «bloqueado» en un tiempo corto y no borra nada",
    async () => {
      const nombre = nombreUnico();
      const r = repo(nombre);
      await crear(r, "Ana");
      await crear(r, "Beto");
      r.cerrar();
      const antes = await fotografiar(nombre);

      const ajena = await abrirNativa(nombre); // sin onversionchange: nunca cierra
      try {
        expect(await r.reiniciarDatos()).toEqual({ ok: false, error: "bloqueado" });
        // Con la ajena todavía abierta se lee POR ELLA: una apertura nueva quedaría en cola detrás
        // de la petición de sondeo pendiente (IndexedDB atiende open/delete en orden).
        expect(ajena.version).toBe(antes.version);
        expect([...ajena.objectStoreNames].sort()).toEqual(antes.tablas);
        const perfiles = await new Promise<unknown[]>((ok, mal) => {
          const g = ajena.transaction("perfiles").objectStore("perfiles").getAll();
          g.onsuccess = () => ok(g.result);
          g.onerror = () => mal(g.error);
        });
        expect(perfiles).toEqual(antes.filas.perfiles);
      } finally {
        ajena.close();
      }
      // Cerrada la ajena, la base sigue idéntica.
      expect(await fotografiar(nombre)).toEqual(antes);
    },
    ESPERA_BLOQUEO,
  );

  it(
    "«sin cambios» de verdad: cuando la otra conexión se cierra después, el borrado no ocurre solo",
    async () => {
      // Si el pedido de borrado quedara pendiente, se ejecutaría al cerrarse la otra pestaña,
      // después de haberle dicho a la persona que no se cambió nada.
      const nombre = nombreUnico();
      const r = repo(nombre);
      await crear(r, "Ana");
      r.cerrar();
      const antes = await fotografiar(nombre);

      const ajena = await abrirNativa(nombre);
      expect(await r.reiniciarDatos()).toEqual({ ok: false, error: "bloqueado" });
      ajena.close();

      // Una apertura nueva queda en la cola DESPUÉS de cualquier pedido pendiente.
      expect(await fotografiar(nombre)).toEqual(antes);
    },
    ESPERA_BLOQUEO,
  );

  it(
    "tras «bloqueado», el repositorio sigue sirviendo y se puede reintentar con éxito",
    async () => {
      const nombre = nombreUnico();
      const r = repo(nombre);
      await crear(r, "Ana");
      const ajena = await abrirNativa(nombre);
      expect(await r.reiniciarDatos()).toEqual({ ok: false, error: "bloqueado" });
      ajena.close();
      expect((await r.reiniciarDatos()).ok).toBe(true);
      expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
    },
    ESPERA_BLOQUEO,
  );
});

describe("al abrir, una base que no se puede abrir queda idéntica", () => {
  it("base dañada: listarPerfiles da base_danada y no cambia filas, tablas ni versión", async () => {
    const nombre = nombreUnico();
    await crearBaseDanada(nombre);
    const antes = await fotografiar(nombre);
    const r = repo(nombre);
    expect(await r.listarPerfiles()).toEqual({ ok: false, error: "base_danada" });
    expect(await r.listarPerfiles()).toEqual({ ok: false, error: "base_danada" }); // reintentar
    r.cerrar();
    const despues = await fotografiar(nombre);
    expect(despues).toEqual(antes);
    expect(despues.version).toBe(VERSION_NATIVA_V1);
    expect(despues.tablas).toEqual(["perfiles", "sesiones"]);
  });

  it("versión más nueva: listarPerfiles da version_desconocida y no cambia filas, tablas ni versión", async () => {
    const nombre = nombreUnico();
    await crearBaseFutura(nombre);
    const antes = await fotografiar(nombre);
    const r = repo(nombre);
    expect(await r.listarPerfiles()).toEqual({ ok: false, error: "version_desconocida" });
    expect(await r.listarPerfiles()).toEqual({ ok: false, error: "version_desconocida" });
    r.cerrar();
    const despues = await fotografiar(nombre);
    expect(despues).toEqual(antes);
    expect(despues.version).toBe(VERSION_FUTURA);
  });
});

describe("cuota llena (QuotaExceededError, también envuelto por Dexie)", () => {
  it("crearPerfil devuelve cuota_llena y no crea nada", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    simularCuotaLlena();
    expect(await r.crearPerfil({ apodo: "Edson", avatar: "zorro" })).toEqual({
      ok: false,
      error: "cuota_llena",
    });
    vi.restoreAllMocks();
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [ana] });
  });

  it("importarRespaldo devuelve cuota_llena y la base queda como estaba", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await crear(r, "Carla");
    const antes = await fotografiar(nombre);
    simularCuotaLlena();
    expect(await r.importarRespaldo(informeDe("f1", "Ana"), { f1: "importar" })).toEqual({
      ok: false,
      error: "cuota_llena",
    });
    vi.restoreAllMocks();
    expect(await fotografiar(nombre)).toEqual(antes);
  });

  it("marcarRespaldo devuelve cuota_llena, no lanza y no cambia la fecha del último respaldo", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    simularCuotaLlena();
    expect(await r.marcarRespaldo([ana.id], "2026-12-07T15:30:00.000Z")).toEqual({
      ok: false,
      error: "cuota_llena",
    });
    vi.restoreAllMocks();
    const leido = await r.obtenerPerfil(ana.id);
    expect(leido.ok && leido.valor?.ultimo_respaldo).toBeNull();
  });

  it("una transacción abortada por cuota (error que llega envuelto) también da cuota_llena", async () => {
    // La escritura se acepta pero la transacción falla al confirmar, como en un disco lleno real.
    const r = repo(nombreUnico());
    expect((await r.listarPerfiles()).ok).toBe(true);
    const original = IDBObjectStore.prototype.add;
    vi.spyOn(IDBObjectStore.prototype, "add").mockImplementation(function (
      this: IDBObjectStore,
      ...args: Parameters<IDBObjectStore["add"]>
    ) {
      const req = original.apply(this, args);
      const tx = this.transaction;
      // Cuando la escritura ya se aceptó, la transacción falla al confirmar (sin espacio).
      req.addEventListener("success", () => {
        Object.defineProperty(tx, "error", {
          configurable: true,
          get: () => new DOMException("sin espacio", "QuotaExceededError"),
          set: () => {},
        });
        tx.abort();
      });
      return req;
    });
    const res = await r.crearPerfil({ apodo: "Edson", avatar: "zorro" });
    expect(res).toEqual({ ok: false, error: "cuota_llena" });
    vi.restoreAllMocks();
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
  });
});
