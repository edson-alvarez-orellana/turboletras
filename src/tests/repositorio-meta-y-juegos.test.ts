// @QA Bolt 024: la meta diaria y los resultados de los juegos en el repositorio (IndexedDB simulada).
// Contratos (docs/bolts/024-meta-diaria-y-juegos.md, sección 4; D-44):
//   guardarJuego(perfilId, resultado: Omit<ResultadoJuego, "id" | "perfil_id">) -> Resultado<Premio>
//     en UNA transacción: guarda el ResultadoJuego con un id nuevo, completa la lección (XP
//     «sin_texto»: 10 la primera vez, 0 si ya estaba completada), la racha con el día local de
//     `resultado.creado_en` y la meta. Si algo falla, no cambia nada.
//   obtenerHoy(perfilId) -> Resultado<{ minutos_hoy, meta_min }> con el reloj del equipo; no escribe.
//   Premio.meta = { minutos_hoy, meta_min, cumplida_ahora } en guardarLectura, completarLeccion y
//   guardarJuego. La meta se cumple una sola vez por día: +10 XP (XP_META) y
//   perfil.meta_cumplida_dia = día local. Un perfil viejo sin ese campo se lee con null.
// Supuestos de @QA (ver el informe):
//   - minutos = tiempo_ms de las sesiones + duracion_ms de los juegos del día local, sumados y
//     redondeados hacia abajo; el «día» de guardar es el de `creado_en` (o `cuando`).
//   - Premio.xp_ganado es la XP de la actividad SIN la de la meta (la meta se anuncia en su propia
//     línea «+10 XP»); xp_total sí incluye los 10 de la meta.
process.env.TZ = "America/La_Paz";

import "fake-indexeddb/auto";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type {
  Perfil,
  Premio,
  RepositorioProgreso,
  ResultadoJuego,
  Sesion,
} from "../datos/contratos";
import { diaLocal } from "../datos/dia";
import { abrirBase } from "../datos/esquema";
import { crearRepositorio } from "../datos/repositorio";

type Repo = RepositorioProgreso & { cerrar(): void };
type Fila = Record<string, unknown>;
type JuegoNuevo = Omit<ResultadoJuego, "id" | "perfil_id">;
type SesionNueva = Omit<Sesion, "id" | "perfil_id">;

// Mañana del lunes 4 de enero en La Paz (08:00 local) y más tarde ese mismo día.
const D1 = "2027-01-04T12:00:00.000Z";
const D1_TARDE = "2027-01-04T15:00:00.000Z";
const D1_NOCHE = "2027-01-05T01:00:00.000Z"; // 21:00 del 4 en La Paz (ya el 5 en UTC)
const D2 = "2027-01-05T12:00:00.000Z";
const MIN = 60_000;

let n = 0;
const nombreUnico = () => `meta-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
const cierres: (() => void)[] = [];
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const c of cierres.splice(0)) c();
});
beforeAll(() => {
  expect(new Date(D1).getTimezoneOffset()).toBe(240);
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
/** El reloj del equipo en `iso` (solo Date: IndexedDB simulada sigue con sus tiempos reales). */
function relojEn(iso: string) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(iso));
}

/** «Dedo y lápiz»: puntaje = líneas, 2 minutos, sin total. */
function dedo(cambios: Partial<JuegoNuevo> = {}): JuegoNuevo {
  return {
    leccion_id: "u1-l2",
    juego: "dedo_y_lapiz",
    puntaje: 12,
    total: null,
    duracion_ms: 120_000,
    creado_en: D1,
    ...cambios,
  };
}
/** «Encuentra tu renglón»: puntaje = aciertos de 8 rondas. */
function renglon(cambios: Partial<JuegoNuevo> = {}): JuegoNuevo {
  return {
    leccion_id: "u1-l3",
    juego: "encuentra_renglon",
    puntaje: 7,
    total: 8,
    duracion_ms: 95_000,
    creado_en: D1,
    ...cambios,
  };
}
/** Luciérnaga con 75 s de lectura activa. */
function luciernaga(cambios: Partial<SesionNueva> = {}): SesionNueva {
  return {
    texto_id: "practica-1",
    leccion_id: "u1-l1",
    palabras: 250,
    tiempo_ms: 75_000,
    ppm: 200,
    comprension_pct: 80,
    ppm_efectiva: 160,
    modo: "manual",
    tamano_salto: 2,
    palabras_por_grupo_media: 1.8,
    con_guia: true,
    ppm_configurada: null,
    es_test: false,
    fiable: true,
    creado_en: D1,
    ...cambios,
  };
}
const RESPUESTAS = [1, 2, 3, 4, 5].map((i) => ({
  pregunta_id: `practica-1-${i}`,
  opcion_elegida: 0,
  correcta: true,
}));

async function juego(r: Repo, perfilId: string, resultado: JuegoNuevo): Promise<Premio> {
  relojEn(resultado.creado_en);
  const res = await r.guardarJuego(perfilId, resultado);
  if (!res.ok) throw new Error(`no se pudo guardar el juego: ${res.error}`);
  return res.valor;
}
async function lectura(
  r: Repo,
  perfilId: string,
  sesion: SesionNueva,
  aprobada = true,
): Promise<Premio> {
  relojEn(sesion.creado_en);
  const res = await r.guardarLectura(perfilId, sesion, RESPUESTAS, {
    id: sesion.leccion_id ?? "u1-l1",
    aprobada,
  });
  if (!res.ok) throw new Error(`no se pudo guardar la lectura: ${res.error}`);
  return res.valor.premio;
}
/** Siembra minutos de hoy directo en la base (una sesión suelta, sin XP ni racha). */
async function sembrarMinutos(nombre: string, perfilId: string, ms: number, creado_en = D1) {
  await base(nombre)
    .table("sesiones")
    .add({
      id: `sembrada-${Math.random().toString(36).slice(2)}`,
      perfil_id: perfilId,
      texto_id: "practica-9",
      leccion_id: null,
      tiempo_ms: ms,
      comprension_pct: 80,
      es_test: false,
      fiable: true,
      creado_en,
    });
}
async function perfilGuardado(nombre: string, id: string) {
  return (await base(nombre).table("perfiles").get(id)) as Fila;
}
async function tablas(nombre: string) {
  const db = base(nombre);
  const orden = (f: Fila[]) =>
    [...f].sort((a, b) => String(a.id ?? a.leccion_id).localeCompare(String(b.id ?? b.leccion_id)));
  return {
    perfiles: orden((await db.table("perfiles").toArray()) as Fila[]),
    sesiones: orden((await db.table("sesiones").toArray()) as Fila[]),
    respuestas: orden((await db.table("respuestas").toArray()) as Fila[]),
    progreso: orden((await db.table("progreso_leccion").toArray()) as Fila[]),
    resultados_juego: orden((await db.table("resultados_juego").toArray()) as Fila[]),
  };
}
/** Hace fallar con «sin espacio» toda escritura sobre esa tabla (prototipo común de Dexie). */
function romperEscrituras(nombre: string, tabla: string) {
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
}

// ---------- Historia 2: guardarJuego ----------

describe("guardarJuego: «Dedo y lápiz»", () => {
  it("guarda el resultado con un id nuevo, completa la lección y devuelve el premio", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const premio = await juego(r, ana.id, dedo());
    expect(premio).toEqual({
      xp_ganado: 10,
      xp_total: 10,
      racha_actual: 1,
      racha_subio: true,
      uso_gracia: false,
      meta: { minutos_hoy: 2, meta_min: 5, cumplida_ahora: false },
      medallas_nuevas: [],
    });
    const t = await tablas(nombre);
    expect(t.resultados_juego).toHaveLength(1);
    const fila = t.resultados_juego[0] as ResultadoJuego;
    expect(fila).toEqual({ ...dedo(), id: fila.id, perfil_id: ana.id });
    expect(fila.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    expect(t.progreso).toEqual([
      {
        perfil_id: ana.id,
        leccion_id: "u1-l2",
        estado: "completada",
        mejor_comprension: null,
        intentos: 1,
        completada_en: D1,
      },
    ]);
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      xp_total: 10,
      racha_actual: 1,
      racha_maxima: 1,
      ultima_actividad: diaLocal(D1),
    });
    // No es una lectura: no crea sesiones ni respuestas.
    expect(t.sesiones).toEqual([]);
    expect(t.respuestas).toEqual([]);
  });

  it("repetirlo ya completado: 0 XP, suma un intento y guarda otro resultado con otro id", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await juego(r, ana.id, dedo());
    const otra = await juego(r, ana.id, dedo({ puntaje: 15, creado_en: D1_TARDE }));
    expect(otra).toMatchObject({ xp_ganado: 0, xp_total: 10, racha_actual: 1, racha_subio: false });
    const t = await tablas(nombre);
    expect(t.resultados_juego).toHaveLength(2);
    expect(new Set(t.resultados_juego.map((f) => f.id)).size).toBe(2);
    expect(t.resultados_juego.map((f) => f.puntaje).sort()).toEqual([12, 15]);
    expect(t.progreso[0]).toMatchObject({ estado: "completada", intentos: 2, completada_en: D1 });
  });

  it("otro día: 0 XP si ya estaba completada, pero la racha sube", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await juego(r, ana.id, dedo());
    expect(await juego(r, ana.id, dedo({ creado_en: D2 }))).toMatchObject({
      xp_ganado: 0,
      xp_total: 10,
      racha_actual: 2,
      racha_subio: true,
    });
  });

  it("puntaje 0 (no escribió ninguna línea) también se guarda", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await juego(r, ana.id, dedo({ puntaje: 0 }));
    expect((await tablas(nombre)).resultados_juego[0]).toMatchObject({ puntaje: 0, total: null });
  });
});

describe("guardarJuego: «Encuentra tu renglón»", () => {
  it("guarda aciertos de 8 y la duración; completa su lección con 10 XP", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const premio = await juego(r, ana.id, renglon());
    expect(premio).toEqual({
      xp_ganado: 10,
      xp_total: 10,
      racha_actual: 1,
      racha_subio: true,
      uso_gracia: false,
      meta: { minutos_hoy: 1, meta_min: 5, cumplida_ahora: false },
      medallas_nuevas: [],
    });
    const t = await tablas(nombre);
    expect(t.resultados_juego).toEqual([
      { ...renglon(), id: t.resultados_juego[0]?.id, perfil_id: ana.id },
    ]);
    expect(t.progreso[0]).toMatchObject({ leccion_id: "u1-l3", estado: "completada" });
  });

  it("los dos juegos el mismo día suman su XP y sus minutos", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await juego(r, ana.id, dedo());
    const p = await juego(r, ana.id, renglon({ creado_en: D1_TARDE }));
    // 120 000 + 95 000 ms = 3 min 35 s → 3.
    expect(p).toMatchObject({
      xp_ganado: 10,
      xp_total: 20,
      racha_subio: false,
      meta: { minutos_hoy: 3, meta_min: 5, cumplida_ahora: false },
    });
  });
});

describe("guardarJuego: errores, todo o nada", () => {
  it("perfil que no existe: perfil_inexistente y no escribe nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await crear(r, "Ana");
    const antes = await tablas(nombre);
    relojEn(D1);
    expect(await r.guardarJuego("no-existe", dedo())).toEqual({
      ok: false,
      error: "perfil_inexistente",
    });
    expect(await tablas(nombre)).toEqual(antes);
  });

  for (const tabla of ["resultados_juego", "progreso_leccion", "perfiles"]) {
    it(`si falla la escritura en ${tabla}: nada cambia (ni resultado, ni lección, ni XP, ni racha, ni meta)`, async () => {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const ana = await crear(r, "Ana");
      // Con 4 minutos ya hechos, este juego cumpliría la meta: tampoco debe quedar marcada.
      await sembrarMinutos(nombre, ana.id, 4 * MIN);
      await base(nombre).table("perfiles").update(ana.id, {
        xp_total: 40,
        racha_actual: 2,
        racha_maxima: 4,
        ultima_actividad: "2027-01-03",
      });
      const antes = await tablas(nombre);
      romperEscrituras(nombre, tabla);
      relojEn(D1);
      const res = await r.guardarJuego(ana.id, dedo());
      expect(res).toEqual({ ok: false, error: "cuota_llena" });
      vi.restoreAllMocks();
      expect(await tablas(nombre)).toEqual(antes);
    });
  }

  it("sin IndexedDB: no_disponible y no lanza", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    const r = repo(nombreUnico());
    expect(await r.guardarJuego("x", dedo())).toEqual({ ok: false, error: "no_disponible" });
    expect(await r.obtenerHoy("x")).toEqual({ ok: false, error: "no_disponible" });
  });

  it("no toca a otros perfiles", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await juego(r, ana.id, dedo({ duracion_ms: 6 * MIN }));
    expect(await perfilGuardado(nombre, beto.id)).toMatchObject({
      xp_total: 0,
      racha_actual: 0,
      ultima_actividad: null,
    });
    relojEn(D1);
    expect(await r.obtenerHoy(beto.id)).toEqual({
      ok: true,
      valor: { minutos_hoy: 0, meta_min: 5 },
    });
  });

  it("dos guardados a la vez del mismo juego nuevo (dos pestañas): los 10 XP se dan una vez y quedan los dos resultados", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const otra = repo(nombre);
    const ana = await crear(r, "Ana");
    relojEn(D1);
    const [a, b] = await Promise.all([
      r.guardarJuego(ana.id, dedo()),
      otra.guardarJuego(ana.id, dedo({ creado_en: D1_TARDE })),
    ]);
    if (!a.ok || !b.ok) throw new Error("los dos debían guardarse");
    expect([a.valor.xp_ganado, b.valor.xp_ganado].sort()).toEqual([0, 10]);
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({ xp_total: 10 });
    expect((await tablas(nombre)).resultados_juego).toHaveLength(2);
  });
});

// ---------- Historia 1: obtenerHoy ----------

describe("obtenerHoy", () => {
  it("un perfil nuevo: 0 minutos de su meta de 5", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    relojEn(D1);
    expect(await r.obtenerHoy(ana.id)).toEqual({
      ok: true,
      valor: { minutos_hoy: 0, meta_min: 5 },
    });
  });

  it("suma lecturas (también el test de lectura) y juegos del día del reloj del equipo", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await lectura(r, ana.id, luciernaga()); // 75 s
    relojEn(D1);
    await r.guardarLectura(
      ana.id,
      {
        ...luciernaga({ texto_id: "test-inicial", leccion_id: "u0-l1", es_test: true }),
        modo: "libre",
        con_guia: false,
        tiempo_ms: 120_000,
      },
      RESPUESTAS,
      "u0-l1",
    ); // 120 s
    await juego(r, ana.id, renglon({ creado_en: D1_TARDE })); // 95 s
    relojEn(D1_TARDE);
    // 75 + 120 + 95 = 290 s → 4 minutos.
    expect(await r.obtenerHoy(ana.id)).toEqual({
      ok: true,
      valor: { minutos_hoy: 4, meta_min: 5 },
    });
  });

  it("al día siguiente vuelve a 0", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await juego(r, ana.id, dedo());
    relojEn(D2);
    expect(await r.obtenerHoy(ana.id)).toEqual({
      ok: true,
      valor: { minutos_hoy: 0, meta_min: 5 },
    });
  });

  it("cuenta por el día LOCAL: a las 21:00 en La Paz (ya mañana en UTC) siguen los minutos de hoy", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await juego(r, ana.id, dedo({ creado_en: D1 }));
    await juego(r, ana.id, renglon({ creado_en: D1_NOCHE, duracion_ms: 2 * MIN }));
    relojEn(D1_NOCHE);
    expect(await r.obtenerHoy(ana.id)).toEqual({
      ok: true,
      valor: { minutos_hoy: 4, meta_min: 5 },
    });
  });

  it("medianoche: lo de las 23:59 de ayer no cuenta; lo de las 00:00 de hoy sí", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrarMinutos(nombre, ana.id, 3 * MIN, "2027-01-04T03:59:59.999Z"); // 23:59 del 3
    await sembrarMinutos(nombre, ana.id, 2 * MIN, "2027-01-04T04:00:00.000Z"); // 00:00 del 4
    relojEn(D1);
    expect(await r.obtenerHoy(ana.id)).toEqual({
      ok: true,
      valor: { minutos_hoy: 2, meta_min: 5 },
    });
  });

  it("la meta es la elegida en «Mi meta» (meta_diaria_min)", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    expect((await r.actualizarPreferencias(ana.id, { meta_diaria_min: 15 })).ok).toBe(true);
    relojEn(D1);
    expect(await r.obtenerHoy(ana.id)).toEqual({
      ok: true,
      valor: { minutos_hoy: 0, meta_min: 15 },
    });
  });

  it("no cuenta los minutos de otros perfiles", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await sembrarMinutos(nombre, beto.id, 9 * MIN);
    relojEn(D1);
    expect(await r.obtenerHoy(ana.id)).toEqual({
      ok: true,
      valor: { minutos_hoy: 0, meta_min: 5 },
    });
  });

  it("perfil que no existe: perfil_inexistente", async () => {
    const r = repo(nombreUnico());
    expect(await r.obtenerHoy("no-existe")).toEqual({ ok: false, error: "perfil_inexistente" });
  });

  it("no escribe nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await juego(r, ana.id, dedo());
    const antes = await tablas(nombre);
    relojEn(D1_TARDE);
    await r.obtenerHoy(ana.id);
    await r.obtenerHoy("no-existe");
    expect(await tablas(nombre)).toEqual(antes);
  });
});

// ---------- Historia 1: la meta en el premio ----------

describe("la meta del día en el premio", () => {
  it("la lectura que cruza la meta: +10 XP, meta_cumplida_dia = hoy y cumplida_ahora", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await juego(r, ana.id, dedo()); // 2 min, 10 XP
    await juego(r, ana.id, dedo({ leccion_id: "u1-l5" })); // 4 min, 10 XP
    const p = await lectura(r, ana.id, luciernaga({ creado_en: D1_TARDE })); // 5 min 15 s
    expect(p).toEqual({
      xp_ganado: 15, // la de la lectura (4 de 5); la de la meta va aparte
      xp_total: 20 + 15 + 10,
      racha_actual: 1,
      racha_subio: false,
      uso_gracia: false,
      meta: { minutos_hoy: 5, meta_min: 5, cumplida_ahora: true },
      medallas_nuevas: ["primera-lectura"], // Bolt 025: la primera lectura guardada
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      xp_total: 45,
      meta_cumplida_dia: diaLocal(D1_TARDE),
    });
  });

  it("el juego que cruza la meta también la cumple", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrarMinutos(nombre, ana.id, 4 * MIN);
    const p = await juego(r, ana.id, renglon()); // 4 min + 95 s = 5 min 35 s
    expect(p).toMatchObject({
      xp_ganado: 10,
      xp_total: 20,
      meta: { minutos_hoy: 5, meta_min: 5, cumplida_ahora: true },
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      xp_total: 20,
      meta_cumplida_dia: "2027-01-04",
    });
  });

  it("una sola vez por día: la siguiente actividad ya no suma los 10", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrarMinutos(nombre, ana.id, 4 * MIN);
    await juego(r, ana.id, dedo()); // cumple (6 min): 10 + 10
    const otra = await lectura(r, ana.id, luciernaga({ creado_en: D1_TARDE }));
    expect(otra).toMatchObject({
      xp_ganado: 15,
      xp_total: 35,
      meta: { minutos_hoy: 7, meta_min: 5, cumplida_ahora: false },
    });
    const y = await juego(r, ana.id, renglon({ creado_en: D1_TARDE }));
    expect(y.meta.cumplida_ahora).toBe(false);
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      xp_total: 45,
      meta_cumplida_dia: "2027-01-04",
    });
  });

  it("al día siguiente se puede volver a cumplir", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await juego(r, ana.id, dedo({ duracion_ms: 5 * MIN })); // cumple el 4
    const p = await juego(r, ana.id, dedo({ duracion_ms: 5 * MIN, creado_en: D2 }));
    expect(p).toMatchObject({
      xp_ganado: 0, // ya completada
      meta: { minutos_hoy: 5, meta_min: 5, cumplida_ahora: true },
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      xp_total: 10 + 10 + 10,
      meta_cumplida_dia: "2027-01-05",
    });
  });

  it("una lectura NO aprobada cuenta sus minutos y puede cumplir la meta: la XP de la meta se gana igual", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrarMinutos(nombre, ana.id, 4 * MIN);
    const p = await lectura(r, ana.id, luciernaga({ comprension_pct: 40 }), false);
    expect(p).toMatchObject({
      xp_ganado: 0,
      xp_total: 10,
      meta: { minutos_hoy: 5, meta_min: 5, cumplida_ahora: true },
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      xp_total: 10,
      meta_cumplida_dia: "2027-01-04",
    });
  });

  it("completarLeccion (hábitos, «Mi meta») no suma minutos: informa los de hoy y no cruza la meta", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrarMinutos(nombre, ana.id, 4 * MIN + 59_000);
    relojEn(D1);
    const res = await r.completarLeccion(ana.id, "u0-l2", { comprension: null, cuando: D1 });
    expect(res).toEqual({
      ok: true,
      valor: {
        xp_ganado: 10,
        xp_total: 10,
        racha_actual: 1,
        racha_subio: true,
        uso_gracia: false,
        meta: { minutos_hoy: 4, meta_min: 5, cumplida_ahora: false },
        // Bolt 025: los minutos sembrados son lecturas guardadas, así que gana «Primera lectura».
        medallas_nuevas: ["primera-lectura"],
      },
    });
    expect((await perfilGuardado(nombre, ana.id)).meta_cumplida_dia ?? null).toBeNull();
  });

  it("meta cambiada después de cumplirla (de 5 a 10): al llegar a 10 no se vuelve a dar", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await juego(r, ana.id, dedo({ duracion_ms: 5 * MIN })); // cumple la de 5: 20 XP
    expect((await r.actualizarPreferencias(ana.id, { meta_diaria_min: 10 })).ok).toBe(true);
    const p = await juego(r, ana.id, renglon({ duracion_ms: 5 * MIN, creado_en: D1_TARDE }));
    expect(p).toMatchObject({
      xp_ganado: 10,
      xp_total: 30,
      meta: { minutos_hoy: 10, meta_min: 10, cumplida_ahora: false },
    });
  });

  it("con una meta de 10, pasar los 5 minutos no la cumple; llegar a 10 sí", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    expect((await r.actualizarPreferencias(ana.id, { meta_diaria_min: 10 })).ok).toBe(true);
    const a = await juego(r, ana.id, dedo({ duracion_ms: 6 * MIN }));
    expect(a.meta).toEqual({ minutos_hoy: 6, meta_min: 10, cumplida_ahora: false });
    const b = await juego(r, ana.id, renglon({ duracion_ms: 4 * MIN, creado_en: D1_TARDE }));
    expect(b.meta).toEqual({ minutos_hoy: 10, meta_min: 10, cumplida_ahora: true });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({ xp_total: 30 });
  });

  it("meta_cumplida_dia de ayer no impide cumplirla hoy", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await base(nombre).table("perfiles").update(ana.id, { meta_cumplida_dia: "2027-01-03" });
    const p = await juego(r, ana.id, dedo({ duracion_ms: 5 * MIN }));
    expect(p.meta.cumplida_ahora).toBe(true);
  });

  it("dos actividades a la vez que cruzan la meta (dos pestañas): los 10 XP de la meta se dan una sola vez", async () => {
    for (let i = 0; i < 3; i++) {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const otra = repo(nombre);
      const ana = await crear(r, "Ana");
      await sembrarMinutos(nombre, ana.id, 4 * MIN);
      relojEn(D1);
      const [a, b] = await Promise.all([
        r.guardarJuego(ana.id, dedo()),
        otra.guardarJuego(ana.id, renglon({ creado_en: D1_TARDE })),
      ]);
      if (!a.ok || !b.ok) throw new Error("los dos debían guardarse");
      expect([a.valor.meta.cumplida_ahora, b.valor.meta.cumplida_ahora].sort()).toEqual([
        false,
        true,
      ]);
      // 10 + 10 de los dos juegos y 10 de la meta, una vez.
      expect(await perfilGuardado(nombre, ana.id), `vuelta ${i + 1}`).toMatchObject({
        xp_total: 30,
      });
    }
  });

  it("si guardar la lectura que cumpliría la meta falla: ni XP ni meta_cumplida_dia", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrarMinutos(nombre, ana.id, 4 * MIN);
    const antes = await tablas(nombre);
    romperEscrituras(nombre, "perfiles");
    relojEn(D1);
    const res = await r.guardarLectura(ana.id, luciernaga(), RESPUESTAS, {
      id: "u1-l1",
      aprobada: true,
    });
    expect(res).toEqual({ ok: false, error: "cuota_llena" });
    vi.restoreAllMocks();
    expect(await tablas(nombre)).toEqual(antes);
  });
});

describe("perfil: meta_cumplida_dia", () => {
  it("un perfil nuevo empieza con null", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    expect(ana.meta_cumplida_dia).toBeNull();
    const leido = await r.obtenerPerfil(ana.id);
    expect(leido.ok && leido.valor?.meta_cumplida_dia).toBeNull();
  });

  it("un perfil viejo (guardado antes del Bolt 024, sin el campo) se lee con null", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const db = base(nombre);
    const fila = (await db.table("perfiles").get(ana.id)) as Fila;
    const { meta_cumplida_dia: _fuera, ...vieja } = fila;
    await db.table("perfiles").put(vieja);
    expect("meta_cumplida_dia" in ((await db.table("perfiles").get(ana.id)) as Fila)).toBe(false);

    const uno = await r.obtenerPerfil(ana.id);
    expect(uno.ok && uno.valor).toEqual(ana);
    const lista = await r.listarPerfiles();
    expect(lista.ok && lista.valor).toEqual([ana]);
    const respaldo = await r.leerParaRespaldo([ana.id]);
    expect(respaldo.ok && respaldo.valor[0]?.perfil.meta_cumplida_dia).toBeNull();

    // Y puede cumplir la meta como cualquiera.
    const p = await juego(r, ana.id, dedo({ duracion_ms: 5 * MIN }));
    expect(p.meta.cumplida_ahora).toBe(true);
  });

  it("actualizarPreferencias no toca meta_cumplida_dia", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await juego(r, ana.id, dedo({ duracion_ms: 5 * MIN }));
    const res = await r.actualizarPreferencias(ana.id, { meta_diaria_min: 20 });
    expect(res.ok && res.valor.meta_cumplida_dia).toBe("2027-01-04");
  });
});
