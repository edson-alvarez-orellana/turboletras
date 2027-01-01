// @QA Bolt 017, historia 2: obtenerProgreso y completarLeccion de RepositorioProgreso sobre
// IndexedDB simulada; el progreso entra en el respaldo, vuelve al importarlo y se borra con el perfil.
// Firmas (docs/bolts/017-ruta-y-progreso.md, sección 4):
//   obtenerProgreso(perfilId) -> Promise<Resultado<ProgresoLeccion[]>>
//   completarLeccion(perfilId, leccionId, { comprension: number | null, cuando: string })
//     -> Promise<Resultado<ProgresoLeccion>>
// Reglas: una sola transacción; estado "completada"; intentos + 1; mejor_comprension = la mayor
// entre la anterior y la nueva (null no cuenta); completada_en = la primera vez; perfil que no
// existe -> perfil_inexistente sin escribir nada.
// Ajuste tras la revisión del Bolt 017: también deja `perfil.ultima_actividad` en el día LOCAL de
// `cuando`, para «progreso sin respaldo» y «local más reciente» al importar.
// Bolt 023 (docs/bolts/023-xp-y-racha.md, sección 4): completarLeccion pasa a devolver
// Resultado<Premio> (Premio = { xp_ganado, xp_total, racha_actual, racha_subio, uso_gracia }) y, en
// la MISMA transacción, suma la XP (10 la primera vez que se completa; 0 si ya estaba completada:
// es una lección sin mini test) y actualiza la racha con el día local de `cuando`. La fila de
// progreso se lee con obtenerProgreso.
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CURSO } from "../contenido/curso";
import { estadoDeLaRuta } from "../curso/ruta";
import type { Perfil, Premio, ProgresoLeccion, RepositorioProgreso } from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { crearRepositorio } from "../datos/repositorio";
import { analizarRespaldo } from "../respaldo/analizar";
import { armarRespaldo } from "../respaldo/armar";
import { hayProgresoSinRespaldo } from "../respaldo/pendiente";

type Repo = RepositorioProgreso & { cerrar(): void };
type Fila = Record<string, unknown>;

const T1 = "2026-12-31T10:00:00.000Z";
const T2 = "2026-12-31T11:00:00.000Z";
const T3 = "2027-01-02T09:00:00.000Z";

let n = 0;
const nombreUnico = () => `prog-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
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
/** Completa la lección y devuelve su fila de progreso tal como quedó guardada. */
async function completar(
  r: Repo,
  perfilId: string,
  leccionId: string,
  comprension: number | null,
  cuando: string,
): Promise<ProgresoLeccion> {
  const res = await r.completarLeccion(perfilId, leccionId, { comprension, cuando });
  if (!res.ok) throw new Error(`no se pudo completar ${leccionId}: ${res.error}`);
  const leido = await r.obtenerProgreso(perfilId);
  if (!leido.ok) throw new Error(`no se pudo leer el progreso: ${leido.error}`);
  const fila = leido.valor.find((f) => f.leccion_id === leccionId);
  if (!fila) throw new Error(`no quedó la fila de ${leccionId}`);
  return fila;
}
async function progreso(r: Repo, perfilId: string): Promise<ProgresoLeccion[]> {
  const res = await r.obtenerProgreso(perfilId);
  if (!res.ok) throw new Error(`no se pudo leer el progreso: ${res.error}`);
  return [...res.valor].sort((a, b) => a.leccion_id.localeCompare(b.leccion_id));
}
/** El día local (AAAA-MM-DD, según el reloj del dispositivo) de una fecha ISO. */
function diaLocal(iso: string): string {
  const d = new Date(iso);
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}
const filasGuardadas = async (nombre: string) =>
  (await base(nombre).table("progreso_leccion").toArray()) as Fila[];

describe("obtenerProgreso", () => {
  it("perfil sin progreso: lista vacía", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    expect(await r.obtenerProgreso(ana.id)).toEqual({ ok: true, valor: [] });
  });

  it("devuelve solo las filas de ese perfil", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await completar(r, ana.id, "u0-l1", 80, T1);
    await completar(r, beto.id, "u0-l1", 60, T1);
    await completar(r, beto.id, "u0-l2", null, T2);
    const deAna = await progreso(r, ana.id);
    expect(deAna.map((f) => f.leccion_id)).toEqual(["u0-l1"]);
    expect(deAna.every((f) => f.perfil_id === ana.id)).toBe(true);
    expect((await progreso(r, beto.id)).map((f) => f.leccion_id)).toEqual(["u0-l1", "u0-l2"]);
  });

  it("un perfil que no existe no lanza: lista vacía o perfil_inexistente", async () => {
    const r = repo(nombreUnico());
    const res = await r.obtenerProgreso("no-existe");
    if (res.ok) expect(res.valor).toEqual([]);
    else expect(res.error).toBe("perfil_inexistente");
  });

  it("no escribe nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await r.obtenerProgreso(ana.id);
    expect(await filasGuardadas(nombre)).toEqual([]);
  });

  it("sin IndexedDB (navegador que no deja guardar): no_disponible y no lanza", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    expect(await repo(nombreUnico()).obtenerProgreso("x")).toEqual({
      ok: false,
      error: "no_disponible",
    });
  });
});

describe("completarLeccion: crea la fila", () => {
  it("primera vez: estado completada, 1 intento, la comprensión dada y la fecha", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const fila = await completar(r, ana.id, "u0-l1", 75, T1);
    expect(fila).toEqual({
      perfil_id: ana.id,
      leccion_id: "u0-l1",
      estado: "completada",
      mejor_comprension: 75,
      intentos: 1,
      completada_en: T1,
    });
    expect(await progreso(r, ana.id)).toEqual([fila]);
  });

  it("sin preguntas (comprensión null): mejor_comprension queda null", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const fila = await completar(r, ana.id, "u0-l2", null, T1);
    expect(fila.mejor_comprension).toBeNull();
    expect(fila.estado).toBe("completada");
    expect(fila.intentos).toBe(1);
  });

  it("comprensión 0 se guarda como 0 (no como null)", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    expect((await completar(r, ana.id, "u0-l1", 0, T1)).mejor_comprension).toBe(0);
  });
});

describe("completarLeccion: actualiza la fila", () => {
  it("cada vez suma un intento", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await completar(r, ana.id, "u0-l1", 50, T1);
    await completar(r, ana.id, "u0-l1", 60, T2);
    const tercera = await completar(r, ana.id, "u0-l1", 70, T3);
    expect(tercera.intentos).toBe(3);
    expect((await progreso(r, ana.id))[0]?.intentos).toBe(3);
  });

  it("guarda la mejor comprensión: sube si mejora, no baja si empeora", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await completar(r, ana.id, "u0-l1", 60, T1);
    expect((await completar(r, ana.id, "u0-l1", 90, T2)).mejor_comprension).toBe(90);
    expect((await completar(r, ana.id, "u0-l1", 40, T3)).mejor_comprension).toBe(90);
    expect((await progreso(r, ana.id))[0]?.mejor_comprension).toBe(90);
  });

  it("null no cuenta: ni borra la anterior ni impide guardar la siguiente", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await completar(r, ana.id, "u0-l1", 80, T1);
    expect((await completar(r, ana.id, "u0-l1", null, T2)).mejor_comprension).toBe(80);

    await completar(r, ana.id, "u0-l2", null, T1);
    expect((await completar(r, ana.id, "u0-l2", 30, T2)).mejor_comprension).toBe(30);
  });

  it("completada_en es la fecha de la PRIMERA vez y no cambia al repetir", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await completar(r, ana.id, "u0-l1", 50, T1);
    expect((await completar(r, ana.id, "u0-l1", 90, T3)).completada_en).toBe(T1);
    expect((await progreso(r, ana.id))[0]?.completada_en).toBe(T1);
  });

  it("una fila previa en_curso (sin completar) pasa a completada con la fecha de ahora", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await base(nombre).table("progreso_leccion").add({
      perfil_id: ana.id,
      leccion_id: "u0-l1",
      estado: "en_curso",
      mejor_comprension: 40,
      intentos: 2,
      completada_en: null,
    });
    const fila = await completar(r, ana.id, "u0-l1", 30, T2);
    expect(fila).toMatchObject({
      estado: "completada",
      intentos: 3,
      mejor_comprension: 40,
      completada_en: T2,
    });
  });

  it("una fila incompleta (llegada de un respaldo viejo, sin intentos ni comprensión) no rompe", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await base(nombre).table("progreso_leccion").add({ perfil_id: ana.id, leccion_id: "u0-l1" });
    const fila = await completar(r, ana.id, "u0-l1", 70, T1);
    expect(fila).toMatchObject({
      estado: "completada",
      intentos: 1,
      mejor_comprension: 70,
      completada_en: T1,
    });
  });

  it("completar una lección no toca las de otras lecciones ni las de otros perfiles", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    const a1 = await completar(r, ana.id, "u0-l1", 80, T1);
    const b1 = await completar(r, beto.id, "u0-l1", 50, T1);
    await completar(r, ana.id, "u0-l2", null, T2);
    await completar(r, ana.id, "u0-l1", 90, T3);
    expect(await progreso(r, beto.id)).toEqual([b1]);
    expect((await progreso(r, ana.id)).find((f) => f.leccion_id === "u0-l2")?.intentos).toBe(1);
    expect(a1.intentos).toBe(1);
    expect(await filasGuardadas(nombre)).toHaveLength(3);
  });

  it("no toca las demás tablas; ultima_actividad pasa al día local de `cuando` (Bolt 023: con XP y racha)", async () => {
    // Ajuste tras la revisión del Bolt 017: completarLeccion deja `ultima_actividad` en el día
    // LOCAL (AAAA-MM-DD, reloj del dispositivo) de `datos.cuando`, para los avisos de respaldo.
    // Bolt 023: la primera vez suma 10 XP y la racha empieza en 1.
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await completar(r, ana.id, "u0-l1", 80, T1);
    const db = base(nombre);
    expect(await db.table("perfiles").get(ana.id)).toMatchObject({
      xp_total: 10,
      racha_actual: 1,
      racha_maxima: 1,
      ultima_actividad: diaLocal(T1),
    });
    expect(await db.table("sesiones").count()).toBe(0);
    expect(await db.table("respuestas").count()).toBe(0);
    expect(await db.table("medallas_perfil").count()).toBe(0);
  });
});

describe("completarLeccion y el aviso de progreso sin respaldo", () => {
  it("con el día local, no con el día UTC: una hora cerca de medianoche cae en el día del dispositivo", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const cuando = "2027-01-05T03:30:00.000Z";
    await completar(r, ana.id, "u0-l1", 80, cuando);
    const p = await r.obtenerPerfil(ana.id);
    if (!p.ok || !p.valor) throw new Error("no se pudo leer el perfil");
    expect(p.valor.ultima_actividad).toBe(diaLocal(cuando));
    expect(p.valor.ultima_actividad).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("perfil ya respaldado: completar una lección otro día hace que hayProgresoSinRespaldo dé true", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    // Respaldado el 1 de enero (mediodía UTC, mismo día en cualquier zona de Sudamérica).
    expect((await r.marcarRespaldo([ana.id], "2027-01-01T12:00:00.000Z")).ok).toBe(true);
    const antes = await r.obtenerPerfil(ana.id);
    if (!antes.ok || !antes.valor) throw new Error("no se pudo leer el perfil");
    expect(hayProgresoSinRespaldo([antes.valor])).toBe(false);

    await completar(r, ana.id, "u0-l1", 80, "2027-01-03T12:00:00.000Z");
    const despues = await r.obtenerPerfil(ana.id);
    if (!despues.ok || !despues.valor) throw new Error("no se pudo leer el perfil");
    expect(despues.valor.ultima_actividad).toBe(diaLocal("2027-01-03T12:00:00.000Z"));
    expect(hayProgresoSinRespaldo([despues.valor])).toBe(true);
  });

  it("si completar falla (perfil inexistente), no toca la ultima_actividad de nadie", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await r.completarLeccion("no-existe", "u0-l1", { comprension: 80, cuando: T1 });
    expect(await base(nombre).table("perfiles").get(ana.id)).toMatchObject({
      ultima_actividad: null,
    });
  });
});

describe("completarLeccion: perfil inexistente y fallos", () => {
  it("perfil que no existe: perfil_inexistente y no escribe nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await crear(r, "Ana");
    const res = await r.completarLeccion("no-existe", "u0-l1", { comprension: 80, cuando: T1 });
    expect(res).toEqual({ ok: false, error: "perfil_inexistente" });
    expect(await filasGuardadas(nombre)).toEqual([]);
  });

  it("perfil recién borrado: perfil_inexistente y no deja una fila huérfana", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await r.borrarPerfil(ana.id);
    const res = await r.completarLeccion(ana.id, "u0-l1", { comprension: 80, cuando: T1 });
    expect(res).toEqual({ ok: false, error: "perfil_inexistente" });
    expect(await filasGuardadas(nombre)).toEqual([]);
  });

  it("borrar el perfil a la vez que se completa (otra pestaña): nunca queda progreso huérfano", async () => {
    for (let i = 0; i < 5; i++) {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const otra = repo(nombre); // otra pestaña, misma base
      const ana = await crear(r, "Ana");
      const [completada] = await Promise.all([
        r.completarLeccion(ana.id, "u0-l1", { comprension: 80, cuando: T1 }),
        otra.borrarPerfil(ana.id),
      ]);
      const perfiles = await base(nombre).table("perfiles").count();
      expect(perfiles).toBe(0);
      expect(await filasGuardadas(nombre), `vuelta ${i + 1}`).toEqual([]);
      if (!completada.ok) expect(completada.error).toBe("perfil_inexistente");
    }
  });

  it("dos completaciones a la vez (doble toque o dos pestañas): suman dos intentos, ninguno se pierde", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const otra = repo(nombre);
    const ana = await crear(r, "Ana");
    const [a, b] = await Promise.all([
      r.completarLeccion(ana.id, "u0-l1", { comprension: 60, cuando: T1 }),
      otra.completarLeccion(ana.id, "u0-l1", { comprension: 90, cuando: T2 }),
    ]);
    expect(a.ok && b.ok).toBe(true);
    const [fila] = await progreso(r, ana.id);
    expect(fila?.intentos).toBe(2);
    expect(fila?.mejor_comprension).toBe(90);
    expect([T1, T2]).toContain(fila?.completada_en);
  });

  it("si la escritura falla (sin espacio): cuota_llena y la fila anterior queda igual", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await completar(r, ana.id, "u0-l1", 60, T1);
    const antes = await filasGuardadas(nombre);

    // Los métodos de las tablas de Dexie viven en un prototipo compartido por todas las bases.
    type Metodo = (this: { name: string }, ...a: unknown[]) => unknown;
    let proto = Object.getPrototypeOf(base(nombre).table("progreso_leccion"));
    while (proto && !Object.hasOwn(proto, "bulkAdd")) proto = Object.getPrototypeOf(proto);
    if (!proto) throw new Error("no se encontró el prototipo de las tablas de Dexie");
    const metodos = proto as Record<string, Metodo>;
    for (const metodo of ["add", "put", "update", "bulkAdd", "bulkPut", "upsert"]) {
      const original = metodos[metodo];
      if (typeof original !== "function") continue;
      vi.spyOn(metodos, metodo).mockImplementation(function (this: { name: string }, ...args) {
        if (this.name === "progreso_leccion")
          return Promise.reject(new DOMException("sin espacio", "QuotaExceededError"));
        return original.apply(this, args);
      });
    }

    const res = await r.completarLeccion(ana.id, "u0-l1", { comprension: 90, cuando: T2 });
    expect(res).toEqual({ ok: false, error: "cuota_llena" });
    vi.restoreAllMocks();
    expect(await filasGuardadas(nombre)).toEqual(antes);
    // Y se puede reintentar.
    expect((await completar(r, ana.id, "u0-l1", 90, T2)).intentos).toBe(2);
  });

  it("sin IndexedDB (navegador que no deja guardar): no_disponible y no lanza", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    const res = await repo(nombreUnico()).completarLeccion("x", "u0-l1", {
      comprension: 50,
      cuando: T1,
    });
    expect(res).toEqual({ ok: false, error: "no_disponible" });
  });
});

describe("la ruta a partir de lo guardado", () => {
  it("después de completar Test de lectura: hecha, actual, bloqueada (también al reabrir la base)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await completar(r, ana.id, "u0-l1", 80, T1);
    r.cerrar();
    const reabierto = repo(nombre);
    expect(estadoDeLaRuta(CURSO, await progreso(reabierto, ana.id))).toEqual([
      { leccionId: "u0-l1", estado: "hecha" },
      { leccionId: "u0-l2", estado: "actual" },
      { leccionId: "u0-l3", estado: "bloqueada" },
      { leccionId: "u1-l1", estado: "bloqueada" },
      { leccionId: "u1-l2", estado: "bloqueada" },
      { leccionId: "u1-l3", estado: "bloqueada" },
      { leccionId: "u1-l4", estado: "bloqueada" },
    ]);
  });
});

describe("progreso, borrar perfil y respaldo", () => {
  it("borrar el perfil borra su progreso y no el de los demás", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await completar(r, ana.id, "u0-l1", 80, T1);
    await completar(r, ana.id, "u0-l2", null, T2);
    const b1 = await completar(r, beto.id, "u0-l1", 50, T1);
    expect((await r.borrarPerfil(ana.id)).ok).toBe(true);
    const quedan = await filasGuardadas(nombre);
    expect(quedan).toHaveLength(1);
    expect(quedan[0]).toMatchObject({ perfil_id: beto.id, leccion_id: "u0-l1" });
    expect(await progreso(r, beto.id)).toEqual([b1]);
  });

  it("con progreso, tieneProgreso sigue respondiendo sin fallar", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await completar(r, ana.id, "u0-l1", 80, T1);
    expect((await r.tieneProgreso(ana.id)).ok).toBe(true);
  });

  it("leerParaRespaldo incluye las filas completadas con todos sus campos", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const f = await completar(r, ana.id, "u0-l1", 80, T1);
    const leidos = await r.leerParaRespaldo([ana.id]);
    if (!leidos.ok) throw new Error(leidos.error);
    expect(leidos.valor[0]?.progreso_leccion).toEqual([f]);
  });

  it("ida y vuelta: exportar con progreso e importar en una base limpia da la misma ruta", async () => {
    const origen = nombreUnico();
    const ro = repo(origen);
    const ana = await crear(ro, "Ana");
    const beto = await crear(ro, "Beto");
    await completar(ro, ana.id, "u0-l1", 80, T1);
    await completar(ro, ana.id, "u0-l2", null, T2);
    await completar(ro, ana.id, "u0-l1", 95, T3);
    const progresoAna = await progreso(ro, ana.id);

    const leidos = await ro.leerParaRespaldo([ana.id, beto.id]);
    if (!leidos.ok) throw new Error(leidos.error);
    const texto = JSON.stringify(
      await armarRespaldo(leidos.valor, new Date("2027-01-03T00:00:00.000Z"), "0.1.0"),
    );
    const analisis = await analizarRespaldo(texto, { perfiles: [], ultimaSesionPorPerfil: {} });
    if (!analisis.ok) throw new Error(`el archivo propio no pasó el análisis: ${analisis.error}`);

    const destino = nombreUnico();
    const rd = repo(destino);
    const decisiones = Object.fromEntries(
      analisis.informe.perfiles.map((p) => [p.registros.perfil.id, "importar" as const]),
    );
    const imp = await rd.importarRespaldo(analisis.informe, decisiones);
    expect(imp.ok).toBe(true);

    expect(await progreso(rd, ana.id)).toEqual(progresoAna);
    expect(estadoDeLaRuta(CURSO, await progreso(rd, ana.id))).toEqual([
      { leccionId: "u0-l1", estado: "hecha" },
      { leccionId: "u0-l2", estado: "hecha" },
      { leccionId: "u0-l3", estado: "actual" },
      { leccionId: "u1-l1", estado: "bloqueada" },
      { leccionId: "u1-l2", estado: "bloqueada" },
      { leccionId: "u1-l3", estado: "bloqueada" },
      { leccionId: "u1-l4", estado: "bloqueada" },
    ]);
    expect(await progreso(rd, beto.id)).toEqual([]);
    // Y en el destino se puede seguir avanzando sobre lo importado.
    const otra = await completar(rd, ana.id, "u0-l1", 50, "2027-01-04T00:00:00.000Z");
    expect(otra).toMatchObject({ intentos: 3, mejor_comprension: 95, completada_en: T1 });
  });

  it("una lección sin preguntas (mejor_comprension null) entra en el respaldo y el archivo se puede importar", async () => {
    // El contrato permite null («la lección no tiene preguntas»): el formato del archivo también.
    const origen = nombreUnico();
    const ro = repo(origen);
    const ana = await crear(ro, "Ana");
    const f = await completar(ro, ana.id, "u0-l2", null, T1);
    const leidos = await ro.leerParaRespaldo([ana.id]);
    if (!leidos.ok) throw new Error(leidos.error);
    const texto = JSON.stringify(await armarRespaldo(leidos.valor, new Date(T3), "0.1.0"));
    const analisis = await analizarRespaldo(texto, { perfiles: [], ultimaSesionPorPerfil: {} });
    expect(analisis.ok).toBe(true);
    if (!analisis.ok) return;
    const rd = repo(nombreUnico());
    expect((await rd.importarRespaldo(analisis.informe, { [ana.id]: "importar" })).ok).toBe(true);
    expect(await progreso(rd, ana.id)).toEqual([f]);
  });

  it("un respaldo con filas de progreso raras (estado desconocido, lección que no existe) no rompe la ruta", async () => {
    const origen = nombreUnico();
    const ro = repo(origen);
    const ana = await crear(ro, "Ana");
    await base(origen)
      .table("progreso_leccion")
      .bulkAdd([
        { perfil_id: ana.id, leccion_id: "u0-l1", estado: "rarisimo" },
        { perfil_id: ana.id, leccion_id: "u9-l9", estado: "completada", intentos: 1 },
      ]);
    const leidos = await ro.leerParaRespaldo([ana.id]);
    if (!leidos.ok) throw new Error(leidos.error);
    const texto = JSON.stringify(await armarRespaldo(leidos.valor, new Date(T3), "0.1.0"));
    const analisis = await analizarRespaldo(texto, { perfiles: [], ultimaSesionPorPerfil: {} });
    if (!analisis.ok) throw new Error(`no pasó el análisis: ${analisis.error}`);
    const rd = repo(nombreUnico());
    const imp = await rd.importarRespaldo(analisis.informe, { [ana.id]: "importar" });
    expect(imp.ok).toBe(true);
    const leido = await rd.obtenerProgreso(ana.id);
    expect(leido.ok).toBe(true);
    if (!leido.ok) return;
    expect(estadoDeLaRuta(CURSO, leido.valor)).toEqual([
      { leccionId: "u0-l1", estado: "actual" },
      { leccionId: "u0-l2", estado: "bloqueada" },
      { leccionId: "u0-l3", estado: "bloqueada" },
      { leccionId: "u1-l1", estado: "bloqueada" },
      { leccionId: "u1-l2", estado: "bloqueada" },
      { leccionId: "u1-l3", estado: "bloqueada" },
      { leccionId: "u1-l4", estado: "bloqueada" },
    ]);
  });
});

// ---------- Bolt 023: XP y racha al completar una lección sin mini test ----------
// completarLeccion(perfilId, leccionId, { comprension, cuando }) -> Resultado<Premio>.
// La lección sin mini test da 10 XP solo la primera vez (decisión 1); la racha cuenta siempre
// (decisión 2) y usa el día LOCAL de `cuando` (reloj inyectado, como ultima_actividad).

describe("Bolt 023: completarLeccion devuelve el premio", () => {
  // Mediodía UTC: el mismo día local en cualquier zona de América.
  const D1 = "2027-01-04T12:00:00.000Z";
  const D1_TARDE = "2027-01-04T14:00:00.000Z";
  const D2 = "2027-01-05T12:00:00.000Z";
  const D3 = "2027-01-06T12:00:00.000Z";

  afterEach(() => {
    vi.useRealTimers();
  });
  /** El reloj del equipo en `iso` (solo Date: IndexedDB simulada sigue con sus tiempos reales). */
  function relojEn(iso: string) {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(iso));
  }
  async function premio(r: Repo, perfilId: string, leccionId: string, cuando: string) {
    relojEn(cuando);
    const res = await r.completarLeccion(perfilId, leccionId, { comprension: null, cuando });
    if (!res.ok) throw new Error(`no se pudo completar ${leccionId}: ${res.error}`);
    return res.valor;
  }
  async function perfilGuardado(nombre: string, id: string) {
    return (await base(nombre).table("perfiles").get(id)) as Fila;
  }

  it("la primera vez: 10 XP, la racha empieza en 1 y se anuncia", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const p: Premio = await premio(r, ana.id, "u0-l2", D1);
    expect(p).toEqual({
      xp_ganado: 10,
      xp_total: 10,
      racha_actual: 1,
      racha_subio: true,
      uso_gracia: false,
      meta: { minutos_hoy: 0, meta_min: 5, cumplida_ahora: false },
      medallas_nuevas: [],
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      xp_total: 10,
      racha_actual: 1,
      racha_maxima: 1,
      ultima_actividad: diaLocal(D1),
      gracia_usada_semana: null,
    });
  });

  it("repetirla ya completada («Mi meta» otra vez): 0 XP, la XP no baja y la racha del día no sube dos veces", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await premio(r, ana.id, "u0-l3", D1);
    const otra = await premio(r, ana.id, "u0-l3", D1_TARDE);
    expect(otra).toEqual({
      xp_ganado: 0,
      xp_total: 10,
      racha_actual: 1,
      racha_subio: false,
      uso_gracia: false,
      meta: { minutos_hoy: 0, meta_min: 5, cumplida_ahora: false },
      medallas_nuevas: [],
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({ xp_total: 10, racha_actual: 1 });
  });

  it("repetida otro día: 0 XP pero la racha cuenta (sube a 2)", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await premio(r, ana.id, "u0-l3", D1);
    expect(await premio(r, ana.id, "u0-l3", D2)).toEqual({
      xp_ganado: 0,
      xp_total: 10,
      racha_actual: 2,
      racha_subio: true,
      uso_gracia: false,
      meta: { minutos_hoy: 0, meta_min: 5, cumplida_ahora: false },
      medallas_nuevas: [],
    });
  });

  it("una lección que estaba en curso (nunca completada) da sus 10 XP al completarse", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await base(nombre).table("progreso_leccion").add({
      perfil_id: ana.id,
      leccion_id: "u1-l2",
      estado: "en_curso",
      mejor_comprension: null,
      intentos: 2,
      completada_en: null,
    });
    expect((await premio(r, ana.id, "u1-l2", D1)).xp_ganado).toBe(10);
  });

  it("lecciones distintas suman: 10 + 10 + 10 el mismo día, con la racha en 1", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await premio(r, ana.id, "u0-l2", D1);
    await premio(r, ana.id, "u0-l3", D1_TARDE);
    const p = await premio(r, ana.id, "u1-l2", D1_TARDE);
    expect(p).toMatchObject({ xp_ganado: 10, xp_total: 30, racha_actual: 1, racha_subio: false });
  });

  it("días seguidos y el día de gracia: la racha sube y se informa uso_gracia", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await premio(r, ana.id, "u0-l2", D1); // lunes 4 (2027-W01)
    // Faltó el martes 5: el miércoles 6 la gracia de W01 la salva.
    expect(await premio(r, ana.id, "u0-l3", D3)).toEqual({
      xp_ganado: 10,
      xp_total: 20,
      racha_actual: 2,
      racha_subio: true,
      uso_gracia: true,
      meta: { minutos_hoy: 0, meta_min: 5, cumplida_ahora: false },
      medallas_nuevas: [],
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      racha_actual: 2,
      racha_maxima: 2,
      gracia_usada_semana: "2027-W01",
      ultima_actividad: diaLocal(D3),
    });
  });

  it("perfil con una racha guardada (sembrada) y la gracia de esa semana ya usada: vuelve a 1, la máxima queda", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await base(nombre).table("perfiles").update(ana.id, {
      xp_total: 240,
      racha_actual: 7,
      racha_maxima: 7,
      ultima_actividad: "2027-01-04",
      gracia_usada_semana: "2027-W01",
    });
    expect(await premio(r, ana.id, "u0-l2", D3)).toEqual({
      xp_ganado: 10,
      xp_total: 250,
      racha_actual: 1,
      racha_subio: true,
      uso_gracia: false,
      meta: { minutos_hoy: 0, meta_min: 5, cumplida_ahora: false },
      medallas_nuevas: ["racha-3", "racha-7"],
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      racha_actual: 1,
      racha_maxima: 7,
      gracia_usada_semana: "2027-W01",
    });
  });

  it("reloj que retrocede: la racha y la última actividad no bajan", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await base(nombre)
      .table("perfiles")
      .update(ana.id, {
        racha_actual: 3,
        racha_maxima: 3,
        ultima_actividad: diaLocal(D3),
      });
    const p = await premio(r, ana.id, "u0-l2", D1);
    expect(p).toMatchObject({
      xp_ganado: 10,
      racha_actual: 3,
      racha_subio: false,
      uso_gracia: false,
      meta: { minutos_hoy: 0, meta_min: 5, cumplida_ahora: false },
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      racha_actual: 3,
      racha_maxima: 3,
      ultima_actividad: diaLocal(D3),
    });
  });

  it("el día de la racha es el de `cuando` (reloj inyectado), no otro reloj", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await premio(r, ana.id, "u0-l2", D1);
    // El reloj del equipo marca el 6, pero la lección se completó el 5 (`cuando`): es el día siguiente.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(D3));
    const res = await r.completarLeccion(ana.id, "u0-l3", { comprension: null, cuando: D2 });
    expect(res).toEqual({
      ok: true,
      valor: {
        xp_ganado: 10,
        xp_total: 20,
        racha_actual: 2,
        racha_subio: true,
        uso_gracia: false,
        meta: { minutos_hoy: 0, meta_min: 5, cumplida_ahora: false },
        medallas_nuevas: [],
      },
    });
    expect((await perfilGuardado(nombre, ana.id)).gracia_usada_semana).toBeNull();
  });

  it("no toca la XP ni la racha de otros perfiles", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await premio(r, ana.id, "u0-l2", D1);
    expect(await perfilGuardado(nombre, beto.id)).toMatchObject({
      xp_total: 0,
      racha_actual: 0,
      racha_maxima: 0,
      ultima_actividad: null,
    });
  });

  it("dos completaciones a la vez de la misma lección nueva (dos pestañas): los 10 XP se dan una sola vez", async () => {
    for (let i = 0; i < 3; i++) {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const otra = repo(nombre);
      const ana = await crear(r, "Ana");
      relojEn(D1);
      const [a, b] = await Promise.all([
        r.completarLeccion(ana.id, "u0-l3", { comprension: null, cuando: D1 }),
        otra.completarLeccion(ana.id, "u0-l3", { comprension: null, cuando: D1_TARDE }),
      ]);
      if (!a.ok || !b.ok) throw new Error("las dos debían guardarse");
      expect([a.valor.xp_ganado, b.valor.xp_ganado].sort(), `vuelta ${i + 1}`).toEqual([0, 10]);
      expect(await perfilGuardado(nombre, ana.id), `vuelta ${i + 1}`).toMatchObject({
        xp_total: 10,
        racha_actual: 1,
      });
      expect(Math.max(a.valor.xp_total, b.valor.xp_total)).toBe(10);
    }
  });

  for (const tabla of ["progreso_leccion", "perfiles"]) {
    it(`si falla la escritura en ${tabla} (sin espacio): cuota_llena y ni la XP ni la racha cambian`, async () => {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const ana = await crear(r, "Ana");
      await base(nombre).table("perfiles").update(ana.id, {
        xp_total: 40,
        racha_actual: 2,
        racha_maxima: 4,
        ultima_actividad: "2027-01-03",
        gracia_usada_semana: null,
      });
      const antes = await perfilGuardado(nombre, ana.id);
      const progresoAntes = await filasGuardadas(nombre);

      type Metodo = (this: { name: string }, ...a: unknown[]) => unknown;
      let proto = Object.getPrototypeOf(base(nombre).table(tabla));
      while (proto && !Object.hasOwn(proto, "bulkAdd")) proto = Object.getPrototypeOf(proto);
      if (!proto) throw new Error("no se encontró el prototipo de las tablas de Dexie");
      const metodos = proto as Record<string, Metodo>;
      for (const metodo of ["add", "put", "update", "bulkAdd", "bulkPut", "upsert"]) {
        const original = metodos[metodo];
        if (typeof original !== "function") continue;
        vi.spyOn(metodos, metodo).mockImplementation(function (this: { name: string }, ...args) {
          if (this.name === tabla)
            return Promise.reject(new DOMException("sin espacio", "QuotaExceededError"));
          return original.apply(this, args);
        });
      }
      relojEn(D2);
      const res = await r.completarLeccion(ana.id, "u0-l2", { comprension: null, cuando: D2 });
      expect(res).toEqual({ ok: false, error: "cuota_llena" });
      vi.restoreAllMocks();
      expect(await perfilGuardado(nombre, ana.id)).toEqual(antes);
      expect(await filasGuardadas(nombre)).toEqual(progresoAntes);
    });
  }

  it("perfil que no existe: perfil_inexistente, sin premio y sin tocar a nadie", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const res = await r.completarLeccion("no-existe", "u0-l2", { comprension: null, cuando: D1 });
    expect(res).toEqual({ ok: false, error: "perfil_inexistente" });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({ xp_total: 0, racha_actual: 0 });
  });

  it("la XP y la racha viajan en el respaldo y vuelven igual al importarlo", async () => {
    const origen = nombreUnico();
    const ro = repo(origen);
    const ana = await crear(ro, "Ana");
    await premio(ro, ana.id, "u0-l2", D1);
    await premio(ro, ana.id, "u0-l3", D3);
    const antes = await perfilGuardado(origen, ana.id);
    const leidos = await ro.leerParaRespaldo([ana.id]);
    if (!leidos.ok) throw new Error(leidos.error);
    const texto = JSON.stringify(await armarRespaldo(leidos.valor, new Date(D3), "0.1.0"));
    const analisis = await analizarRespaldo(texto, { perfiles: [], ultimaSesionPorPerfil: {} });
    if (!analisis.ok) throw new Error(`no pasó el análisis: ${analisis.error}`);
    const destino = nombreUnico();
    const rd = repo(destino);
    expect((await rd.importarRespaldo(analisis.informe, { [ana.id]: "importar" })).ok).toBe(true);
    expect(await perfilGuardado(destino, ana.id)).toMatchObject({
      xp_total: antes.xp_total,
      racha_actual: antes.racha_actual,
      racha_maxima: antes.racha_maxima,
      gracia_usada_semana: "2027-W01",
    });
  });
});
