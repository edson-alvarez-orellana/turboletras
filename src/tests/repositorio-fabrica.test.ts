// @QA Bolt 013, historia 1: el MISMO repositorio sobre una base en memoria (una fábrica de
// IndexedDB propia), con las mismas respuestas que el repositorio normal.
// Firma supuesta (plan, sección 4):
//   crearRepositorio({ nombreBase?, fabrica?: { indexedDB: IDBFactory; IDBKeyRange: typeof IDBKeyRange } })
// El IndexedDB «global» de este archivo es fake-indexeddb/auto (hace de navegador normal); cada
// fábrica en memoria es un `new IDBFactory()` aparte, que no comparte nada con el global.
import "fake-indexeddb/auto";
import { IDBFactory as FabricaEnMemoria, IDBKeyRange as RangoEnMemoria } from "fake-indexeddb";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MAX_PERFILES, type Perfil, type RegistrosPerfil } from "../datos/contratos";
import { crearRepositorio, type Repositorio } from "../datos/repositorio";
import { analizarRespaldo } from "../respaldo/analizar";
import { armarRespaldo } from "../respaldo/armar";

let n = 0;
const nombreUnico = () => `fab-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
const cierres: (() => void)[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  for (const c of cierres.splice(0)) c();
});

const nuevaFabrica = () => ({ indexedDB: new FabricaEnMemoria(), IDBKeyRange: RangoEnMemoria });

function repoNormal(nombreBase = nombreUnico()): Repositorio {
  const r = crearRepositorio({ nombreBase });
  cierres.push(() => r.cerrar());
  return r;
}

function repoEnMemoria(
  fabrica = nuevaFabrica(),
  nombreBase: string | undefined = nombreUnico(),
): Repositorio {
  const r = crearRepositorio({ nombreBase, fabrica });
  cierres.push(() => r.cerrar());
  return r;
}

async function crear(r: Repositorio, apodo: string): Promise<Perfil> {
  const res = await r.crearPerfil({ apodo, avatar: "zorro" });
  if (!res.ok) throw new Error(`no se pudo crear ${apodo}: ${res.error}`);
  return res.valor;
}

const apodos = async (r: Repositorio) => {
  const l = await r.listarPerfiles();
  if (!l.ok) throw new Error(`no se pudo listar: ${l.error}`);
  return l.valor.map((p) => p.apodo);
};

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const ISO = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z/g;
/** Quita lo que cambia en cada ejecución (ids y fechas) para comparar dos recorridos. */
const sinVariables = (v: unknown) =>
  JSON.parse(JSON.stringify(v).replace(UUID, "<id>").replace(ISO, "<fecha>")) as unknown;

/**
 * Un recorrido por todas las operaciones del repositorio. Devuelve cada respuesta (sin ids ni
 * fechas) para comparar el repositorio normal con el de la memoria.
 */
async function recorrido(r: Repositorio): Promise<unknown[]> {
  const pasos: unknown[] = [];
  const anotar = (x: unknown) => pasos.push(sinVariables(x));
  // Perfiles creados en el mismo milisegundo empatan en creado_en: se comparan ordenados.
  const apodosOrdenados = async () => (await apodos(r)).sort();

  anotar(await r.listarPerfiles());
  const ana = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
  anotar(ana);
  if (!ana.ok) return pasos;
  const idAna = ana.valor.id;
  anotar(await r.crearPerfil({ apodo: " ána ", avatar: "gato" })); // apodo_repetido
  anotar(await r.crearPerfil({ apodo: "A", avatar: "gato" })); // apodo_invalido
  anotar(await r.crearPerfil({ apodo: "Beto", avatar: "dragon-v9" })); // avatar_invalido
  for (let i = 2; i <= MAX_PERFILES; i++)
    anotar(await r.crearPerfil({ apodo: `Perfil${i}`, avatar: "gato" }));
  anotar(await r.crearPerfil({ apodo: "Noveno", avatar: "gato" })); // limite_perfiles
  anotar(await apodosOrdenados());
  anotar(await r.obtenerPerfil(idAna));
  anotar(await r.obtenerPerfil("no-existe"));
  anotar(await r.tieneProgreso(idAna));
  anotar(await r.tieneProgreso("no-existe")); // perfil_inexistente
  const lista = await r.listarPerfiles();
  const ultimo = lista.ok
    ? lista.valor.find((p) => p.apodo === `Perfil${MAX_PERFILES}`)
    : undefined;
  anotar(ultimo ? await r.borrarPerfil(ultimo.id) : "sin-ultimo");
  anotar(await r.borrarPerfil("no-existe")); // perfil_inexistente
  const leidos = await r.leerParaRespaldo([idAna, "no-existe", idAna]);
  anotar(leidos);
  anotar(await r.marcarRespaldo([idAna, "no-existe"], "2026-12-20T10:00:00.000Z"));
  const marcado = await r.obtenerPerfil(idAna);
  anotar(marcado.ok && marcado.valor?.ultimo_respaldo);

  // Ida y vuelta: el respaldo de Ana se importa como copia en el mismo repositorio.
  if (leidos.ok) {
    const archivo = await armarRespaldo(leidos.valor, new Date("2026-12-21T10:00:00Z"), "0.1.0");
    const locales = await r.listarPerfiles();
    const analisis = await analizarRespaldo(JSON.stringify(archivo), {
      perfiles: locales.ok ? locales.valor : [],
      ultimaSesionPorPerfil: {},
    });
    anotar(analisis.ok);
    if (analisis.ok) {
      anotar(await r.importarRespaldo(analisis.informe, { [idAna]: "copia" }));
      anotar(await apodosOrdenados());
      // Ya hay 8: una copia más no cabe y no cambia nada.
      anotar(await r.importarRespaldo(analisis.informe, { [idAna]: "copia" }));
      anotar(await apodosOrdenados());
    }
  }

  anotar(await r.reiniciarDatos());
  anotar(await r.listarPerfiles());
  return pasos;
}

describe("crearRepositorio con una fábrica en memoria: mismas reglas que el normal", () => {
  it("el recorrido completo da exactamente las mismas respuestas", async () => {
    const normal = await recorrido(repoNormal());
    const enMemoria = await recorrido(repoEnMemoria());
    expect(enMemoria).toEqual(normal);
  });

  it("y esas respuestas son las esperadas (no basta con que coincidan)", async () => {
    const r = repoEnMemoria();
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
    const ana = await crear(r, "Ana");
    expect(ana).toMatchObject({ apodo: "Ana", avatar: "zorro", ultimo_respaldo: null });
    expect(ana).not.toHaveProperty("apodo_normalizado");
    expect(await r.crearPerfil({ apodo: "ANA", avatar: "gato" })).toEqual({
      ok: false,
      error: "apodo_repetido",
    });
    expect(await r.crearPerfil({ apodo: "A", avatar: "gato" })).toEqual({
      ok: false,
      error: "apodo_invalido",
    });
    expect(await r.crearPerfil({ apodo: "Beto", avatar: "dragon-v9" })).toEqual({
      ok: false,
      error: "avatar_invalido",
    });
    for (let i = 2; i <= MAX_PERFILES; i++) await crear(r, `Perfil${i}`);
    expect(await r.crearPerfil({ apodo: "Noveno", avatar: "gato" })).toEqual({
      ok: false,
      error: "limite_perfiles",
    });
    expect(await apodos(r)).toHaveLength(MAX_PERFILES);
    expect(await apodos(r)).toContain("Ana");

    expect(await r.tieneProgreso(ana.id)).toEqual({ ok: true, valor: false });
    expect(await r.borrarPerfil("no-existe")).toEqual({ ok: false, error: "perfil_inexistente" });
    expect(await r.borrarPerfil(ana.id)).toEqual({ ok: true, valor: undefined });
    expect(await apodos(r)).not.toContain("Ana");
    expect(await r.obtenerPerfil(ana.id)).toEqual({ ok: true, valor: null });

    const beto = await crear(r, "Beto");
    const leidos = await r.leerParaRespaldo([beto.id, "no-existe"]);
    expect(leidos.ok && leidos.valor.map((x) => x.perfil.apodo)).toEqual(["Beto"]);
    expect(await r.marcarRespaldo([beto.id], "2026-12-20T10:00:00.000Z")).toEqual({
      ok: true,
      valor: undefined,
    });
    const marcado = await r.obtenerPerfil(beto.id);
    expect(marcado.ok && marcado.valor?.ultimo_respaldo).toBe("2026-12-20T10:00:00.000Z");

    expect(await r.reiniciarDatos()).toEqual({ ok: true, valor: undefined });
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
  });

  it("importa un respaldo (las mismas reglas del Bolt 011) y el resultado se puede volver a leer", async () => {
    const origen = repoNormal();
    const mateo = await crear(origen, "Mateo");
    const leidos = await origen.leerParaRespaldo([mateo.id]);
    if (!leidos.ok) throw new Error(leidos.error);
    const archivo = await armarRespaldo(leidos.valor, new Date("2026-12-21T10:00:00Z"), "0.1.0");

    const r = repoEnMemoria();
    const analisis = await analizarRespaldo(JSON.stringify(archivo), {
      perfiles: [],
      ultimaSesionPorPerfil: {},
    });
    if (!analisis.ok) throw new Error(analisis.error);
    expect(await r.importarRespaldo(analisis.informe, { [mateo.id]: "importar" })).toEqual({
      ok: true,
      valor: [{ apodo: "Mateo", como: "nuevo" }],
    });
    const importado = await r.obtenerPerfil(mateo.id);
    expect(importado.ok && importado.valor).toMatchObject({
      id: mateo.id,
      apodo: "Mateo",
      ultimo_respaldo: "2026-12-21T10:00:00.000Z",
    });
    // Mismo id otra vez como «importar»: choca, no cambia nada.
    const otra = await r.importarRespaldo(analisis.informe, { [mateo.id]: "importar" });
    expect(otra.ok).toBe(false);
    expect(await apodos(r)).toEqual(["Mateo"]);
  });

  it("sin nombreBase también funciona (usa el nombre de siempre, pero en la memoria)", async () => {
    const r = crearRepositorio({ fabrica: nuevaFabrica() });
    cierres.push(() => r.cerrar());
    await crear(r, "Ana");
    expect(await apodos(r)).toEqual(["Ana"]);
    // El IndexedDB del «navegador» no tiene la base de la app.
    const bases = await indexedDB.databases();
    expect(bases.map((b) => b.name)).not.toContain("lectura_datos");
  });
});

describe("base en memoria: aislada", () => {
  it("dos fábricas no comparten datos, aunque usen el mismo nombre de base", async () => {
    const nombre = nombreUnico();
    const a = repoEnMemoria(nuevaFabrica(), nombre);
    const b = repoEnMemoria(nuevaFabrica(), nombre);
    await crear(a, "Ana");
    expect(await apodos(b)).toEqual([]);
    // En la otra memoria el apodo está libre.
    await crear(b, "Ana");
    expect(await apodos(a)).toEqual(["Ana"]);
    expect(await apodos(b)).toEqual(["Ana"]);
    await b.reiniciarDatos();
    expect(await apodos(a)).toEqual(["Ana"]);
  });

  it("no comparte datos con el IndexedDB del navegador, con el mismo nombre de base", async () => {
    const nombre = nombreUnico();
    const normal = repoNormal(nombre);
    const enMemoria = repoEnMemoria(nuevaFabrica(), nombre);
    await crear(normal, "Ana");
    expect(await apodos(enMemoria)).toEqual([]);
    await crear(enMemoria, "Beto");
    expect(await apodos(normal)).toEqual(["Ana"]);
    // Reiniciar la memoria no borra la base del navegador.
    expect(await enMemoria.reiniciarDatos()).toEqual({ ok: true, valor: undefined });
    expect(await apodos(normal)).toEqual(["Ana"]);
  });

  it("no llama nunca al IndexedDB del navegador (ni abrir, ni borrar, ni listar bases)", async () => {
    const espias = [
      vi.spyOn(indexedDB, "open"),
      vi.spyOn(indexedDB, "deleteDatabase"),
      vi.spyOn(indexedDB, "databases"),
    ];
    const pasos = await recorrido(repoEnMemoria());
    expect(pasos.length).toBeGreaterThan(10);
    for (const espia of espias) expect(espia).not.toHaveBeenCalled();
  });

  it("funciona aunque el IndexedDB del navegador responda SecurityError", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    vi.spyOn(indexedDB, "deleteDatabase").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    // El normal no puede…
    expect(await repoNormal().listarPerfiles()).toEqual({ ok: false, error: "no_disponible" });
    // …el de la memoria sí, en todas sus operaciones.
    const r = repoEnMemoria();
    const ana = await crear(r, "Ana");
    expect(await apodos(r)).toEqual(["Ana"]);
    expect((await r.leerParaRespaldo([ana.id])).ok).toBe(true);
    expect(await r.reiniciarDatos()).toEqual({ ok: true, valor: undefined });
    expect(await apodos(r)).toEqual([]);
  });

  it("reiniciarDatos mira las conexiones de SU fábrica: una conexión que no cede da «bloqueado»", async () => {
    const fabrica = nuevaFabrica();
    const nombre = nombreUnico();
    const r = repoEnMemoria(fabrica, nombre);
    await crear(r, "Ana");
    r.cerrar();
    // Conexión nativa sobre la MISMA fábrica, sin onversionchange: nunca suelta la base.
    const ajena: IDBDatabase = await new Promise((ok, mal) => {
      const req = fabrica.indexedDB.open(nombre);
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    try {
      expect(await r.reiniciarDatos()).toEqual({ ok: false, error: "bloqueado" });
      const filas = await new Promise<RegistrosPerfil["perfil"][]>((ok, mal) => {
        const g = ajena.transaction("perfiles").objectStore("perfiles").getAll();
        g.onsuccess = () => ok(g.result);
        g.onerror = () => mal(g.error);
      });
      expect(filas.map((f) => f.apodo)).toEqual(["Ana"]);
    } finally {
      ajena.close();
    }
  }, 10_000);
});
