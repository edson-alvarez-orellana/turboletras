// @QA Bolt 024, historia 3 (D-44): subida de la base de la versión 1 a la 2.
// Skill esquema-datos-local: se crea una base v1 REAL (el mismo esquema de Dexie que publicó la
// versión 1, con datos en todas sus tablas), se abre con el código nuevo y se comprueba que no se
// pierde ni cambia ninguna fila y que aparece `resultados_juego` vacía. Además:
//   - una base de versión mayor que 2 sigue dando `version_desconocida` y no se toca;
//   - una base v2 sin `resultados_juego` es `base_danada` y no se toca;
//   - una base v1 con sus cinco tablas NO es dañada (le falta resultados_juego porque es v1).
// La comprobación previa con la API nativa (`baseExistente`) debe mirar las tablas QUE CORRESPONDEN
// a la versión encontrada: v1 (nativa 10) → las cinco de v1; v2 (nativa 20) → las seis.
import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { VERSION_ESQUEMA } from "../datos/contratos";
import { crearRepositorio, type Repositorio } from "../datos/repositorio";

let n = 0;
const nombreUnico = () => `mig-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
const cierres: (() => void)[] = [];
afterEach(() => {
  for (const c of cierres.splice(0)) c();
});
function repo(nombreBase: string): Repositorio {
  const r = crearRepositorio({ nombreBase });
  cierres.push(() => r.cerrar());
  return r;
}

const TABLAS_V1 = ["perfiles", "progreso_leccion", "sesiones", "respuestas", "medallas_perfil"];
const TABLAS_V2 = [...TABLAS_V1, "resultados_juego"].sort();

/** El esquema de Dexie tal como se publicó en la versión 1 (src/datos/esquema.ts antes de D-44). */
class BaseV1 extends Dexie {
  constructor(nombre: string) {
    super(nombre);
    this.version(1).stores({
      perfiles: "id, apodo_normalizado, creado_en",
      progreso_leccion: "[perfil_id+leccion_id]",
      sesiones: "id, perfil_id",
      respuestas: "id, sesion_id",
      medallas_perfil: "[perfil_id+medalla_id]",
    });
  }
}

/** Un perfil como lo guardaba la versión 1 (sin meta_cumplida_dia). */
function perfilV1(id: string, apodo: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    apodo,
    apodo_normalizado: apodo.toLowerCase(),
    avatar: "gato",
    genero_preferido: "aventura",
    xp_total: 135,
    racha_actual: 3,
    racha_maxima: 6,
    ultima_actividad: "2027-01-03",
    gracia_usada_semana: "2026-W53",
    meta_diaria_min: 10,
    tamano_letra: "grande",
    tema: "oscuro",
    creado_en: "2026-12-01T10:00:00.000Z",
    ultimo_respaldo: "2027-01-02T10:00:00.000Z",
    recordatorio_respaldo: false,
    ...extra,
  };
}

/** Crea la base v1 con datos en las cinco tablas (dos perfiles) y la cierra. */
async function crearBaseV1(nombre: string) {
  const db = new BaseV1(nombre);
  await db.open();
  await db
    .table("perfiles")
    .bulkAdd([
      perfilV1("p1", "Ana"),
      perfilV1("p2", "Beto", { xp_total: 0, racha_actual: 0, ultima_actividad: null }),
    ]);
  await db.table("progreso_leccion").bulkAdd([
    {
      perfil_id: "p1",
      leccion_id: "u0-l1",
      estado: "completada",
      mejor_comprension: 80,
      intentos: 1,
      completada_en: "2026-12-02T10:00:00.000Z",
    },
    {
      perfil_id: "p1",
      leccion_id: "u1-l1",
      estado: "en_curso",
      mejor_comprension: null,
      intentos: 2,
      completada_en: null,
    },
  ]);
  await db.table("sesiones").bulkAdd([
    {
      id: "s1",
      perfil_id: "p1",
      texto_id: "test-inicial",
      leccion_id: "u0-l1",
      palabras: 372,
      tiempo_ms: 120_000,
      ppm: 186,
      comprension_pct: 80,
      ppm_efectiva: 148.8,
      modo: "libre",
      tamano_salto: null,
      palabras_por_grupo_media: null,
      con_guia: false,
      ppm_configurada: null,
      es_test: true,
      fiable: true,
      creado_en: "2026-12-02T10:00:00.000Z",
    },
  ]);
  await db.table("respuestas").bulkAdd([
    { id: "r1", sesion_id: "s1", pregunta_id: "q1", opcion_elegida: 1, correcta: true },
    { id: "r2", sesion_id: "s1", pregunta_id: "q2", opcion_elegida: 0, correcta: false },
  ]);
  await db
    .table("medallas_perfil")
    .bulkAdd([{ perfil_id: "p1", medalla_id: "m1", obtenida_en: "2026-12-02T10:00:00.000Z" }]);
  db.close();
}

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
  version: number;
  tablas: string[];
  filas: Record<string, unknown[]>;
  indices: Record<string, string[]>;
};
/** Foto completa con la API nativa: versión, tablas, índices y filas. */
async function fotografiar(nombre: string): Promise<Foto> {
  const db = await abrirNativa(nombre);
  const tablas = [...db.objectStoreNames].sort();
  const filas: Record<string, unknown[]> = {};
  const indices: Record<string, string[]> = {};
  for (const t of tablas) {
    const almacen = db.transaction(t).objectStore(t);
    indices[t] = [...almacen.indexNames].sort();
    filas[t] = await new Promise<unknown[]>((ok, mal) => {
      const g = almacen.getAll();
      g.onsuccess = () => ok(g.result);
      g.onerror = () => mal(g.error);
    });
  }
  const version = db.version;
  db.close();
  return { version, tablas, filas, indices };
}

describe("migración v1 → v2", () => {
  it("VERSION_ESQUEMA es 2", () => {
    expect(VERSION_ESQUEMA).toBe(2);
  });

  it("abre una base v1 real: todas las filas quedan idénticas y aparece resultados_juego vacía", async () => {
    const nombre = nombreUnico();
    await crearBaseV1(nombre);
    const antes = await fotografiar(nombre);
    expect(antes.version).toBe(10);
    expect(antes.tablas).toEqual([...TABLAS_V1].sort());

    const r = repo(nombre);
    const lista = await r.listarPerfiles();
    expect(lista.ok).toBe(true);
    r.cerrar();

    const despues = await fotografiar(nombre);
    expect(despues.version).toBe(20);
    expect(despues.tablas).toEqual(TABLAS_V2);
    for (const t of TABLAS_V1) {
      expect(despues.filas[t], `filas de ${t}`).toEqual(antes.filas[t]);
      expect(despues.indices[t], `índices de ${t}`).toEqual(antes.indices[t]);
    }
    expect(despues.filas.resultados_juego).toEqual([]);
    expect(despues.indices.resultados_juego).toContain("perfil_id");
  });

  it("después de subir, el repositorio lee los datos viejos tal cual (meta_cumplida_dia null)", async () => {
    const nombre = nombreUnico();
    await crearBaseV1(nombre);
    const r = repo(nombre);
    const lista = await r.listarPerfiles();
    if (!lista.ok) throw new Error(lista.error);
    const { apodo_normalizado: _a, ...ana } = perfilV1("p1", "Ana");
    const { apodo_normalizado: _b, ...beto } = perfilV1("p2", "Beto", {
      xp_total: 0,
      racha_actual: 0,
      ultima_actividad: null,
    });
    expect(lista.valor).toEqual([
      // Bolt 027: las filas viejas no tienen `sonidos`; se leen apagados.
      { ...ana, meta_cumplida_dia: null, sonidos: false },
      { ...beto, meta_cumplida_dia: null, sonidos: false },
    ]);
    const progreso = await r.obtenerProgreso("p1");
    expect(progreso.ok && progreso.valor.map((p) => [p.leccion_id, p.estado])).toEqual([
      ["u0-l1", "completada"],
      ["u1-l1", "en_curso"],
    ]);
    const respaldo = await r.leerParaRespaldo(["p1"]);
    if (!respaldo.ok) throw new Error(respaldo.error);
    expect(respaldo.valor[0]).toMatchObject({
      sesiones: [expect.objectContaining({ id: "s1" })],
      resultados_juego: [],
    });
    expect(respaldo.valor[0]?.respuestas).toHaveLength(2);
    expect(respaldo.valor[0]?.medallas_perfil).toHaveLength(1);
  });

  it("después de subir se pueden guardar juegos en un perfil migrado", async () => {
    const nombre = nombreUnico();
    await crearBaseV1(nombre);
    const r = repo(nombre);
    const res = await r.guardarJuego("p1", {
      leccion_id: "u1-l2",
      juego: "dedo_y_lapiz",
      puntaje: 9,
      total: null,
      duracion_ms: 120_000,
      creado_en: "2027-01-04T12:00:00.000Z",
    });
    expect(res.ok).toBe(true);
    r.cerrar();
    const foto = await fotografiar(nombre);
    expect(foto.filas.resultados_juego).toHaveLength(1);
  });

  it("una base v1 vacía (sin perfiles) también sube sin problemas", async () => {
    const nombre = nombreUnico();
    const db = new BaseV1(nombre);
    await db.open();
    db.close();
    const r = repo(nombre);
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
    r.cerrar();
    expect((await fotografiar(nombre)).version).toBe(20);
  });

  it("la base v1 abierta en otra pestaña (Dexie v1) cede y la subida termina", async () => {
    const nombre = nombreUnico();
    await crearBaseV1(nombre);
    const vieja = new BaseV1(nombre);
    await vieja.open();
    cierres.push(() => vieja.close());
    const r = repo(nombre);
    const lista = await r.listarPerfiles();
    expect(lista.ok && lista.valor.map((p) => p.apodo)).toEqual(["Ana", "Beto"]);
    // Dexie cierra la conexión vieja al recibir el aviso de cambio de versión.
    expect(vieja.isOpen()).toBe(false);
  }, 20_000);

  it("reabrir una base ya subida a v2 no cambia nada", async () => {
    const nombre = nombreUnico();
    await crearBaseV1(nombre);
    const r = repo(nombre);
    await r.listarPerfiles();
    r.cerrar();
    const una = await fotografiar(nombre);
    const otra = repo(nombre);
    await otra.listarPerfiles();
    otra.cerrar();
    expect(await fotografiar(nombre)).toEqual(una);
  });
});

describe("bases que no se pueden abrir (se detectan antes de que Dexie las toque)", () => {
  it("una base de la versión 3 (nativa 30): version_desconocida y queda idéntica", async () => {
    const nombre = nombreUnico();
    const db = await abrirNativa(nombre, 30, (d) => {
      for (const t of [...TABLAS_V2, "tabla_de_la_v3"]) {
        const almacen = d.createObjectStore(t, { keyPath: "id" });
        if (t === "perfiles") almacen.add({ id: "p1", apodo: "Futuro" });
      }
    });
    db.close();
    const antes = await fotografiar(nombre);
    const r = repo(nombre);
    expect(await r.listarPerfiles()).toEqual({ ok: false, error: "version_desconocida" });
    expect(await r.obtenerHoy("p1")).toEqual({ ok: false, error: "version_desconocida" });
    r.cerrar();
    expect(await fotografiar(nombre)).toEqual(antes);
  });

  it("una base v2 (nativa 20) sin resultados_juego: base_danada y queda idéntica", async () => {
    const nombre = nombreUnico();
    const db = await abrirNativa(nombre, 20, (d) => {
      const perfiles = d.createObjectStore("perfiles", { keyPath: "id" });
      perfiles.createIndex("apodo_normalizado", "apodo_normalizado");
      perfiles.createIndex("creado_en", "creado_en");
      perfiles.add(perfilV1("p1", "Ana"));
      d.createObjectStore("progreso_leccion", { keyPath: ["perfil_id", "leccion_id"] });
      d.createObjectStore("sesiones", { keyPath: "id" }).createIndex("perfil_id", "perfil_id");
      d.createObjectStore("respuestas", { keyPath: "id" }).createIndex("sesion_id", "sesion_id");
      d.createObjectStore("medallas_perfil", { keyPath: ["perfil_id", "medalla_id"] });
    });
    db.close();
    const antes = await fotografiar(nombre);
    const r = repo(nombre);
    expect(await r.listarPerfiles()).toEqual({ ok: false, error: "base_danada" });
    expect(
      await r.guardarJuego("p1", {
        leccion_id: "u1-l2",
        juego: "dedo_y_lapiz",
        puntaje: 1,
        total: null,
        duracion_ms: 1000,
        creado_en: "2027-01-04T12:00:00.000Z",
      }),
    ).toEqual({ ok: false, error: "base_danada" });
    r.cerrar();
    expect(await fotografiar(nombre)).toEqual(antes);
  });

  it("una base v1 a la que le falta una tabla de v1: sigue siendo base_danada y no se sube", async () => {
    const nombre = nombreUnico();
    const db = await abrirNativa(nombre, 10, (d) => {
      const perfiles = d.createObjectStore("perfiles", { keyPath: "id" });
      perfiles.createIndex("apodo_normalizado", "apodo_normalizado");
      perfiles.createIndex("creado_en", "creado_en");
      d.createObjectStore("sesiones", { keyPath: "id" }).createIndex("perfil_id", "perfil_id");
    });
    db.close();
    const antes = await fotografiar(nombre);
    const r = repo(nombre);
    expect(await r.listarPerfiles()).toEqual({ ok: false, error: "base_danada" });
    r.cerrar();
    const despues = await fotografiar(nombre);
    expect(despues).toEqual(antes);
    expect(despues.version).toBe(10);
  });
});
