// @QA Bolt 018, historia 2: guardarLectura y obtenerPuntoDePartida de RepositorioProgreso sobre
// IndexedDB simulada. Escritas antes de implementar (D-31). Firmas (docs/bolts/018-test-de-lectura.md,
// sección 4):
//   guardarLectura(perfilId, sesion: Omit<Sesion, "id" | "perfil_id">,
//                  respuestas: Omit<Respuesta, "id" | "sesion_id">[], leccionId: string | null)
//     -> Promise<Resultado<Sesion>>
//   obtenerPuntoDePartida(perfilId) -> Promise<Resultado<Sesion | null>>
//
// Interpretaciones fijadas:
// - UNA transacción: la sesión (id nuevo), sus respuestas (cada una con id nuevo y sesion_id de la
//   sesión) y, si leccionId no es null, la lección completada como completarLeccion, con
//   comprension = comprension_pct y cuando = sesion.creado_en. Si algo falla no queda nada escrito.
// - Ajuste tras la revisión del Bolt 017: también deja `perfil.ultima_actividad` en el día LOCAL
//   (AAAA-MM-DD) de `sesion.creado_en`, haya lección o no. No toca XP ni racha.
// - Perfil que no existe: perfil_inexistente sin escribir nada.
// - obtenerPuntoDePartida: la sesión con es_test = true más reciente (por creado_en) de ese perfil,
//   o null. Las sesiones que no son test no cuentan. No escribe nada.
// - El respaldo lleva la sesión y sus respuestas, y al importarlo en una base limpia vuelven igual,
//   también con los campos null del test sin guía (tamano_salto, palabras_por_grupo_media,
//   ppm_configurada) y con ppm null (tiempo cero).
//
// Bolt 020 (docs/bolts/020-luciernaga-y-nota-minima.md, sección 4): el último argumento pasa a ser
// `leccion: string | { id: string; aprobada: boolean } | null`. Un string equivale a
// { id, aprobada: true } (el test de lectura sigue igual). Con aprobada: false, en la MISMA
// transacción: si la lección no está completada queda «en_curso», con intentos + 1, la mayor
// comprensión y completada_en null; si ya estaba completada sigue completada (con intentos + 1 y la
// mayor comprensión, sin cambiar completada_en). En los dos casos se anota la actividad del día.
// La ruta incluye ahora la Unidad 1 (4 lecciones, bloqueadas hasta terminar la Unidad 0).
//
// Bolt 023 (docs/bolts/023-xp-y-racha.md, sección 4): guardarLectura pasa a devolver
// Resultado<{ sesion: Sesion; premio: Premio }>. En la MISMA transacción suma la XP y actualiza la
// racha (día local de `sesion.creado_en`, reloj inyectado). Cómo se decide la XP:
// - `leccion` como { id, aprobada } es una lectura CON mini test: xpDeActividad({ tipo: "lectura",
//   aprobada, comprensionPct: sesion.comprension_pct }) -> 10/15/20 si aprueba (cada vez, también
//   como práctica de una lección ya completada), 0 si no.
// - `leccion` como id suelto (string: el test de lectura, u0-l1) cuenta como lección SIN mini test:
//   10 la primera vez que se completa, 0 si ya estaba completada.
// - `leccion` null: 0 XP.
// - En todos los casos la lectura guardada cuenta para la racha (decisión 2), aunque no apruebe.
// - Arreglo del revisor del lote B: una sesión con fiable = false no cuenta para mejor_comprension
//   (la fila de progreso se actualiza igual: intentos y estado; la sesión guarda su comprensión).
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CURSO } from "../contenido/curso";
import { estadoDeLaRuta } from "../curso/ruta";
import type { Perfil, Premio, RepositorioProgreso, Respuesta, Sesion } from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { crearRepositorio } from "../datos/repositorio";
import { analizarRespaldo } from "../respaldo/analizar";
import { armarRespaldo } from "../respaldo/armar";
import { hayProgresoSinRespaldo } from "../respaldo/pendiente";

type Repo = RepositorioProgreso & { cerrar(): void };
type Fila = Record<string, unknown>;
type SesionNueva = Omit<Sesion, "id" | "perfil_id">;
type RespuestaNueva = Omit<Respuesta, "id" | "sesion_id">;
type LeccionGuardada = string | { id: string; aprobada: boolean } | null;
/** Las 4 lecciones de la Unidad 1, bloqueadas (mientras la Unidad 0 no está completa). */
const U1_BLOQUEADA = ["u1-l1", "u1-l2", "u1-l3", "u1-l4"].map((leccionId) => ({
  leccionId,
  estado: "bloqueada" as const,
}));

const T1 = "2027-01-03T15:00:00.000Z";
const T2 = "2027-01-04T15:00:00.000Z";

let n = 0;
const nombreUnico = () => `lect-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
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
function diaLocal(iso: string): string {
  const d = new Date(iso);
  const dos = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

/** La sesión del test tal como la arma la pantalla (4 de 5 en 2 minutos). */
function sesionDelTest(cambios: Partial<SesionNueva> = {}): SesionNueva {
  return {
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
    creado_en: T1,
    ...cambios,
  };
}
const RESPUESTAS: RespuestaNueva[] = [
  { pregunta_id: "test-inicial-1", opcion_elegida: 1, correcta: true },
  { pregunta_id: "test-inicial-2", opcion_elegida: 2, correcta: true },
  { pregunta_id: "test-inicial-3", opcion_elegida: 3, correcta: true },
  { pregunta_id: "test-inicial-4", opcion_elegida: 2, correcta: false },
  { pregunta_id: "test-inicial-5", opcion_elegida: 1, correcta: true },
];

async function guardar(
  r: Repo,
  perfilId: string,
  sesion: SesionNueva = sesionDelTest(),
  respuestas: RespuestaNueva[] = RESPUESTAS,
  leccionId: string | null = "u0-l1",
): Promise<Sesion> {
  const res = await r.guardarLectura(perfilId, sesion, respuestas, leccionId);
  if (!res.ok) throw new Error(`no se pudo guardar la lectura: ${res.error}`);
  return res.valor.sesion;
}

async function tablas(nombre: string) {
  const db = base(nombre);
  return {
    perfiles: (await db.table("perfiles").toArray()) as Fila[],
    sesiones: (await db.table("sesiones").toArray()) as Fila[],
    respuestas: (await db.table("respuestas").toArray()) as Fila[],
    progreso: (await db.table("progreso_leccion").toArray()) as Fila[],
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

describe("guardarLectura: lo que guarda", () => {
  it("devuelve la sesión con un id nuevo, el perfil y los mismos datos", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const s = await guardar(r, ana.id);
    expect(typeof s.id).toBe("string");
    expect(s.id.length).toBeGreaterThan(0);
    expect(s).toEqual({ ...sesionDelTest(), id: s.id, perfil_id: ana.id });
  });

  it("la sesión guardada es la devuelta, con es_test, sin guía y en modo libre", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const s = await guardar(r, ana.id);
    const { sesiones } = await tablas(nombre);
    expect(sesiones).toEqual([s]);
    expect(sesiones[0]).toMatchObject({
      es_test: true,
      con_guia: false,
      modo: "libre",
      tamano_salto: null,
      palabras_por_grupo_media: null,
      ppm_configurada: null,
    });
  });

  it("guarda las 5 respuestas, cada una con id propio y el sesion_id de la sesión", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const s = await guardar(r, ana.id);
    const { respuestas } = await tablas(nombre);
    expect(respuestas).toHaveLength(5);
    expect(new Set(respuestas.map((x) => x.id)).size).toBe(5);
    for (const x of respuestas) {
      expect(typeof x.id).toBe("string");
      expect((x.id as string).length).toBeGreaterThan(0);
      expect(x.sesion_id).toBe(s.id);
    }
    const sinIds = respuestas
      .map(({ id: _i, sesion_id: _s, ...resto }) => resto)
      .sort((a, b) => String(a.pregunta_id).localeCompare(String(b.pregunta_id)));
    expect(sinIds).toEqual(RESPUESTAS);
  });

  it("con leccionId marca la lección completada con la comprensión y la fecha de la sesión", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await guardar(r, ana.id);
    const prog = await r.obtenerProgreso(ana.id);
    if (!prog.ok) throw new Error(prog.error);
    expect(prog.valor).toEqual([
      {
        perfil_id: ana.id,
        leccion_id: "u0-l1",
        estado: "completada",
        mejor_comprension: 80,
        intentos: 1,
        completada_en: T1,
      },
    ]);
    // La ruta avanza: el test hecho y «Detective de hábitos» como actual.
    expect(estadoDeLaRuta(CURSO, prog.valor)).toEqual([
      { leccionId: "u0-l1", estado: "hecha" },
      { leccionId: "u0-l2", estado: "actual" },
      { leccionId: "u0-l3", estado: "bloqueada" },
      ...U1_BLOQUEADA,
    ]);
  });

  it("comprensión 0 (0 de 5) también completa la lección, con 0 (no null)", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await guardar(
      r,
      ana.id,
      sesionDelTest({ comprension_pct: 0, ppm_efectiva: 0 }),
      RESPUESTAS.map((x) => ({ ...x, correcta: false })),
    );
    const prog = await r.obtenerProgreso(ana.id);
    if (!prog.ok) throw new Error(prog.error);
    expect(prog.valor[0]).toMatchObject({ estado: "completada", mejor_comprension: 0 });
  });

  it("con leccionId null guarda la sesión y las respuestas sin tocar el progreso", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const s = await guardar(r, ana.id, sesionDelTest({ leccion_id: null }), RESPUESTAS, null);
    const t = await tablas(nombre);
    expect(t.sesiones).toEqual([s]);
    expect(t.respuestas).toHaveLength(5);
    expect(t.progreso).toEqual([]);
  });

  it("deja ultima_actividad en el día local de la sesión (con lección y sin ella); Bolt 023: con XP y racha", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await guardar(r, ana.id);
    await guardar(r, beto.id, sesionDelTest({ creado_en: T2, leccion_id: null }), RESPUESTAS, null);
    const db = base(nombre);
    // El test de lectura (id suelto) es una lección sin mini test: 10 XP la primera vez.
    expect(await db.table("perfiles").get(ana.id)).toMatchObject({
      ultima_actividad: diaLocal(T1),
      xp_total: 10,
      racha_actual: 1,
      racha_maxima: 1,
    });
    // Sin lección: 0 XP, pero la lectura cuenta para la racha.
    expect(await db.table("perfiles").get(beto.id)).toMatchObject({
      ultima_actividad: diaLocal(T2),
      xp_total: 0,
      racha_actual: 1,
    });
  });

  it("perfil ya respaldado: guardar el test otro día hace que haya progreso sin respaldo", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    expect((await r.marcarRespaldo([ana.id], "2027-01-01T12:00:00.000Z")).ok).toBe(true);
    await guardar(r, ana.id);
    const p = await r.obtenerPerfil(ana.id);
    if (!p.ok || !p.valor) throw new Error("no se pudo leer el perfil");
    expect(hayProgresoSinRespaldo([p.valor])).toBe(true);
  });

  it("dos lecturas guardadas: ids de sesión y de respuestas distintos, nada se pisa", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const a = await guardar(r, ana.id);
    const b = await guardar(r, ana.id, sesionDelTest({ creado_en: T2 }));
    expect(a.id).not.toBe(b.id);
    const t = await tablas(nombre);
    expect(t.sesiones).toHaveLength(2);
    expect(t.respuestas).toHaveLength(10);
    expect(new Set(t.respuestas.map((x) => x.id)).size).toBe(10);
    expect(t.respuestas.filter((x) => x.sesion_id === a.id)).toHaveLength(5);
    expect(t.respuestas.filter((x) => x.sesion_id === b.id)).toHaveLength(5);
  });

  it("dos guardados a la vez (doble toque o dos pestañas): los dos quedan completos", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const otra = repo(nombre);
    const ana = await crear(r, "Ana");
    const [a, b] = await Promise.all([
      r.guardarLectura(ana.id, sesionDelTest(), RESPUESTAS, "u0-l1"),
      otra.guardarLectura(ana.id, sesionDelTest({ creado_en: T2 }), RESPUESTAS, "u0-l1"),
    ]);
    expect(a.ok && b.ok).toBe(true);
    const t = await tablas(nombre);
    expect(t.sesiones).toHaveLength(2);
    expect(t.respuestas).toHaveLength(10);
    expect(t.progreso[0]).toMatchObject({ intentos: 2 });
  });

  it("tiempo cero: la sesión se guarda con ppm y ppm_efectiva null", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const s = await guardar(
      r,
      ana.id,
      sesionDelTest({ tiempo_ms: 0, ppm: null, ppm_efectiva: null }),
    );
    expect(s).toMatchObject({ tiempo_ms: 0, ppm: null, ppm_efectiva: null });
    expect((await tablas(nombre)).sesiones[0]).toMatchObject({ ppm: null, ppm_efectiva: null });
  });

  it("después del test, tieneProgreso es true (borrar ofrece un respaldo antes)", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    expect(await r.tieneProgreso(ana.id)).toEqual({ ok: true, valor: false });
    await guardar(r, ana.id);
    expect(await r.tieneProgreso(ana.id)).toEqual({ ok: true, valor: true });
  });
});

describe("guardarLectura: perfil inexistente y fallos (nada a medias)", () => {
  it("perfil que no existe: perfil_inexistente y no escribe nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await crear(r, "Ana");
    const res = await r.guardarLectura("no-existe", sesionDelTest(), RESPUESTAS, "u0-l1");
    expect(res).toEqual({ ok: false, error: "perfil_inexistente" });
    const t = await tablas(nombre);
    expect(t.sesiones).toEqual([]);
    expect(t.respuestas).toEqual([]);
    expect(t.progreso).toEqual([]);
  });

  it("perfil recién borrado: perfil_inexistente y nada huérfano", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await r.borrarPerfil(ana.id);
    const res = await r.guardarLectura(ana.id, sesionDelTest(), RESPUESTAS, "u0-l1");
    expect(res).toEqual({ ok: false, error: "perfil_inexistente" });
    const t = await tablas(nombre);
    expect([t.sesiones, t.respuestas, t.progreso]).toEqual([[], [], []]);
  });

  it("borrar el perfil a la vez que se guarda (otra pestaña): nunca quedan filas huérfanas", async () => {
    for (let i = 0; i < 5; i++) {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const otra = repo(nombre);
      const ana = await crear(r, "Ana");
      const [guardado] = await Promise.all([
        r.guardarLectura(ana.id, sesionDelTest(), RESPUESTAS, "u0-l1"),
        otra.borrarPerfil(ana.id),
      ]);
      const t = await tablas(nombre);
      expect(t.perfiles, `vuelta ${i + 1}`).toEqual([]);
      expect([t.sesiones, t.respuestas, t.progreso], `vuelta ${i + 1}`).toEqual([[], [], []]);
      if (!guardado.ok) expect(guardado.error).toBe("perfil_inexistente");
    }
  });

  for (const tabla of ["respuestas", "progreso_leccion", "sesiones", "perfiles"]) {
    it(`si falla la escritura en ${tabla} (sin espacio): cuota_llena y no queda nada escrito`, async () => {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const ana = await crear(r, "Ana");
      romperEscrituras(nombre, tabla);
      const res = await r.guardarLectura(ana.id, sesionDelTest(), RESPUESTAS, "u0-l1");
      expect(res).toEqual({ ok: false, error: "cuota_llena" });
      vi.restoreAllMocks();
      const t = await tablas(nombre);
      expect(t.sesiones).toEqual([]);
      expect(t.respuestas).toEqual([]);
      expect(t.progreso).toEqual([]);
      expect(t.perfiles[0]).toMatchObject({ ultima_actividad: null });
      // Y se puede reintentar.
      expect((await r.guardarLectura(ana.id, sesionDelTest(), RESPUESTAS, "u0-l1")).ok).toBe(true);
      expect((await tablas(nombre)).respuestas).toHaveLength(5);
    });
  }

  it("sin IndexedDB (navegador que no deja guardar): no_disponible y no lanza", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    const r = repo(nombreUnico());
    expect(await r.guardarLectura("x", sesionDelTest(), RESPUESTAS, "u0-l1")).toEqual({
      ok: false,
      error: "no_disponible",
    });
    expect(await r.obtenerPuntoDePartida("x")).toEqual({ ok: false, error: "no_disponible" });
  });
});

describe("obtenerPuntoDePartida", () => {
  it("sin test hecho: null", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    expect(await r.obtenerPuntoDePartida(ana.id)).toEqual({ ok: true, valor: null });
  });

  it("con el test hecho: la misma sesión que devolvió guardarLectura (también al reabrir)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const s = await guardar(r, ana.id);
    expect(await r.obtenerPuntoDePartida(ana.id)).toEqual({ ok: true, valor: s });
    r.cerrar();
    expect(await repo(nombre).obtenerPuntoDePartida(ana.id)).toEqual({ ok: true, valor: s });
  });

  it("las lecturas que no son test no cuentan", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await guardar(
      r,
      ana.id,
      sesionDelTest({ es_test: false, con_guia: true, modo: "manual", texto_id: "otro" }),
      RESPUESTAS,
      null,
    );
    expect(await r.obtenerPuntoDePartida(ana.id)).toEqual({ ok: true, valor: null });
    const s = await guardar(r, ana.id);
    await guardar(
      r,
      ana.id,
      sesionDelTest({ es_test: false, creado_en: T2, texto_id: "otro" }),
      RESPUESTAS,
      null,
    );
    expect(await r.obtenerPuntoDePartida(ana.id)).toEqual({ ok: true, valor: s });
  });

  it("si hay más de un test (por ejemplo, desde un respaldo), devuelve el más reciente", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    // El más reciente se guarda primero: no basta con devolver el último escrito.
    const reciente = await guardar(
      r,
      ana.id,
      sesionDelTest({ creado_en: T2, comprension_pct: 60 }),
    );
    await guardar(r, ana.id, sesionDelTest({ creado_en: T1 }));
    expect(await r.obtenerPuntoDePartida(ana.id)).toEqual({ ok: true, valor: reciente });
  });

  it("cada perfil tiene el suyo", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    const s = await guardar(r, ana.id);
    expect(await r.obtenerPuntoDePartida(beto.id)).toEqual({ ok: true, valor: null });
    expect(await r.obtenerPuntoDePartida(ana.id)).toEqual({ ok: true, valor: s });
  });

  it("perfil que no existe: null o perfil_inexistente, sin lanzar", async () => {
    const r = repo(nombreUnico());
    const res = await r.obtenerPuntoDePartida("no-existe");
    if (res.ok) expect(res.valor).toBeNull();
    else expect(res.error).toBe("perfil_inexistente");
  });

  it("no escribe nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const antes = await tablas(nombre);
    await r.obtenerPuntoDePartida(ana.id);
    expect(await tablas(nombre)).toEqual(antes);
  });
});

describe("la lectura, borrar perfil y respaldo", () => {
  it("borrar el perfil borra su sesión y sus respuestas, y no las de los demás", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await guardar(r, ana.id);
    const sb = await guardar(r, beto.id);
    expect((await r.borrarPerfil(ana.id)).ok).toBe(true);
    const t = await tablas(nombre);
    expect(t.sesiones).toEqual([sb]);
    expect(t.respuestas).toHaveLength(5);
    expect(t.respuestas.every((x) => x.sesion_id === sb.id)).toBe(true);
    expect(t.progreso.every((x) => x.perfil_id === beto.id)).toBe(true);
  });

  it("leerParaRespaldo incluye la sesión y sus 5 respuestas con todos sus campos", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const s = await guardar(r, ana.id);
    const leidos = await r.leerParaRespaldo([ana.id]);
    if (!leidos.ok) throw new Error(leidos.error);
    expect(leidos.valor[0]?.sesiones).toEqual([s]);
    expect(leidos.valor[0]?.respuestas).toEqual((await tablas(nombre)).respuestas);
  });

  for (const [caso, sesion] of [
    ["test normal", sesionDelTest()],
    [
      "test con tiempo cero (ppm null) y no fiable",
      sesionDelTest({ tiempo_ms: 0, ppm: null, ppm_efectiva: null, fiable: false }),
    ],
  ] as const) {
    it(`ida y vuelta (${caso}): exportar e importar en una base limpia da el mismo punto de partida`, async () => {
      const origen = nombreUnico();
      const ro = repo(origen);
      const ana = await crear(ro, "Ana");
      const s = await guardar(ro, ana.id, sesion);
      const respuestasOrigen = (await tablas(origen)).respuestas;
      const progresoOrigen = (await tablas(origen)).progreso;

      const leidos = await ro.leerParaRespaldo([ana.id]);
      if (!leidos.ok) throw new Error(leidos.error);
      const texto = JSON.stringify(
        await armarRespaldo(leidos.valor, new Date("2027-01-05T00:00:00.000Z"), "0.1.0"),
      );
      const analisis = await analizarRespaldo(texto, { perfiles: [], ultimaSesionPorPerfil: {} });
      // Los campos null del test sin guía deben pasar la validación del archivo.
      expect(analisis.ok, analisis.ok ? "" : `el archivo propio no pasó: ${analisis.error}`).toBe(
        true,
      );
      if (!analisis.ok) return;
      expect(analisis.informe.perfiles[0]?.resumen.sesiones).toBe(1);

      const destino = nombreUnico();
      const rd = repo(destino);
      expect((await rd.importarRespaldo(analisis.informe, { [ana.id]: "importar" })).ok).toBe(true);
      expect(await rd.obtenerPuntoDePartida(ana.id)).toEqual({ ok: true, valor: s });
      const t = await tablas(destino);
      const orden = (xs: Fila[]) =>
        [...xs].sort((a, b) => String(a.id).localeCompare(String(b.id)));
      expect(orden(t.respuestas)).toEqual(orden(respuestasOrigen));
      expect(t.progreso).toEqual(progresoOrigen);
      const prog = await rd.obtenerProgreso(ana.id);
      if (!prog.ok) throw new Error(prog.error);
      expect(estadoDeLaRuta(CURSO, prog.valor).map((x) => x.estado)).toEqual([
        "hecha",
        "actual",
        "bloqueada",
        ...U1_BLOQUEADA.map((x) => x.estado),
      ]);
    });
  }
});

// ---------- Bolt 020: la nota mínima al guardar (leccion con aprobada) ----------

/** La sesión de Luciérnaga tal como la arma la lección (manual, con guía, salto 2). */
function sesionDeLuciernaga(cambios: Partial<SesionNueva> = {}): SesionNueva {
  return {
    texto_id: "practica-1",
    leccion_id: "u1-l1",
    palabras: 250,
    tiempo_ms: 75_000,
    ppm: 200,
    comprension_pct: 40,
    ppm_efectiva: 80,
    modo: "manual",
    tamano_salto: 2,
    palabras_por_grupo_media: 1.8,
    con_guia: true,
    ppm_configurada: null,
    es_test: false,
    fiable: true,
    creado_en: T1,
    ...cambios,
  };
}
const RESPUESTAS_PRACTICA: RespuestaNueva[] = [1, 2, 3, 4, 5].map((i) => ({
  pregunta_id: `practica-1-${i}`,
  opcion_elegida: 0,
  correcta: i <= 2,
}));

async function guardarLeccion(
  r: Repo,
  perfilId: string,
  leccion: LeccionGuardada,
  sesion: SesionNueva = sesionDeLuciernaga(),
): Promise<Sesion> {
  const res = await r.guardarLectura(perfilId, sesion, RESPUESTAS_PRACTICA, leccion);
  if (!res.ok) throw new Error(`no se pudo guardar: ${res.error}`);
  return res.valor.sesion;
}
async function filaDe(r: Repo, perfilId: string, leccionId: string) {
  const prog = await r.obtenerProgreso(perfilId);
  if (!prog.ok) throw new Error(prog.error);
  return prog.valor.find((p) => p.leccion_id === leccionId);
}

describe("guardarLectura con la lección aprobada o no (Bolt 020)", () => {
  it("aprobada: false sin fila previa: sesión, respuestas y la lección «en_curso» con 1 intento", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const s = await guardarLeccion(r, ana.id, { id: "u1-l1", aprobada: false });
    expect(s).toMatchObject({
      leccion_id: "u1-l1",
      con_guia: true,
      modo: "manual",
      tamano_salto: 2,
    });
    const t = await tablas(nombre);
    expect(t.sesiones).toEqual([s]);
    expect(t.respuestas).toHaveLength(5);
    expect(t.respuestas.every((x) => x.sesion_id === s.id)).toBe(true);
    expect(await filaDe(r, ana.id, "u1-l1")).toEqual({
      perfil_id: ana.id,
      leccion_id: "u1-l1",
      estado: "en_curso",
      mejor_comprension: 40,
      intentos: 1,
      completada_en: null,
    });
  });

  it("dos fallos seguidos: sigue «en_curso», 2 intentos y la mayor comprensión", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: false },
      sesionDeLuciernaga({ comprension_pct: 40 }),
    );
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: false },
      sesionDeLuciernaga({ comprension_pct: 20, texto_id: "practica-2", creado_en: T2 }),
    );
    expect(await filaDe(r, ana.id, "u1-l1")).toMatchObject({
      estado: "en_curso",
      intentos: 2,
      mejor_comprension: 40,
      completada_en: null,
    });
  });

  it("un fallo no fiable con 100 % de comprensión: en_curso, y (Bolt 023) no cuenta para la mejor comprensión", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const s = await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: false },
      sesionDeLuciernaga({ comprension_pct: 100, ppm: 3000, ppm_efectiva: 3000, fiable: false }),
    );
    expect(await filaDe(r, ana.id, "u1-l1")).toMatchObject({
      estado: "en_curso",
      intentos: 1,
      mejor_comprension: null,
      completada_en: null,
    });
    // La sesión sí guarda lo que respondió.
    expect(s).toMatchObject({ comprension_pct: 100, fiable: false });
  });

  it("fallar y después aprobar: completada, con todos los intentos, la mayor comprensión y la fecha del aprobado", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await guardarLeccion(r, ana.id, { id: "u1-l1", aprobada: false });
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: true },
      sesionDeLuciernaga({ comprension_pct: 80, texto_id: "practica-2", creado_en: T2 }),
    );
    expect(await filaDe(r, ana.id, "u1-l1")).toEqual({
      perfil_id: ana.id,
      leccion_id: "u1-l1",
      estado: "completada",
      mejor_comprension: 80,
      intentos: 2,
      completada_en: T2,
    });
  });

  it("aprobada: true sin fila previa: completada como con el string (1 intento y la fecha de la sesión)", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: true },
      sesionDeLuciernaga({ comprension_pct: 60 }),
    );
    expect(await filaDe(r, ana.id, "u1-l1")).toEqual({
      perfil_id: ana.id,
      leccion_id: "u1-l1",
      estado: "completada",
      mejor_comprension: 60,
      intentos: 1,
      completada_en: T1,
    });
  });

  it("un string equivale a { id, aprobada: true }: dejan la misma fila", async () => {
    const a = repo(nombreUnico());
    const b = repo(nombreUnico());
    const ana = await crear(a, "Ana");
    const beto = await crear(b, "Ana");
    await guardarLeccion(a, ana.id, "u1-l1", sesionDeLuciernaga({ comprension_pct: 60 }));
    await guardarLeccion(
      b,
      beto.id,
      { id: "u1-l1", aprobada: true },
      sesionDeLuciernaga({ comprension_pct: 60 }),
    );
    const fa = await filaDe(a, ana.id, "u1-l1");
    const fb = await filaDe(b, beto.id, "u1-l1");
    expect({ ...fa, perfil_id: "x" }).toEqual({ ...fb, perfil_id: "x" });
  });

  it("una lección ya completada que se repite y no aprueba sigue completada (intentos + 1, la mayor, misma fecha)", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: true },
      sesionDeLuciernaga({ comprension_pct: 80 }),
    );
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: false },
      sesionDeLuciernaga({ comprension_pct: 20, creado_en: T2 }),
    );
    expect(await filaDe(r, ana.id, "u1-l1")).toEqual({
      perfil_id: ana.id,
      leccion_id: "u1-l1",
      estado: "completada",
      mejor_comprension: 80,
      intentos: 2,
      completada_en: T1,
    });
  });

  it("completada y luego un fallo con MÁS comprensión (no fiable): sigue completada y (Bolt 023) la mejor no sube", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: true },
      sesionDeLuciernaga({ comprension_pct: 60 }),
    );
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: false },
      sesionDeLuciernaga({ comprension_pct: 100, fiable: false, creado_en: T2 }),
    );
    expect(await filaDe(r, ana.id, "u1-l1")).toMatchObject({
      estado: "completada",
      mejor_comprension: 60,
      intentos: 2,
      completada_en: T1,
    });
  });

  it("la ruta: con la Unidad 0 hecha, un fallo deja Luciérnaga como actual; aprobar abre la siguiente", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    for (const id of ["u0-l1", "u0-l2", "u0-l3"]) {
      const c = await r.completarLeccion(ana.id, id, { comprension: null, cuando: T1 });
      if (!c.ok) throw new Error(c.error);
    }
    await guardarLeccion(r, ana.id, { id: "u1-l1", aprobada: false });
    const tras = async () => {
      const p = await r.obtenerProgreso(ana.id);
      if (!p.ok) throw new Error(p.error);
      return estadoDeLaRuta(CURSO, p.valor)
        .slice(3)
        .map((n) => `${n.leccionId}:${n.estado}`);
    };
    expect(await tras()).toEqual([
      "u1-l1:actual",
      "u1-l2:bloqueada",
      "u1-l3:bloqueada",
      "u1-l4:bloqueada",
    ]);
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: true },
      sesionDeLuciernaga({ comprension_pct: 80, creado_en: T2 }),
    );
    expect(await tras()).toEqual([
      "u1-l1:hecha",
      "u1-l2:actual",
      "u1-l3:bloqueada",
      "u1-l4:bloqueada",
    ]);
  });

  it("anota la actividad del día también cuando no aprueba; Bolt 023: 0 XP, pero la racha cuenta", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: false },
      sesionDeLuciernaga({ creado_en: T2 }),
    );
    expect(await base(nombre).table("perfiles").get(ana.id)).toMatchObject({
      ultima_actividad: diaLocal(T2),
      xp_total: 0,
      racha_actual: 1,
      racha_maxima: 1,
    });
  });

  it("con leccion null no toca el progreso, aunque haya una fila en curso", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await guardarLeccion(r, ana.id, { id: "u1-l1", aprobada: false });
    const antes = (await tablas(nombre)).progreso;
    await guardarLeccion(r, ana.id, null, sesionDeLuciernaga({ leccion_id: null, creado_en: T2 }));
    const t = await tablas(nombre);
    expect(t.progreso).toEqual(antes);
    expect(t.sesiones).toHaveLength(2);
  });

  it("no toca las filas de otras lecciones ni de otros perfiles", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await guardarLeccion(
      r,
      beto.id,
      { id: "u1-l1", aprobada: true },
      sesionDeLuciernaga({ comprension_pct: 80 }),
    );
    await guardar(r, ana.id); // el test de Ana, completado
    const antes = await tablas(nombre);
    await guardarLeccion(r, ana.id, { id: "u1-l1", aprobada: false });
    const t = await tablas(nombre);
    const sin = (xs: Fila[], perfil: string, leccion: string) =>
      xs.filter((x) => !(x.perfil_id === perfil && x.leccion_id === leccion));
    expect(sin(t.progreso, ana.id, "u1-l1")).toEqual(sin(antes.progreso, ana.id, "u1-l1"));
  });

  it("dos fallos guardados a la vez (dos pestañas): los dos cuentan (2 intentos)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const otra = repo(nombre);
    const ana = await crear(r, "Ana");
    const [a, b] = await Promise.all([
      r.guardarLectura(ana.id, sesionDeLuciernaga(), RESPUESTAS_PRACTICA, {
        id: "u1-l1",
        aprobada: false,
      }),
      otra.guardarLectura(ana.id, sesionDeLuciernaga({ creado_en: T2 }), RESPUESTAS_PRACTICA, {
        id: "u1-l1",
        aprobada: false,
      }),
    ]);
    expect(a.ok && b.ok).toBe(true);
    const t = await tablas(nombre);
    expect(t.sesiones).toHaveLength(2);
    expect(t.respuestas).toHaveLength(10);
    expect(t.progreso[0]).toMatchObject({ estado: "en_curso", intentos: 2 });
  });

  it("un fallo y un aprobado a la vez: queda completada (nunca vuelve a en_curso)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const otra = repo(nombre);
    const ana = await crear(r, "Ana");
    await Promise.all([
      r.guardarLectura(ana.id, sesionDeLuciernaga({ comprension_pct: 80 }), RESPUESTAS_PRACTICA, {
        id: "u1-l1",
        aprobada: true,
      }),
      otra.guardarLectura(ana.id, sesionDeLuciernaga({ creado_en: T2 }), RESPUESTAS_PRACTICA, {
        id: "u1-l1",
        aprobada: false,
      }),
    ]);
    expect((await tablas(nombre)).progreso[0]).toMatchObject({ estado: "completada", intentos: 2 });
  });

  it("perfil que no existe con aprobada: false: perfil_inexistente y no escribe nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await crear(r, "Ana");
    const res = await r.guardarLectura("no-existe", sesionDeLuciernaga(), RESPUESTAS_PRACTICA, {
      id: "u1-l1",
      aprobada: false,
    });
    expect(res).toEqual({ ok: false, error: "perfil_inexistente" });
    const t = await tablas(nombre);
    expect([t.sesiones, t.respuestas, t.progreso]).toEqual([[], [], []]);
  });

  for (const tabla of ["respuestas", "progreso_leccion", "sesiones", "perfiles"]) {
    it(`aprobada: false y falla la escritura en ${tabla}: cuota_llena y no queda nada a medias (UNA transacción)`, async () => {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const ana = await crear(r, "Ana");
      romperEscrituras(nombre, tabla);
      const res = await r.guardarLectura(ana.id, sesionDeLuciernaga(), RESPUESTAS_PRACTICA, {
        id: "u1-l1",
        aprobada: false,
      });
      expect(res).toEqual({ ok: false, error: "cuota_llena" });
      vi.restoreAllMocks();
      const t = await tablas(nombre);
      expect([t.sesiones, t.respuestas, t.progreso]).toEqual([[], [], []]);
      expect(t.perfiles[0]).toMatchObject({ ultima_actividad: null });
    });
  }

  it("falla al escribir con la lección ya completada: no se pierde lo que había", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: true },
      sesionDeLuciernaga({ comprension_pct: 80 }),
    );
    const antes = await tablas(nombre);
    romperEscrituras(nombre, "respuestas");
    const res = await r.guardarLectura(
      ana.id,
      sesionDeLuciernaga({ creado_en: T2 }),
      RESPUESTAS_PRACTICA,
      {
        id: "u1-l1",
        aprobada: false,
      },
    );
    expect(res.ok).toBe(false);
    vi.restoreAllMocks();
    expect(await tablas(nombre)).toEqual(antes);
  });

  it("respaldo: una lección en curso viaja en el archivo y vuelve igual al importarla", async () => {
    const origen = nombreUnico();
    const ro = repo(origen);
    const ana = await crear(ro, "Ana");
    await guardarLeccion(ro, ana.id, { id: "u1-l1", aprobada: false });
    await guardarLeccion(
      ro,
      ana.id,
      { id: "u1-l1", aprobada: false },
      sesionDeLuciernaga({ creado_en: T2 }),
    );
    const progresoOrigen = (await tablas(origen)).progreso;
    const leidos = await ro.leerParaRespaldo([ana.id]);
    if (!leidos.ok) throw new Error(leidos.error);
    const texto = JSON.stringify(
      await armarRespaldo(leidos.valor, new Date("2027-01-05T00:00:00.000Z"), "0.1.0"),
    );
    const analisis = await analizarRespaldo(texto, { perfiles: [], ultimaSesionPorPerfil: {} });
    expect(analisis.ok, analisis.ok ? "" : `el archivo propio no pasó: ${analisis.error}`).toBe(
      true,
    );
    if (!analisis.ok) return;
    const rd = repo(nombreUnico());
    expect((await rd.importarRespaldo(analisis.informe, { [ana.id]: "importar" })).ok).toBe(true);
    const prog = await rd.obtenerProgreso(ana.id);
    if (!prog.ok) throw new Error(prog.error);
    expect(prog.valor).toEqual(progresoOrigen);
    expect(prog.valor[0]).toMatchObject({ estado: "en_curso", intentos: 2, completada_en: null });
  });
});

// ---------- Checkpoint 2 del lote B: obtenerUltimaLectura ----------
// obtenerUltimaLectura(perfilId, leccionId) -> Promise<Resultado<Sesion | null>>: la sesión más
// reciente (por creado_en) de esa lección de ese perfil, o null. Solo lectura. La usa «Capítulo
// guiado» para no repetir el capítulo recién fallado cuando cambia el género en «Mi meta».

describe("obtenerUltimaLectura (checkpoint 2 del lote B)", () => {
  const T3 = "2027-01-05T15:00:00.000Z";

  it("sin sesiones: null", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    expect(await r.obtenerUltimaLectura(ana.id, "u1-l4")).toEqual({ ok: true, valor: null });
  });

  it("con una sola lectura de la lección: esa misma sesión (también al reabrir)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const s = await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l4", aprobada: false },
      sesionDeLuciernaga({ leccion_id: "u1-l4", texto_id: "cap1-misterio" }),
    );
    expect(await r.obtenerUltimaLectura(ana.id, "u1-l4")).toEqual({ ok: true, valor: s });
    r.cerrar();
    expect(await repo(nombre).obtenerUltimaLectura(ana.id, "u1-l4")).toEqual({
      ok: true,
      valor: s,
    });
  });

  it("varias lecciones: solo cuenta la pedida, aunque otra sea más reciente", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const cap = await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l4", aprobada: false },
      sesionDeLuciernaga({ leccion_id: "u1-l4", texto_id: "cap1-misterio", creado_en: T1 }),
    );
    const luc = await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: true },
      sesionDeLuciernaga({ comprension_pct: 80, creado_en: T2 }),
    );
    await guardar(r, ana.id, sesionDelTest({ creado_en: T3 }));
    expect(await r.obtenerUltimaLectura(ana.id, "u1-l4")).toEqual({ ok: true, valor: cap });
    expect(await r.obtenerUltimaLectura(ana.id, "u1-l1")).toEqual({ ok: true, valor: luc });
    expect(await r.obtenerUltimaLectura(ana.id, "u1-l2")).toEqual({ ok: true, valor: null });
  });

  it("las lecturas sin lección (leccion_id null) no cuentan para ninguna lección", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await guardar(
      r,
      ana.id,
      sesionDelTest({ es_test: false, leccion_id: null, texto_id: "otro", creado_en: T2 }),
      RESPUESTAS,
      null,
    );
    expect(await r.obtenerUltimaLectura(ana.id, "u1-l4")).toEqual({ ok: true, valor: null });
  });

  it("varios perfiles: cada uno tiene la suya", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    const deAna = await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l4", aprobada: false },
      sesionDeLuciernaga({ leccion_id: "u1-l4", texto_id: "cap1-misterio", creado_en: T1 }),
    );
    expect(await r.obtenerUltimaLectura(beto.id, "u1-l4")).toEqual({ ok: true, valor: null });
    const deBeto = await guardarLeccion(
      r,
      beto.id,
      { id: "u1-l4", aprobada: true },
      sesionDeLuciernaga({
        leccion_id: "u1-l4",
        texto_id: "cap1-aventura",
        comprension_pct: 80,
        creado_en: T2,
      }),
    );
    expect(await r.obtenerUltimaLectura(ana.id, "u1-l4")).toEqual({ ok: true, valor: deAna });
    expect(await r.obtenerUltimaLectura(beto.id, "u1-l4")).toEqual({ ok: true, valor: deBeto });
  });

  it("la más reciente por creado_en, no la última escrita", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    // La más reciente se guarda en medio (como tras importar un respaldo desordenado).
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l4", aprobada: false },
      sesionDeLuciernaga({ leccion_id: "u1-l4", texto_id: "cap1-misterio", creado_en: T2 }),
    );
    const reciente = await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l4", aprobada: false },
      sesionDeLuciernaga({ leccion_id: "u1-l4", texto_id: "cap1-aventura", creado_en: T3 }),
    );
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l4", aprobada: true },
      sesionDeLuciernaga({
        leccion_id: "u1-l4",
        texto_id: "cap1-ciencia-ficcion",
        comprension_pct: 100,
        creado_en: T1,
      }),
    );
    expect(await r.obtenerUltimaLectura(ana.id, "u1-l4")).toEqual({ ok: true, valor: reciente });
  });

  it("perfil que no existe: null o perfil_inexistente, sin lanzar", async () => {
    const r = repo(nombreUnico());
    const res = await r.obtenerUltimaLectura("no-existe", "u1-l4");
    if (res.ok) expect(res.valor).toBeNull();
    else expect(res.error).toBe("perfil_inexistente");
  });

  it("perfil borrado: ya no devuelve sus lecturas", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l4", aprobada: false },
      sesionDeLuciernaga({ leccion_id: "u1-l4", texto_id: "cap1-misterio" }),
    );
    const borrado = await r.borrarPerfil(ana.id);
    expect(borrado.ok).toBe(true);
    const res = await r.obtenerUltimaLectura(ana.id, "u1-l4");
    if (res.ok) expect(res.valor).toBeNull();
    else expect(res.error).toBe("perfil_inexistente");
  });

  it("no escribe nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l4", aprobada: false },
      sesionDeLuciernaga({ leccion_id: "u1-l4", texto_id: "cap1-misterio" }),
    );
    const antes = await tablas(nombre);
    await r.obtenerUltimaLectura(ana.id, "u1-l4");
    await r.obtenerUltimaLectura("no-existe", "u1-l4");
    expect(await tablas(nombre)).toEqual(antes);
  });

  it("sin IndexedDB: no_disponible y no lanza", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    const r = repo(nombreUnico());
    expect(await r.obtenerUltimaLectura("x", "u1-l4")).toEqual({
      ok: false,
      error: "no_disponible",
    });
  });
});

// ---------- Bolt 023: XP y racha al guardar una lectura ----------

describe("Bolt 023: guardarLectura devuelve la sesión y el premio", () => {
  // Mediodía UTC: el mismo día local en cualquier zona de América.
  const D1 = "2027-01-04T12:00:00.000Z"; // lunes, 2027-W01
  const D1_TARDE = "2027-01-04T15:00:00.000Z";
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
  /** Luciérnaga con `aciertos` de 5 (fiable), guardada con { id, aprobada } como lo hace la lección. */
  async function luciernaga(
    r: Repo,
    perfilId: string,
    aciertos: number,
    cuando: string,
    cambios: Partial<SesionNueva> = {},
  ): Promise<{ sesion: Sesion; premio: Premio }> {
    relojEn(cuando);
    const pct = aciertos * 20;
    const sesion = sesionDeLuciernaga({
      comprension_pct: pct,
      ppm_efectiva: (200 * pct) / 100,
      creado_en: cuando,
      ...cambios,
    });
    const aprobada = sesion.fiable && pct >= 60;
    const res = await r.guardarLectura(perfilId, sesion, RESPUESTAS_PRACTICA, {
      id: "u1-l1",
      aprobada,
    });
    if (!res.ok) throw new Error(`no se pudo guardar: ${res.error}`);
    return res.valor;
  }
  /** El test de lectura, con el id suelto (como TestLectura.tsx). */
  async function testDeLectura(r: Repo, perfilId: string, cuando: string, pct = 80) {
    relojEn(cuando);
    const res = await r.guardarLectura(
      perfilId,
      sesionDelTest({ creado_en: cuando, comprension_pct: pct }),
      RESPUESTAS,
      "u0-l1",
    );
    if (!res.ok) throw new Error(`no se pudo guardar el test: ${res.error}`);
    return res.valor;
  }
  async function perfilGuardado(nombre: string, id: string) {
    return (await base(nombre).table("perfiles").get(id)) as Fila;
  }

  it("devuelve { sesion, premio }: la sesión guardada y lo ganado", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const { sesion, premio } = await luciernaga(r, ana.id, 4, D1);
    expect(sesion).toMatchObject({ perfil_id: ana.id, leccion_id: "u1-l1", comprension_pct: 80 });
    expect((await tablas(nombre)).sesiones).toEqual([sesion]);
    expect(premio).toEqual({
      xp_ganado: 15,
      xp_total: 15,
      racha_actual: 1,
      racha_subio: true,
      uso_gracia: false,
      meta: expect.objectContaining({ cumplida_ahora: false }),
      medallas_nuevas: ["primera-lectura"],
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      xp_total: 15,
      racha_actual: 1,
      racha_maxima: 1,
      ultima_actividad: diaLocal(D1),
    });
  });

  for (const [aciertos, xp] of [
    [3, 10],
    [4, 15],
    [5, 20],
  ] as const)
    it(`${aciertos} de 5 aprobada: ${xp} XP`, async () => {
      const r = repo(nombreUnico());
      const ana = await crear(r, "Ana");
      const { premio } = await luciernaga(r, ana.id, aciertos, D1);
      expect(premio).toMatchObject({ xp_ganado: xp, xp_total: xp });
    });

  it("no llegó a la nota mínima (2 de 5): 0 XP, la XP no baja y la racha cuenta", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await base(nombre).table("perfiles").update(ana.id, { xp_total: 30 });
    const { premio } = await luciernaga(r, ana.id, 2, D1);
    expect(premio).toEqual({
      xp_ganado: 0,
      xp_total: 30,
      racha_actual: 1,
      racha_subio: true,
      uso_gracia: false,
      meta: expect.objectContaining({ cumplida_ahora: false }),
      medallas_nuevas: ["primera-lectura"],
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({ xp_total: 30, racha_actual: 1 });
  });

  it("no fiable (5 de 5 demasiado rápido, aprobada: false): 0 XP, sin bonos", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const { premio } = await luciernaga(r, ana.id, 5, D1, { ppm: 3000, fiable: false });
    expect(premio.xp_ganado).toBe(0);
    expect(premio.xp_total).toBe(0);
  });

  it("practicar una lección ya completada: cada lectura aprobada vuelve a dar su XP", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await luciernaga(r, ana.id, 4, D1);
    const otra = await luciernaga(r, ana.id, 5, D1_TARDE, { texto_id: "practica-2" });
    expect(otra.premio).toEqual({
      xp_ganado: 20,
      xp_total: 35,
      racha_actual: 1,
      racha_subio: false,
      uso_gracia: false,
      meta: expect.objectContaining({ cumplida_ahora: false }),
      medallas_nuevas: ["comprension-perfecta"],
    });
    const fallo = await luciernaga(r, ana.id, 1, D1_TARDE, { texto_id: "practica-3" });
    expect(fallo.premio).toMatchObject({ xp_ganado: 0, xp_total: 35 });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({ xp_total: 35 });
  });

  it("el test de lectura (id suelto) es una lección sin mini test: 10 XP la primera vez, aunque tenga 80 %", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const { premio } = await testDeLectura(r, ana.id, D1, 80);
    expect(premio).toEqual({
      xp_ganado: 10,
      xp_total: 10,
      racha_actual: 1,
      racha_subio: true,
      uso_gracia: false,
      meta: expect.objectContaining({ cumplida_ahora: false }),
      medallas_nuevas: ["primera-lectura"],
    });
  });

  it("el test de lectura repetido (ya completado): 0 XP", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await testDeLectura(r, ana.id, D1, 100);
    const otra = await testDeLectura(r, ana.id, D2, 100);
    expect(otra.premio).toEqual({
      xp_ganado: 0,
      xp_total: 10,
      racha_actual: 2,
      racha_subio: true,
      uso_gracia: false,
      meta: expect.objectContaining({ cumplida_ahora: false }),
      medallas_nuevas: [],
    });
  });

  it("el test de lectura con 0 de 5 también da sus 10 XP (no tiene nota mínima)", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const { premio } = await testDeLectura(r, ana.id, D1, 0);
    expect(premio.xp_ganado).toBe(10);
  });

  it("sin lección (null): 0 XP, pero la lectura cuenta para la racha", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    relojEn(D1);
    const res = await r.guardarLectura(
      ana.id,
      sesionDeLuciernaga({ leccion_id: null, comprension_pct: 100, creado_en: D1 }),
      RESPUESTAS_PRACTICA,
      null,
    );
    if (!res.ok) throw new Error(res.error);
    expect(res.valor.premio).toEqual({
      xp_ganado: 0,
      xp_total: 0,
      racha_actual: 1,
      racha_subio: true,
      uso_gracia: false,
      meta: expect.objectContaining({ cumplida_ahora: false }),
      medallas_nuevas: ["primera-lectura", "comprension-perfecta"],
    });
  });

  it("días seguidos: la racha sube una vez por día, aunque se lea varias veces", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    expect((await luciernaga(r, ana.id, 3, D1)).premio).toMatchObject({
      racha_actual: 1,
      racha_subio: true,
    });
    expect((await luciernaga(r, ana.id, 3, D1_TARDE)).premio).toMatchObject({
      racha_actual: 1,
      racha_subio: false,
    });
    expect((await luciernaga(r, ana.id, 1, D2)).premio).toMatchObject({
      racha_actual: 2,
      racha_subio: true,
      uso_gracia: false,
      meta: expect.objectContaining({ cumplida_ahora: false }),
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      racha_actual: 2,
      racha_maxima: 2,
      ultima_actividad: diaLocal(D2),
      gracia_usada_semana: null,
    });
  });

  it("faltó un día con la gracia libre: la racha sigue (uso_gracia) y queda anotada la semana", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await luciernaga(r, ana.id, 4, D1);
    const { premio } = await luciernaga(r, ana.id, 4, D3); // faltó el martes 5 (2027-W01)
    expect(premio).toEqual({
      xp_ganado: 15,
      xp_total: 30,
      racha_actual: 2,
      racha_subio: true,
      uso_gracia: true,
      meta: expect.objectContaining({ cumplida_ahora: false }),
      medallas_nuevas: [],
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      racha_actual: 2,
      racha_maxima: 2,
      gracia_usada_semana: "2027-W01",
    });
  });

  it("faltó un día con la gracia de esa semana ya usada: vuelve a 1 y la máxima se conserva", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await base(nombre).table("perfiles").update(ana.id, {
      xp_total: 240,
      racha_actual: 7,
      racha_maxima: 9,
      ultima_actividad: "2027-01-04",
      gracia_usada_semana: "2027-W01",
    });
    const { premio } = await luciernaga(r, ana.id, 4, D3);
    expect(premio).toEqual({
      xp_ganado: 15,
      xp_total: 255,
      racha_actual: 1,
      racha_subio: true,
      uso_gracia: false,
      meta: expect.objectContaining({ cumplida_ahora: false }),
      medallas_nuevas: ["primera-lectura", "racha-3", "racha-7"],
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      racha_actual: 1,
      racha_maxima: 9,
      gracia_usada_semana: "2027-W01",
      ultima_actividad: diaLocal(D3),
    });
  });

  it("reloj que retrocede: la XP se suma, pero la racha y la última actividad no bajan", async () => {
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
    const { premio } = await luciernaga(r, ana.id, 4, D1);
    expect(premio).toEqual({
      xp_ganado: 15,
      xp_total: 15,
      racha_actual: 3,
      racha_subio: false,
      uso_gracia: false,
      meta: expect.objectContaining({ cumplida_ahora: false }),
      medallas_nuevas: ["primera-lectura", "racha-3"],
    });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({
      racha_actual: 3,
      racha_maxima: 3,
      ultima_actividad: diaLocal(D3),
    });
  });

  it("el día de la racha es el de `sesion.creado_en` (reloj inyectado), no otro reloj", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await luciernaga(r, ana.id, 4, D1);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(D3)); // el equipo marca el 6; la sesión es del 5
    const res = await r.guardarLectura(
      ana.id,
      sesionDeLuciernaga({ comprension_pct: 80, creado_en: D2 }),
      RESPUESTAS_PRACTICA,
      { id: "u1-l1", aprobada: true },
    );
    if (!res.ok) throw new Error(res.error);
    expect(res.valor.premio).toMatchObject({
      racha_actual: 2,
      uso_gracia: false,
      meta: expect.objectContaining({ cumplida_ahora: false }),
    });
    expect((await perfilGuardado(nombre, ana.id)).gracia_usada_semana).toBeNull();
  });

  it("dos lecturas aprobadas a la vez (dos pestañas, mismo día): las dos XP se suman y la racha cuenta una vez", async () => {
    for (let i = 0; i < 3; i++) {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const otra = repo(nombre);
      const ana = await crear(r, "Ana");
      relojEn(D1);
      const sesion = sesionDeLuciernaga({ comprension_pct: 80, creado_en: D1 });
      const [a, b] = await Promise.all([
        r.guardarLectura(ana.id, sesion, RESPUESTAS_PRACTICA, { id: "u1-l1", aprobada: true }),
        otra.guardarLectura(ana.id, { ...sesion, creado_en: D1_TARDE }, RESPUESTAS_PRACTICA, {
          id: "u1-l1",
          aprobada: true,
        }),
      ]);
      if (!a.ok || !b.ok) throw new Error("las dos debían guardarse");
      expect(await perfilGuardado(nombre, ana.id), `vuelta ${i + 1}`).toMatchObject({
        xp_total: 30,
        racha_actual: 1,
        racha_maxima: 1,
      });
      expect([a.valor.premio.xp_total, b.valor.premio.xp_total].sort((x, y) => x - y)).toEqual([
        15, 30,
      ]);
      expect([a.valor.premio.racha_subio, b.valor.premio.racha_subio].sort()).toEqual([
        false,
        true,
      ]);
    }
  });

  it("dos tests de lectura a la vez (doble toque): los 10 XP de la primera vez se dan una sola vez", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const otra = repo(nombre);
    const ana = await crear(r, "Ana");
    relojEn(D1);
    const [a, b] = await Promise.all([
      r.guardarLectura(ana.id, sesionDelTest({ creado_en: D1 }), RESPUESTAS, "u0-l1"),
      otra.guardarLectura(ana.id, sesionDelTest({ creado_en: D1_TARDE }), RESPUESTAS, "u0-l1"),
    ]);
    if (!a.ok || !b.ok) throw new Error("las dos debían guardarse");
    expect([a.valor.premio.xp_ganado, b.valor.premio.xp_ganado].sort()).toEqual([0, 10]);
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({ xp_total: 10 });
  });

  for (const tabla of ["respuestas", "progreso_leccion", "sesiones", "perfiles"]) {
    it(`si falla la escritura en ${tabla}: nada cambia, ni la lectura ni la XP ni la racha`, async () => {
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
      const antes = await tablas(nombre);
      romperEscrituras(nombre, tabla);
      relojEn(D1);
      const res = await r.guardarLectura(
        ana.id,
        sesionDeLuciernaga({ comprension_pct: 100, creado_en: D1 }),
        RESPUESTAS_PRACTICA,
        { id: "u1-l1", aprobada: true },
      );
      expect(res).toEqual({ ok: false, error: "cuota_llena" });
      vi.restoreAllMocks();
      expect(await tablas(nombre)).toEqual(antes);
    });
  }

  it("perfil que no existe: perfil_inexistente, sin premio y sin tocar a nadie", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const res = await r.guardarLectura(
      "no-existe",
      sesionDeLuciernaga({ comprension_pct: 100 }),
      RESPUESTAS_PRACTICA,
      { id: "u1-l1", aprobada: true },
    );
    expect(res).toEqual({ ok: false, error: "perfil_inexistente" });
    expect(await perfilGuardado(nombre, ana.id)).toMatchObject({ xp_total: 0, racha_actual: 0 });
  });

  it("no toca la XP ni la racha de otros perfiles", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await luciernaga(r, ana.id, 5, D1);
    expect(await perfilGuardado(nombre, beto.id)).toMatchObject({
      xp_total: 0,
      racha_actual: 0,
      racha_maxima: 0,
      ultima_actividad: null,
    });
  });
});

describe("Bolt 023 (arreglo del lote B): mejor_comprension no cuenta las lecturas no fiables", () => {
  it("una lectura no fiable aprobada por error del que llama tampoco sube la mejor comprensión", async () => {
    // La pantalla nunca aprueba una lectura no fiable (D-43); aun así, el repositorio no la cuenta.
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: true },
      sesionDeLuciernaga({ comprension_pct: 60 }),
    );
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: true },
      sesionDeLuciernaga({ comprension_pct: 100, ppm: 3000, fiable: false, creado_en: T2 }),
    );
    expect((await filaDe(r, ana.id, "u1-l1"))?.mejor_comprension).toBe(60);
  });

  it("una fiable después de una no fiable sí cuenta", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: false },
      sesionDeLuciernaga({ comprension_pct: 100, ppm: 3000, fiable: false }),
    );
    await guardarLeccion(
      r,
      ana.id,
      { id: "u1-l1", aprobada: false },
      sesionDeLuciernaga({ comprension_pct: 40, creado_en: T2 }),
    );
    expect(await filaDe(r, ana.id, "u1-l1")).toMatchObject({
      estado: "en_curso",
      intentos: 2,
      mejor_comprension: 40,
    });
  });

  it("el test de lectura no fiable completa la lección, pero sin mejor comprensión", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    await guardar(r, ana.id, sesionDelTest({ comprension_pct: 100, ppm: 2000, fiable: false }));
    expect(await filaDe(r, ana.id, "u0-l1")).toMatchObject({
      estado: "completada",
      intentos: 1,
      mejor_comprension: null,
    });
  });
});
