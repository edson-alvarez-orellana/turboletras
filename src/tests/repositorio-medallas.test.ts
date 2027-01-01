// @QA Bolt 025: las medallas en el repositorio (IndexedDB simulada). Escritas antes de implementar
// (D-31). Contratos (docs/bolts/025-medallas-y-logros.md, sección 4):
//   obtenerMedallas(perfilId) -> Resultado<{ medalla_id: MedallaId; obtenida_en: string }[]>
//   revisarMedallas(perfilId) -> Resultado<MedallaId[]>   // da las que falten, sin celebrar
//   Premio.medallas_nuevas: MedallaId[] en guardarLectura, completarLeccion y guardarJuego.
// Reglas que se prueban:
// - Las medallas ganadas por una actividad se escriben en `medallas_perfil` (clave perfil_id +
//   medalla_id, con obtenida_en) en LA MISMA transacción que la actividad; si algo falla, no queda
//   nada (ni la actividad ni la medalla).
// - Se evalúan con medallasGanadas sobre TODO el historial del perfil (sus sesiones, su progreso,
//   su racha_maxima YA actualizada por esta actividad y su punto de partida) y el CURSO real.
// - medallas_nuevas = las ganadas que no estaban en la tabla, en el orden del catálogo.
// - Una medalla nunca se repite ni se pierde: la fila guardada no cambia (ni su obtenida_en) y no
//   se borra aunque su condición deje de cumplirse (por ejemplo, si la racha se corta).
// - revisarMedallas (decisión 2): escribe las que el historial ya cumple y faltan, con obtenida_en
//   = la hora del reloj del equipo; es idempotente (la segunda vez devuelve []). No toca XP ni racha.
// Supuestos de @QA (ver el informe):
// - obtenida_en de una medalla ganada por una actividad = el `creado_en` (o `cuando`) de esa
//   actividad. Aquí el reloj del equipo se fija en la misma hora, así que valen las dos lecturas.
// - Filas de medallas con un id que no está en el catálogo (de un respaldo viejo o editado) se
//   conservan en la tabla, pero obtenerMedallas no las devuelve.
// - revisarMedallas con un perfil que no existe: perfil_inexistente, sin escribir nada.
process.env.TZ = "America/La_Paz";

import "fake-indexeddb/auto";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { MedallaId } from "../contenido/medallas";
import type {
  Perfil,
  Premio,
  RepositorioProgreso,
  ResultadoJuego,
  Sesion,
} from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { crearRepositorio, NOMBRE_BASE } from "../datos/repositorio";
import { crearRepositorioTemporal } from "../datos/temporal";

type Repo = RepositorioProgreso & { cerrar(): void };
type Fila = Record<string, unknown>;
type SesionNueva = Omit<Sesion, "id" | "perfil_id">;
type JuegoNuevo = Omit<ResultadoJuego, "id" | "perfil_id">;

// Lunes 4 y martes 5 de enero de 2027, a media mañana en La Paz.
const D1 = "2027-01-04T14:00:00.000Z";
const D1_TARDE = "2027-01-04T18:00:00.000Z";
const D2 = "2027-01-05T14:00:00.000Z";
const D3 = "2027-01-06T14:00:00.000Z";

let n = 0;
const nombreUnico = () => `medallas-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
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
async function crear(r: Repo, apodo = "Ana"): Promise<Perfil> {
  const res = await r.crearPerfil({ apodo, avatar: "zorro" });
  if (!res.ok) throw new Error(`no se pudo crear ${apodo}: ${res.error}`);
  return res.valor;
}
function relojEn(iso: string) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(iso));
}

/** Luciérnaga con guía, fiable, manual, 3 de 5 a 200 PPM: solo puede dar «Primera lectura». */
function luciernaga(cambios: Partial<SesionNueva> = {}): SesionNueva {
  return {
    texto_id: "practica-1",
    leccion_id: "u1-l1",
    palabras: 250,
    tiempo_ms: 75_000,
    ppm: 200,
    comprension_pct: 60,
    ppm_efectiva: 120,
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
/** El test de lectura (punto de partida) con PPM efectiva 100. */
function elTest(cambios: Partial<SesionNueva> = {}): SesionNueva {
  return {
    texto_id: "test-inicial",
    leccion_id: "u0-l1",
    palabras: 372,
    tiempo_ms: 120_000,
    ppm: 186,
    comprension_pct: 60,
    ppm_efectiva: 100,
    modo: "libre",
    tamano_salto: null,
    palabras_por_grupo_media: null,
    con_guia: false,
    ppm_configurada: null,
    es_test: true,
    fiable: true,
    creado_en: D1,
    ...cambios,
  };
}
const RESPUESTAS = [1, 2, 3, 4, 5].map((i) => ({
  pregunta_id: `practica-1-${i}`,
  opcion_elegida: 0,
  correcta: i <= 3,
}));
function dedo(cambios: Partial<JuegoNuevo> = {}): JuegoNuevo {
  return {
    leccion_id: "u1-l3",
    juego: "dedo_y_lapiz",
    puntaje: 12,
    total: null,
    duracion_ms: 120_000,
    creado_en: D1,
    ...cambios,
  };
}

/** Guarda una lectura con lección { id, aprobada } (o el id suelto del test) y devuelve el premio. */
async function leer(
  r: Repo,
  perfilId: string,
  sesion: SesionNueva,
  leccion: string | { id: string; aprobada: boolean } | null = {
    id: sesion.leccion_id ?? "u1-l1",
    aprobada: true,
  },
): Promise<Premio> {
  relojEn(sesion.creado_en);
  const res = await r.guardarLectura(perfilId, sesion, RESPUESTAS, leccion);
  if (!res.ok) throw new Error(`no se pudo guardar la lectura: ${res.error}`);
  return res.valor.premio;
}
async function completar(r: Repo, perfilId: string, leccionId: string, cuando = D1) {
  relojEn(cuando);
  const res = await r.completarLeccion(perfilId, leccionId, { comprension: null, cuando });
  if (!res.ok) throw new Error(`no se pudo completar ${leccionId}: ${res.error}`);
  return res.valor;
}
async function jugar(r: Repo, perfilId: string, resultado: JuegoNuevo) {
  relojEn(resultado.creado_en);
  const res = await r.guardarJuego(perfilId, resultado);
  if (!res.ok) throw new Error(`no se pudo guardar el juego: ${res.error}`);
  return res.valor;
}
async function medallas(r: Repo, perfilId: string) {
  const res = await r.obtenerMedallas(perfilId);
  if (!res.ok) throw new Error(`no se pudieron leer las medallas: ${res.error}`);
  return [...res.valor].sort((a, b) => a.medalla_id.localeCompare(b.medalla_id));
}
async function revisar(r: Repo, perfilId: string, cuando = D2): Promise<MedallaId[]> {
  relojEn(cuando);
  const res = await r.revisarMedallas(perfilId);
  if (!res.ok) throw new Error(`no se pudo revisar: ${res.error}`);
  return res.valor;
}

/** Filas guardadas, ordenadas, de todas las tablas (para comprobar «nada cambió»). */
async function tablas(nombre: string) {
  const db = base(nombre);
  const orden = (f: Fila[]) =>
    [...f].sort((a, b) =>
      String(a.id ?? `${a.perfil_id}${a.leccion_id ?? a.medalla_id}`).localeCompare(
        String(b.id ?? `${b.perfil_id}${b.leccion_id ?? b.medalla_id}`),
      ),
    );
  return {
    perfiles: orden((await db.table("perfiles").toArray()) as Fila[]),
    sesiones: orden((await db.table("sesiones").toArray()) as Fila[]),
    respuestas: orden((await db.table("respuestas").toArray()) as Fila[]),
    progreso: orden((await db.table("progreso_leccion").toArray()) as Fila[]),
    medallas: orden((await db.table("medallas_perfil").toArray()) as Fila[]),
    resultados_juego: orden((await db.table("resultados_juego").toArray()) as Fila[]),
  };
}
async function filasMedallas(nombre: string, perfilId: string) {
  return ((await base(nombre).table("medallas_perfil").toArray()) as Fila[])
    .filter((f) => f.perfil_id === perfilId)
    .sort((a, b) => String(a.medalla_id).localeCompare(String(b.medalla_id)));
}
/** Siembra filas de progreso completadas, como las de un perfil de antes de este lote. */
async function sembrarHechas(nombre: string, perfilId: string, lecciones: string[]) {
  await base(nombre)
    .table("progreso_leccion")
    .bulkAdd(
      lecciones.map((leccion_id) => ({
        perfil_id: perfilId,
        leccion_id,
        estado: "completada",
        mejor_comprension: null,
        intentos: 1,
        completada_en: "2026-12-20T14:00:00.000Z",
      })),
    );
}
/** Siembra una sesión guardada (con todos sus campos). */
async function sembrarSesion(nombre: string, perfilId: string, sesion: SesionNueva) {
  await base(nombre)
    .table("sesiones")
    .add({ ...sesion, id: `sembrada-${Math.random().toString(36).slice(2)}`, perfil_id: perfilId });
}
async function sembrarMedalla(
  nombre: string,
  perfilId: string,
  medalla_id: string,
  obtenida_en = "2026-12-20T14:00:00.000Z",
) {
  await base(nombre).table("medallas_perfil").add({ perfil_id: perfilId, medalla_id, obtenida_en });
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

// ====================================================================================

describe("obtenerMedallas", () => {
  it("un perfil nuevo no tiene medallas", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r);
    expect(await r.obtenerMedallas(ana.id)).toEqual({ ok: true, valor: [] });
  });

  it("devuelve { medalla_id, obtenida_en } de las filas guardadas de ESE perfil", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await sembrarMedalla(nombre, ana.id, "racha-3", "2027-01-02T14:00:00.000Z");
    await sembrarMedalla(nombre, ana.id, "primera-lectura", "2026-12-30T14:00:00.000Z");
    await sembrarMedalla(nombre, beto.id, "racha-7");
    expect(await medallas(r, ana.id)).toEqual([
      { medalla_id: "primera-lectura", obtenida_en: "2026-12-30T14:00:00.000Z" },
      { medalla_id: "racha-3", obtenida_en: "2027-01-02T14:00:00.000Z" },
    ]);
  });

  it("una fila con un id que no está en el catálogo (respaldo viejo) no se devuelve, pero no se borra", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarMedalla(nombre, ana.id, "m1");
    await sembrarMedalla(nombre, ana.id, "racha-3");
    expect((await medallas(r, ana.id)).map((m) => m.medalla_id)).toEqual(["racha-3"]);
    expect((await filasMedallas(nombre, ana.id)).map((f) => f.medalla_id)).toEqual([
      "m1",
      "racha-3",
    ]);
  });

  it("no escribe nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarHechas(nombre, ana.id, ["u0-l1", "u0-l2", "u0-l3"]);
    const antes = await tablas(nombre);
    await r.obtenerMedallas(ana.id);
    expect(await tablas(nombre)).toEqual(antes);
  });

  it("sin IndexedDB: no_disponible y no lanza", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    const r = repo(nombreUnico());
    expect(await r.obtenerMedallas("x")).toEqual({ ok: false, error: "no_disponible" });
    expect(await r.revisarMedallas("x")).toEqual({ ok: false, error: "no_disponible" });
  });
});

// ====================================================================================

describe("revisarMedallas: las que ya cumple el historial, sin celebrar (decisión 2)", () => {
  it("perfil de antes del lote con la Unidad 0 y lecturas: recibe «Primera lectura» y «Unidad completada»", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarHechas(nombre, ana.id, ["u0-l1", "u0-l2", "u0-l3"]);
    await sembrarSesion(nombre, ana.id, elTest());
    expect(await revisar(r, ana.id, D2)).toEqual(["primera-lectura", "unidad-completada"]);
    expect(await medallas(r, ana.id)).toEqual([
      { medalla_id: "primera-lectura", obtenida_en: new Date(D2).toISOString() },
      { medalla_id: "unidad-completada", obtenida_en: new Date(D2).toISOString() },
    ]);
  });

  it("es idempotente: la segunda vez devuelve [] y no cambia nada (ni la fecha)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarHechas(nombre, ana.id, ["u0-l1", "u0-l2", "u0-l3"]);
    await revisar(r, ana.id, D2);
    const antes = await tablas(nombre);
    expect(await revisar(r, ana.id, D3)).toEqual([]);
    expect(await tablas(nombre)).toEqual(antes);
  });

  it("solo da las que faltan: una ya guardada no se repite ni cambia su fecha", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarSesion(nombre, ana.id, elTest());
    await sembrarHechas(nombre, ana.id, ["u0-l1", "u0-l2", "u0-l3"]);
    await sembrarMedalla(nombre, ana.id, "primera-lectura", "2026-12-20T14:00:00.000Z");
    expect(await revisar(r, ana.id)).toEqual(["unidad-completada"]);
    const filas = await filasMedallas(nombre, ana.id);
    expect(filas).toHaveLength(2);
    expect(filas[0]).toMatchObject({
      medalla_id: "primera-lectura",
      obtenida_en: "2026-12-20T14:00:00.000Z",
    });
  });

  it("usa la racha máxima guardada, el punto de partida y las lecturas", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await base(nombre)
      .table("perfiles")
      .update(ana.id, { racha_actual: 1, racha_maxima: 8, ultima_actividad: "2027-01-03" });
    await sembrarSesion(nombre, ana.id, elTest({ ppm_efectiva: 100 }));
    await sembrarSesion(
      nombre,
      ana.id,
      luciernaga({ ppm_efectiva: 130, comprension_pct: 100, creado_en: D1_TARDE }),
    );
    expect(await revisar(r, ana.id)).toEqual([
      "primera-lectura",
      "racha-3",
      "racha-7",
      "comprension-perfecta",
      "mejora-20",
    ]);
  });

  it("revisarMedallas también toma como base solo el test inicial (no un test final más reciente)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarSesion(nombre, ana.id, elTest({ ppm_efectiva: 100 }));
    await sembrarSesion(
      nombre,
      ana.id,
      elTest({ texto_id: "test-final", leccion_id: null, ppm_efectiva: 200, creado_en: D1_TARDE }),
    );
    await sembrarSesion(nombre, ana.id, luciernaga({ ppm_efectiva: 125, creado_en: D2 }));
    expect(await revisar(r, ana.id, D3)).toContain("mejora-20");
  });

  it("el test de lectura no da «Leí sin ayuda» (decisión 1)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarSesion(nombre, ana.id, elTest());
    expect(await revisar(r, ana.id)).toEqual(["primera-lectura"]);
  });

  it("sin historial: [] y no escribe nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    const antes = await tablas(nombre);
    expect(await revisar(r, ana.id)).toEqual([]);
    expect(await tablas(nombre)).toEqual(antes);
  });

  it("no toca la XP, la racha ni la meta del perfil", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await base(nombre).table("perfiles").update(ana.id, {
      xp_total: 55,
      racha_actual: 3,
      racha_maxima: 3,
      ultima_actividad: "2027-01-03",
    });
    const perfilAntes = (await tablas(nombre)).perfiles;
    expect(await revisar(r, ana.id)).toEqual(["racha-3"]);
    expect((await tablas(nombre)).perfiles).toEqual(perfilAntes);
  });

  it("perfil que no existe: perfil_inexistente, sin escribir nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await crear(r);
    const antes = await tablas(nombre);
    relojEn(D2);
    expect(await r.revisarMedallas("no-existe")).toEqual({
      ok: false,
      error: "perfil_inexistente",
    });
    expect(await tablas(nombre)).toEqual(antes);
  });

  it("no toca a otros perfiles", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await sembrarHechas(nombre, ana.id, ["u0-l1", "u0-l2", "u0-l3"]);
    await sembrarHechas(nombre, beto.id, ["u0-l1"]);
    await revisar(r, ana.id);
    expect(await filasMedallas(nombre, beto.id)).toEqual([]);
    expect(await revisar(r, beto.id)).toEqual([]);
  });

  it("si la escritura falla: cuota_llena y no queda ninguna medalla", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarHechas(nombre, ana.id, ["u0-l1", "u0-l2", "u0-l3"]);
    const antes = await tablas(nombre);
    romperEscrituras(nombre, "medallas_perfil");
    relojEn(D2);
    expect(await r.revisarMedallas(ana.id)).toEqual({ ok: false, error: "cuota_llena" });
    vi.restoreAllMocks();
    expect(await tablas(nombre)).toEqual(antes);
  });

  it("dos revisiones a la vez (dos pestañas): cada medalla queda una sola vez", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const otra = repo(nombre);
    const ana = await crear(r);
    await sembrarHechas(nombre, ana.id, ["u0-l1", "u0-l2", "u0-l3"]);
    relojEn(D2);
    const [a, b] = await Promise.all([r.revisarMedallas(ana.id), otra.revisarMedallas(ana.id)]);
    if (!a.ok || !b.ok) throw new Error("las dos debían responder");
    expect([...a.valor, ...b.valor]).toEqual(["unidad-completada"]);
    expect(await filasMedallas(nombre, ana.id)).toHaveLength(1);
  });
});

// ====================================================================================

describe("guardarLectura: medallas_nuevas en el premio, en la misma transacción", () => {
  it("la primera lectura: medallas_nuevas ['primera-lectura'] y la fila con obtenida_en", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    const premio = await leer(r, ana.id, luciernaga());
    expect(premio.medallas_nuevas).toEqual(["primera-lectura"]);
    expect(await filasMedallas(nombre, ana.id)).toEqual([
      { perfil_id: ana.id, medalla_id: "primera-lectura", obtenida_en: D1 },
    ]);
  });

  it("el test de lectura también da «Primera lectura», pero no «Leí sin ayuda»", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r);
    const premio = await leer(r, ana.id, elTest(), "u0-l1");
    expect(premio.medallas_nuevas).toEqual(["primera-lectura"]);
  });

  it("una medalla nunca se repite: la segunda lectura no trae «Primera lectura» y la fila no cambia", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await leer(r, ana.id, luciernaga());
    const otra = await leer(r, ana.id, luciernaga({ texto_id: "practica-2", creado_en: D1_TARDE }));
    expect(otra.medallas_nuevas).toEqual([]);
    expect(await filasMedallas(nombre, ana.id)).toEqual([
      { perfil_id: ana.id, medalla_id: "primera-lectura", obtenida_en: D1 },
    ]);
  });

  it("varias a la vez, en el orden del catálogo: 5 de 5 a 320 PPM da Primera lectura, Rápido y claro y Comprensión perfecta", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r);
    const premio = await leer(
      r,
      ana.id,
      luciernaga({ ppm: 320, comprension_pct: 100, ppm_efectiva: 320 }),
    );
    expect(premio.medallas_nuevas).toEqual([
      "primera-lectura",
      "rapido-y-claro",
      "comprension-perfecta",
    ]);
  });

  it("5 de 5 no fiable: no da «Comprensión perfecta» ni «Rápido y claro»", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r);
    const premio = await leer(
      r,
      ana.id,
      luciernaga({ ppm: 3000, comprension_pct: 100, ppm_efectiva: 3000, fiable: false }),
      { id: "u1-l1", aprobada: false },
    );
    expect(premio.medallas_nuevas).toEqual(["primera-lectura"]);
  });

  it("5 de 5 en modo automático: no da «Comprensión perfecta» ni «Rápido y claro»", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r);
    const premio = await leer(
      r,
      ana.id,
      luciernaga({
        modo: "automatico",
        ppm: 350,
        ppm_configurada: 350,
        comprension_pct: 100,
        ppm_efectiva: 350,
      }),
    );
    expect(premio.medallas_nuevas).toEqual(["primera-lectura"]);
  });

  it("«Mejora del 20 %»: una lectura con 120 de PPM efectiva sobre un punto de partida de 100", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r);
    await leer(r, ana.id, elTest({ ppm_efectiva: 100 }), "u0-l1");
    const debajo = await leer(r, ana.id, luciernaga({ ppm_efectiva: 119, creado_en: D1_TARDE }));
    expect(debajo.medallas_nuevas).toEqual([]);
    const premio = await leer(r, ana.id, luciernaga({ ppm_efectiva: 120, creado_en: D2 }));
    expect(premio.medallas_nuevas).toEqual(["mejora-20"]);
  });

  // Arreglo del revisor del Bolt 025: la base es SOLO el test inicial (texto_id "test-inicial",
  // es_test true), igual que obtenerPuntoDePartida. Otro test (el futuro test final) no cuenta.
  it("otro test más reciente y con PPM efectiva alta (test final) no es la base: 125 sobre el test inicial de 100 la gana", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await leer(r, ana.id, elTest({ ppm_efectiva: 100 }), "u0-l1");
    await sembrarSesion(
      nombre,
      ana.id,
      elTest({
        texto_id: "test-final",
        leccion_id: null,
        ppm_efectiva: 200,
        creado_en: D1_TARDE,
      }),
    );
    const premio = await leer(r, ana.id, luciernaga({ ppm_efectiva: 125, creado_en: D2 }));
    expect(premio.medallas_nuevas).toContain("mejora-20");
  });

  it("solo con otro test (sin test inicial) no hay base: una lectura de 300 no da «Mejora del 20 %»", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarSesion(
      nombre,
      ana.id,
      elTest({ texto_id: "test-final", leccion_id: null, ppm_efectiva: 50 }),
    );
    const premio = await leer(r, ana.id, luciernaga({ ppm_efectiva: 300, creado_en: D2 }));
    expect(premio.medallas_nuevas).not.toContain("mejora-20");
  });

  it("sin punto de partida, una lectura muy rápida y entendida no da «Mejora del 20 %»", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r);
    const premio = await leer(r, ana.id, luciernaga({ ppm_efectiva: 400 }));
    expect(premio.medallas_nuevas).not.toContain("mejora-20");
  });

  it("la racha se evalúa DESPUÉS de actualizarla: ayer 2 días, hoy sube a 3 y gana «Racha de 3 días»", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await leer(r, ana.id, luciernaga({ creado_en: D1 })); // primera lectura
    await base(nombre).table("perfiles").update(ana.id, {
      racha_actual: 2,
      racha_maxima: 2,
      ultima_actividad: "2027-01-05",
    });
    const premio = await leer(r, ana.id, luciernaga({ creado_en: D3 }));
    expect(premio).toMatchObject({ racha_actual: 3, racha_subio: true });
    expect(premio.medallas_nuevas).toEqual(["racha-3"]);
    expect((await filasMedallas(nombre, ana.id)).map((f) => f.medalla_id)).toEqual([
      "primera-lectura",
      "racha-3",
    ]);
  });

  it("una medalla nunca se pierde: la racha se corta y «Racha de 3 días» sigue guardada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await base(nombre).table("perfiles").update(ana.id, {
      racha_actual: 3,
      racha_maxima: 3,
      ultima_actividad: "2026-12-20",
    });
    await sembrarMedalla(nombre, ana.id, "racha-3", "2026-12-20T14:00:00.000Z");
    const premio = await leer(r, ana.id, luciernaga({ creado_en: D1 }));
    expect(premio.racha_actual).toBe(1);
    expect(premio.medallas_nuevas).toEqual(["primera-lectura"]);
    expect(await medallas(r, ana.id)).toEqual([
      { medalla_id: "primera-lectura", obtenida_en: D1 },
      { medalla_id: "racha-3", obtenida_en: "2026-12-20T14:00:00.000Z" },
    ]);
  });

  it("una medalla guardada cuya condición ya no se cumple (p. ej. de un respaldo) no se borra ni se repite", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarMedalla(nombre, ana.id, "rapido-y-claro", "2026-12-21T14:00:00.000Z");
    const premio = await leer(r, ana.id, luciernaga());
    expect(premio.medallas_nuevas).toEqual(["primera-lectura"]);
    expect((await medallas(r, ana.id)).map((m) => m.medalla_id)).toEqual([
      "primera-lectura",
      "rapido-y-claro",
    ]);
  });

  it("una lectura que termina la Unidad 1 (Capítulo guiado aprobado) da «Unidad completada»", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarHechas(nombre, ana.id, ["u1-l1", "u1-l2", "u1-l3"]);
    const premio = await leer(
      r,
      ana.id,
      luciernaga({ texto_id: "cap1-misterio", leccion_id: "u1-l4" }),
      { id: "u1-l4", aprobada: true },
    );
    expect(premio.medallas_nuevas).toEqual(["primera-lectura", "unidad-completada"]);
  });

  it("una lectura no aprobada de la última lección NO completa la unidad", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarHechas(nombre, ana.id, ["u1-l1", "u1-l2", "u1-l3"]);
    const premio = await leer(
      r,
      ana.id,
      luciernaga({ texto_id: "cap1-misterio", leccion_id: "u1-l4", comprension_pct: 20 }),
      { id: "u1-l4", aprobada: false },
    );
    expect(premio.medallas_nuevas).not.toContain("unidad-completada");
  });

  for (const tabla of ["medallas_perfil", "sesiones", "perfiles"]) {
    it(`si falla la escritura en ${tabla}: error, sin lectura, sin XP y sin ninguna medalla`, async () => {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const ana = await crear(r);
      await sembrarHechas(nombre, ana.id, ["u0-l1", "u0-l2"]);
      const antes = await tablas(nombre);
      romperEscrituras(nombre, tabla);
      relojEn(D1);
      const res = await r.guardarLectura(
        ana.id,
        luciernaga({ comprension_pct: 100, ppm: 320, ppm_efectiva: 320 }),
        RESPUESTAS,
        { id: "u1-l1", aprobada: true },
      );
      expect(res).toEqual({ ok: false, error: "cuota_llena" });
      vi.restoreAllMocks();
      expect(await tablas(nombre)).toEqual(antes);
    });
  }

  it("dos lecturas a la vez (dos pestañas): «Primera lectura» se anuncia y se guarda una sola vez", async () => {
    for (let i = 0; i < 3; i++) {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const otra = repo(nombre);
      const ana = await crear(r);
      relojEn(D1);
      const [a, b] = await Promise.all([
        r.guardarLectura(ana.id, luciernaga(), RESPUESTAS, { id: "u1-l1", aprobada: true }),
        otra.guardarLectura(ana.id, luciernaga({ texto_id: "practica-2" }), RESPUESTAS, {
          id: "u1-l1",
          aprobada: true,
        }),
      ]);
      if (!a.ok || !b.ok) throw new Error("las dos debían guardarse");
      expect([...a.valor.premio.medallas_nuevas, ...b.valor.premio.medallas_nuevas]).toEqual([
        "primera-lectura",
      ]);
      expect(await filasMedallas(nombre, ana.id)).toHaveLength(1);
    }
  });

  it("las medallas ganadas salen en el respaldo del perfil", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r);
    await leer(r, ana.id, luciernaga());
    const res = await r.leerParaRespaldo([ana.id]);
    if (!res.ok) throw new Error(res.error);
    expect(res.valor[0]?.medallas_perfil).toEqual([
      { perfil_id: ana.id, medalla_id: "primera-lectura", obtenida_en: D1 },
    ]);
  });
});

// ====================================================================================

describe("completarLeccion: medallas_nuevas", () => {
  it("completar «Mi meta» con la Unidad 0 casi hecha da «Unidad completada»", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarHechas(nombre, ana.id, ["u0-l1", "u0-l2"]);
    const premio = await completar(r, ana.id, "u0-l3", D1);
    expect(premio.medallas_nuevas).toEqual(["unidad-completada"]);
    expect(await filasMedallas(nombre, ana.id)).toEqual([
      { perfil_id: ana.id, medalla_id: "unidad-completada", obtenida_en: D1 },
    ]);
    // Repetirla ya no la trae.
    expect((await completar(r, ana.id, "u0-l3", D1_TARDE)).medallas_nuevas).toEqual([]);
  });

  it("justo debajo: completar la segunda de tres lecciones no da nada", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r);
    await completar(r, ana.id, "u0-l1", D1);
    expect((await completar(r, ana.id, "u0-l2", D1_TARDE)).medallas_nuevas).toEqual([]);
  });

  it("la racha se evalúa después de actualizarla: 6 días ayer, 7 hoy da «Racha de 7 días» (y la de 3, si faltaba)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await base(nombre).table("perfiles").update(ana.id, {
      racha_actual: 6,
      racha_maxima: 6,
      ultima_actividad: "2027-01-03",
    });
    await sembrarMedalla(nombre, ana.id, "racha-3");
    const premio = await completar(r, ana.id, "u0-l2", D1);
    expect(premio.racha_actual).toBe(7);
    expect(premio.medallas_nuevas).toEqual(["racha-7"]);
  });

  it("si falla la escritura de la medalla: nada cambia (ni la lección, ni la XP)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarHechas(nombre, ana.id, ["u0-l1", "u0-l2"]);
    const antes = await tablas(nombre);
    romperEscrituras(nombre, "medallas_perfil");
    relojEn(D1);
    expect(await r.completarLeccion(ana.id, "u0-l3", { comprension: null, cuando: D1 })).toEqual({
      ok: false,
      error: "cuota_llena",
    });
    vi.restoreAllMocks();
    expect(await tablas(nombre)).toEqual(antes);
  });
});

// ====================================================================================

describe("guardarJuego: medallas_nuevas", () => {
  it("un juego no es una lectura: no da «Primera lectura»", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r);
    expect((await jugar(r, ana.id, dedo())).medallas_nuevas).toEqual([]);
  });

  it("el juego que completa la Unidad 1 da «Unidad completada»", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarHechas(nombre, ana.id, ["u1-l1", "u1-l2", "u1-l4"]);
    const premio = await jugar(r, ana.id, dedo({ leccion_id: "u1-l3" }));
    expect(premio.medallas_nuevas).toEqual(["unidad-completada"]);
    expect((await filasMedallas(nombre, ana.id)).map((f) => f.medalla_id)).toEqual([
      "unidad-completada",
    ]);
  });

  it("si falla la escritura de la medalla: ni resultado de juego, ni lección, ni XP", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r);
    await sembrarHechas(nombre, ana.id, ["u1-l1", "u1-l2", "u1-l4"]);
    const antes = await tablas(nombre);
    romperEscrituras(nombre, "medallas_perfil");
    relojEn(D1);
    expect(await r.guardarJuego(ana.id, dedo({ leccion_id: "u1-l3" }))).toEqual({
      ok: false,
      error: "cuota_llena",
    });
    vi.restoreAllMocks();
    expect(await tablas(nombre)).toEqual(antes);
  });
});

// ====================================================================================

describe("modo temporal: las medallas viven solo en la memoria", () => {
  async function temporal() {
    const r = await crearRepositorioTemporal();
    cierres.push(() => r.cerrar());
    return r;
  }

  it("guardarLectura da la medalla, obtenerMedallas la lee y revisarMedallas no repite nada", async () => {
    const r = await temporal();
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    const id = creado.valor.id;
    relojEn(D1);
    const res = await r.guardarLectura(id, luciernaga({ comprension_pct: 100 }), RESPUESTAS, {
      id: "u1-l1",
      aprobada: true,
    });
    if (!res.ok) throw new Error(res.error);
    expect(res.valor.premio.medallas_nuevas).toEqual(["primera-lectura", "comprension-perfecta"]);
    const leidas = await r.obtenerMedallas(id);
    if (!leidas.ok) throw new Error(leidas.error);
    expect(leidas.valor.map((m) => m.medalla_id).sort()).toEqual([
      "comprension-perfecta",
      "primera-lectura",
    ]);
    expect(await r.revisarMedallas(id)).toEqual({ ok: true, valor: [] });
    const juego = await r.guardarJuego(id, dedo());
    expect(juego.ok && juego.valor.medallas_nuevas).toEqual([]);
    const meta = await r.completarLeccion(id, "u0-l3", { comprension: null, cuando: D1 });
    expect(meta.ok && meta.valor.medallas_nuevas).toEqual([]);
  });

  it("nada llega al dispositivo y otra memoria empieza sin medallas", async () => {
    const r = await temporal();
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    relojEn(D1);
    await r.guardarLectura(creado.valor.id, luciernaga(), RESPUESTAS, {
      id: "u1-l1",
      aprobada: true,
    });
    expect((await indexedDB.databases()).some((b) => b.name === NOMBRE_BASE)).toBe(false);
    const otra = await temporal();
    const res = await otra.obtenerMedallas(creado.valor.id);
    if (res.ok) expect(res.valor).toEqual([]);
    else expect(res.error).toBe("perfil_inexistente");
  });
});
