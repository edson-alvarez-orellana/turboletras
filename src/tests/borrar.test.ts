// @QA Bolt 009: borrarPerfil borra el perfil y todas sus filas en una sola transaccion.
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Perfil, RepositorioProgreso } from "../datos/contratos";
import { MAX_PERFILES } from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { crearRepositorio } from "../datos/repositorio";

type Repo = RepositorioProgreso & { cerrar(): void };

let n = 0;
const nombreUnico = () => `borrar-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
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

/** Siembra filas en las cinco tablas para un perfil (2 por tabla, y respuestas ligadas a sus sesiones). */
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
  // Bolt 024 (D-44): la sexta tabla.
  await db.table("resultados_juego").bulkAdd([
    { id: `${perfilId}-j1`, perfil_id: perfilId, juego: "dedo_y_lapiz", puntaje: 10 },
    { id: `${perfilId}-j2`, perfil_id: perfilId, juego: "encuentra_renglon", puntaje: 6 },
  ]);
}

async function contar(nombre: string) {
  const db = base(nombre);
  return {
    perfiles: await db.table("perfiles").count(),
    progreso: await db.table("progreso_leccion").count(),
    sesiones: await db.table("sesiones").count(),
    respuestas: await db.table("respuestas").count(),
    medallas: await db.table("medallas_perfil").count(),
    juegos: await db.table("resultados_juego").count(),
  };
}

describe("borrarPerfil", () => {
  it("elimina el perfil y sus filas en las cinco tablas, sin tocar a los otros perfiles", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const a = await crear(r, "Ana");
    const b = await crear(r, "Beto");
    await sembrar(nombre, a.id);
    await sembrar(nombre, b.id);
    expect(await contar(nombre)).toEqual({
      perfiles: 2,
      progreso: 4,
      sesiones: 4,
      respuestas: 6,
      medallas: 4,
      juegos: 4,
    });

    expect(await r.borrarPerfil(a.id)).toEqual({ ok: true, valor: undefined });

    expect(await contar(nombre)).toEqual({
      perfiles: 1,
      progreso: 2,
      sesiones: 2,
      respuestas: 3,
      medallas: 2,
      juegos: 2,
    });
    const db = base(nombre);
    expect(await db.table("perfiles").get(a.id)).toBeUndefined();
    expect(await db.table("sesiones").where("perfil_id").equals(a.id).count()).toBe(0);
    expect(await db.table("respuestas").where("sesion_id").startsWith(a.id).count()).toBe(0);
    // El otro perfil queda exactamente igual.
    expect(await r.obtenerPerfil(b.id)).toEqual({ ok: true, valor: b });
    expect(await db.table("sesiones").where("perfil_id").equals(b.id).count()).toBe(2);
    expect(await db.table("respuestas").where("sesion_id").startsWith(b.id).count()).toBe(3);
    expect(await db.table("progreso_leccion").where("perfil_id").equals(b.id).count()).toBe(2);
    expect(await db.table("medallas_perfil").where("perfil_id").equals(b.id).count()).toBe(2);
    expect(await db.table("resultados_juego").where("perfil_id").equals(a.id).count()).toBe(0);
    expect(await db.table("resultados_juego").where("perfil_id").equals(b.id).count()).toBe(2);
  });

  it("borra un perfil sin datos asociados", async () => {
    const r = repo(nombreUnico());
    const a = await crear(r, "Ana");
    expect(await r.borrarPerfil(a.id)).toEqual({ ok: true, valor: undefined });
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
  });

  it("un id inexistente devuelve perfil_inexistente y no cambia nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const a = await crear(r, "Ana");
    await sembrar(nombre, a.id);
    const antes = await contar(nombre);
    expect(await r.borrarPerfil("no-existe")).toEqual({ ok: false, error: "perfil_inexistente" });
    expect(await contar(nombre)).toEqual(antes);
  });

  it("borrar dos veces seguidas no falla: la segunda devuelve perfil_inexistente", async () => {
    const r = repo(nombreUnico());
    const a = await crear(r, "Ana");
    expect((await r.borrarPerfil(a.id)).ok).toBe(true);
    expect(await r.borrarPerfil(a.id)).toEqual({ ok: false, error: "perfil_inexistente" });
  });

  it("dos borrados simultaneos del mismo perfil: uno ok y otro perfil_inexistente, sin lanzar", async () => {
    const r = repo(nombreUnico());
    const a = await crear(r, "Ana");
    const res = await Promise.all([r.borrarPerfil(a.id), r.borrarPerfil(a.id)]);
    expect(res.filter((x) => x.ok)).toHaveLength(1);
    expect(res.find((x) => !x.ok)).toEqual({ ok: false, error: "perfil_inexistente" });
  });

  it("borrar desde otra instancia (otra pestaña) deja a la primera con perfil_inexistente", async () => {
    const nombre = nombreUnico();
    const a = repo(nombre);
    const b = repo(nombre);
    const p = await crear(a, "Ana");
    expect((await b.borrarPerfil(p.id)).ok).toBe(true);
    expect(await a.obtenerPerfil(p.id)).toEqual({ ok: true, valor: null });
    expect(await a.borrarPerfil(p.id)).toEqual({ ok: false, error: "perfil_inexistente" });
    expect(await a.tieneProgreso(p.id)).toEqual({ ok: false, error: "perfil_inexistente" });
  });

  it("si la transaccion falla a la mitad, no se borra nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const a = await crear(r, "Ana");
    const b = await crear(r, "Beto");
    await sembrar(nombre, a.id);
    await sembrar(nombre, b.id);
    const antes = await contar(nombre);

    // Falla la segunda eliminacion de cualquier fila (de almacen o de cursor) dentro del borrado.
    let llamadas = 0;
    const fallar = () => {
      llamadas++;
      if (llamadas === 2) throw new DOMException("fallo simulado", "UnknownError");
    };
    const envolver = (proto: object, metodo: string) => {
      const objetivo = proto as Record<string, (...a: unknown[]) => unknown>;
      const original = objetivo[metodo] as (...a: unknown[]) => unknown;
      vi.spyOn(objetivo, metodo).mockImplementation(function (this: unknown, ...args: unknown[]) {
        fallar();
        return original.apply(this, args);
      });
    };
    envolver(IDBObjectStore.prototype, "delete");
    envolver(IDBCursor.prototype, "delete");
    envolver(IDBObjectStore.prototype, "clear");

    let res: Awaited<ReturnType<Repo["borrarPerfil"]>> | undefined;
    await expect(
      (async () => {
        res = await r.borrarPerfil(a.id);
      })(),
    ).resolves.toBeUndefined();
    expect(
      llamadas,
      "el borrado debe eliminar mas de una fila para poder fallar a la mitad",
    ).toBeGreaterThanOrEqual(2);
    expect(res?.ok).toBe(false);

    vi.restoreAllMocks();
    expect(await contar(nombre)).toEqual(antes);
    expect(await r.obtenerPerfil(a.id)).toEqual({ ok: true, valor: a });
  });

  it("tras borrar el perfil 8 de 8, crearPerfil vuelve a funcionar", async () => {
    const r = repo(nombreUnico());
    const creados: Perfil[] = [];
    for (let i = 1; i <= MAX_PERFILES; i++) creados.push(await crear(r, `Perfil${i}`));
    expect((await r.crearPerfil({ apodo: "Extra", avatar: "zorro" })).ok).toBe(false);
    const ultimo = creados[creados.length - 1] as Perfil;
    expect((await r.borrarPerfil(ultimo.id)).ok).toBe(true);
    const nuevo = await r.crearPerfil({ apodo: "Extra", avatar: "zorro" });
    expect(nuevo.ok).toBe(true);
    const lista = await r.listarPerfiles();
    expect(lista.ok && lista.valor).toHaveLength(8);
  });

  it("tras borrar un perfil, su apodo queda libre para crearlo de nuevo", async () => {
    const r = repo(nombreUnico());
    const a = await crear(r, "Ana");
    await r.borrarPerfil(a.id);
    const otra = await r.crearPerfil({ apodo: "ana", avatar: "gato" });
    expect(otra.ok).toBe(true);
    expect(otra.ok && otra.valor.id).not.toBe(a.id);
  });
});
