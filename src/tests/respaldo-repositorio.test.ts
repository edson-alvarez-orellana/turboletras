// @QA Bolt 010: leerParaRespaldo (solo lectura) y marcarRespaldo sobre IndexedDB simulada.
import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Perfil, RepositorioProgreso } from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { crearRepositorio } from "../datos/repositorio";

type Repo = RepositorioProgreso & { cerrar(): void };

let n = 0;
const nombreUnico = () => `resp-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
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
function base(nombreBase: string) {
  const db = abrirBase(nombreBase);
  cierres.push(() => db.close());
  return db;
}
async function crear(r: Repo, apodo: string): Promise<Perfil> {
  const res = await r.crearPerfil({ apodo, avatar: "zorro" });
  if (!res.ok) throw new Error(`no se pudo crear ${apodo}: ${res.error}`);
  return res.valor;
}
async function sembrar(nombre: string, perfilId: string) {
  const db = base(nombre);
  await db.table("progreso_leccion").bulkAdd([
    { perfil_id: perfilId, leccion_id: "u1l1" },
    { perfil_id: perfilId, leccion_id: "u1l2" },
  ]);
  await db.table("sesiones").bulkAdd([
    { id: `${perfilId}-s1`, perfil_id: perfilId },
    { id: `${perfilId}-s2`, perfil_id: perfilId },
  ]);
  await db.table("respuestas").bulkAdd([
    { id: `${perfilId}-r1`, sesion_id: `${perfilId}-s1` },
    { id: `${perfilId}-r2`, sesion_id: `${perfilId}-s1` },
    { id: `${perfilId}-r3`, sesion_id: `${perfilId}-s2` },
  ]);
  await db.table("medallas_perfil").bulkAdd([
    { perfil_id: perfilId, medalla_id: "m1" },
    { perfil_id: perfilId, medalla_id: "m2" },
  ]);
  // Bolt 024 (D-44): los resultados de los juegos también van al respaldo.
  await db
    .table("resultados_juego")
    .bulkAdd([{ id: `${perfilId}-j1`, perfil_id: perfilId, juego: "dedo_y_lapiz", puntaje: 10 }]);
}
async function contarTodo(nombre: string) {
  const db = base(nombre);
  return {
    perfiles: await db.table("perfiles").toArray(),
    progreso_leccion: await db.table("progreso_leccion").count(),
    sesiones: await db.table("sesiones").count(),
    respuestas: await db.table("respuestas").count(),
    medallas_perfil: await db.table("medallas_perfil").count(),
  };
}

describe("leerParaRespaldo", () => {
  it("devuelve solo las filas del perfil pedido, con sus cuatro tablas de datos", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await sembrar(nombre, ana.id);
    await sembrar(nombre, beto.id);

    const res = await r.leerParaRespaldo([ana.id]);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.valor).toHaveLength(1);
    const reg = res.valor[0];
    if (!reg) throw new Error("falta el registro del perfil");
    expect(reg.perfil.id).toBe(ana.id);
    expect(reg.perfil.apodo).toBe("Ana");
    expect(reg.progreso_leccion).toHaveLength(2);
    expect(reg.sesiones).toHaveLength(2);
    expect(reg.respuestas).toHaveLength(3);
    expect(reg.medallas_perfil).toHaveLength(2);
    expect(reg.resultados_juego).toHaveLength(1);
    const filas = [
      ...reg.progreso_leccion,
      ...reg.sesiones,
      ...reg.medallas_perfil,
      ...reg.resultados_juego,
    ] as {
      perfil_id: string;
    }[];
    expect(filas.every((f) => f.perfil_id === ana.id)).toBe(true);
    expect(
      (reg.respuestas as { sesion_id: string }[]).every((x) => x.sesion_id.startsWith(ana.id)),
    ).toBe(true);
  });

  it("el perfil devuelto no trae el campo interno apodo_normalizado", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const res = await r.leerParaRespaldo([ana.id]);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const perfil = res.valor[0]?.perfil;
    expect(perfil && "apodo_normalizado" in perfil).toBe(false);
    expect(perfil).toEqual(ana);
  });

  it("varios ids: un registro por perfil, cada uno solo con lo suyo", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await sembrar(nombre, ana.id);
    const res = await r.leerParaRespaldo([ana.id, beto.id]);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const porId = new Map(res.valor.map((x) => [x.perfil.id, x]));
    expect(porId.get(ana.id)?.sesiones).toHaveLength(2);
    expect(porId.get(beto.id)?.sesiones).toEqual([]);
    expect(porId.get(beto.id)?.respuestas).toEqual([]);
  });

  it("perfil recien creado, sin sesiones: devuelve el perfil con las listas vacias", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const res = await r.leerParaRespaldo([ana.id]);
    expect(res).toEqual({
      ok: true,
      valor: [
        {
          perfil: ana,
          progreso_leccion: [],
          sesiones: [],
          respuestas: [],
          medallas_perfil: [],
          resultados_juego: [],
        },
      ],
    });
  });

  it("ocho perfiles a la vez", async () => {
    const r = repo(nombreUnico());
    const ids: string[] = [];
    for (let i = 0; i < 8; i++) ids.push((await crear(r, `Perfil${i}`)).id);
    const res = await r.leerParaRespaldo(ids);
    expect(res.ok && res.valor.length).toBe(8);
  });

  it("perfil inexistente: no lanza; o error perfil_inexistente o simplemente no lo incluye", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const res = await r.leerParaRespaldo([ana.id, "no-existe"]);
    if (res.ok) {
      expect(res.valor.map((x) => x.perfil.id)).toEqual([ana.id]);
    } else {
      expect(res.error).toBe("perfil_inexistente");
    }
    const solo = await r.leerParaRespaldo(["no-existe"]);
    if (solo.ok) expect(solo.valor).toEqual([]);
    else expect(solo.error).toBe("perfil_inexistente");
  });

  it("no escribe nada: ni filas nuevas ni ultimo_respaldo", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrar(nombre, ana.id);
    const antes = await contarTodo(nombre);
    await r.leerParaRespaldo([ana.id]);
    expect(await contarTodo(nombre)).toEqual(antes);
    expect(antes.perfiles[0]?.ultimo_respaldo).toBeNull();
  });

  it("no usa ninguna transaccion de escritura", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const espia = vi.spyOn(Dexie.prototype, "transaction");
    const res = await r.leerParaRespaldo([ana.id]);
    expect(res.ok).toBe(true);
    expect(espia).toHaveBeenCalled();
    for (const llamada of espia.mock.calls) {
      expect(["r", "readonly"]).toContain(llamada[0]);
    }
  });

  it("sin IndexedDB: devuelve no_disponible y no lanza", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    const res = await repo(nombreUnico()).leerParaRespaldo(["x"]);
    expect(res).toEqual({ ok: false, error: "no_disponible" });
  });
});

describe("marcarRespaldo", () => {
  it("marca ultimo_respaldo solo en los perfiles indicados", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    const carla = await crear(r, "Carla");
    const cuando = "2026-12-07T15:30:00.000Z";
    expect(await r.marcarRespaldo([ana.id, carla.id], cuando)).toEqual({
      ok: true,
      valor: undefined,
    });

    const lista = await r.listarPerfiles();
    expect(lista.ok).toBe(true);
    if (!lista.ok) return;
    const por = Object.fromEntries(lista.valor.map((p) => [p.apodo, p.ultimo_respaldo]));
    expect(por).toEqual({ Ana: cuando, Beto: null, Carla: cuando });
    // El resto del perfil no cambia.
    const antes = { ana, beto };
    const ahoraAna = lista.valor.find((p) => p.id === ana.id);
    expect(ahoraAna).toEqual({ ...antes.ana, ultimo_respaldo: cuando });
    expect(lista.valor.find((p) => p.id === beto.id)).toEqual(beto);
  });

  it("no toca las demas tablas ni crea filas", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrar(nombre, ana.id);
    const antes = await contarTodo(nombre);
    await r.marcarRespaldo([ana.id], "2026-12-07T15:30:00.000Z");
    const despues = await contarTodo(nombre);
    expect({ ...despues, perfiles: despues.perfiles.length }).toEqual({
      ...antes,
      perfiles: antes.perfiles.length,
    });
  });

  it("un perfil borrado entre medio no rompe: marca a los demas y no devuelve error", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await r.borrarPerfil(ana.id);
    const cuando = "2026-12-07T15:30:00.000Z";
    const res = await r.marcarRespaldo([ana.id, beto.id], cuando);
    expect(res.ok).toBe(true);
    const lista = await r.listarPerfiles();
    expect(lista.ok && lista.valor.map((p) => [p.apodo, p.ultimo_respaldo])).toEqual([
      ["Beto", cuando],
    ]);
  });

  it("solo ids inexistentes: no lanza y no crea nada", async () => {
    const r = repo(nombreUnico());
    const res = await r.marcarRespaldo(["fantasma"], "2026-12-07T15:30:00.000Z");
    if (!res.ok) expect(res.error).toBe("perfil_inexistente");
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
  });

  it("una marca posterior reemplaza a la anterior", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await r.marcarRespaldo([ana.id], "2026-12-07T15:30:00.000Z");
    await r.marcarRespaldo([ana.id], "2026-12-08T09:00:00.000Z");
    const p = await r.obtenerPerfil(ana.id);
    expect(p.ok && p.valor?.ultimo_respaldo).toBe("2026-12-08T09:00:00.000Z");
  });

  it("sin IndexedDB: devuelve no_disponible y no lanza", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    const res = await repo(nombreUnico()).marcarRespaldo(["x"], "2026-12-07T15:30:00.000Z");
    expect(res).toEqual({ ok: false, error: "no_disponible" });
  });
});
