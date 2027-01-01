// @QA Bolt 026: lo que el repositorio suma para Perfil y Ajustes (docs/bolts/026-perfil-y-ajustes.md).
// Escritas antes de implementar (D-31).
//
// 1. obtenerLecturas(perfilId) -> Promise<Resultado<Sesion[]>> (solo lectura)
//    - Todas las sesiones de ESE perfil, sin filtrar (el filtro de fiables y automáticas es de
//      puntosDeEvolucion), tal como están guardadas. El orden no se fija aquí.
//    - Opción elegida por @QA: un perfil que no existe da { ok: true, valor: [] } (igual que
//      obtenerProgreso y obtenerUltimaLectura), no perfil_inexistente.
//    - No escribe nada en ninguna tabla. Si leer falla, devuelve un error (ok: false), nunca lanza.
// 2. actualizarPreferencias ahora también acepta:
//    - tema ∈ {"auto", "claro", "oscuro"};
//    - recordatorio_respaldo: booleano (true o false, no "true", 1 ni null).
//    Un valor fuera de la lista: preferencia_invalida sin escribir NADA (tampoco los otros campos
//    válidos de la misma llamada). Las demás reglas del Bolt 019 siguen igual
//    (repositorio-preferencias.test.ts).
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Perfil, RepositorioProgreso, Sesion } from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { crearRepositorio } from "../datos/repositorio";
import { analizarRespaldo } from "../respaldo/analizar";
import { armarRespaldo } from "../respaldo/armar";

type Repo = RepositorioProgreso & { cerrar(): void };
type Cambios = Parameters<RepositorioProgreso["actualizarPreferencias"]>[1];
type Fila = Record<string, unknown>;

let n = 0;
const nombreUnico = () => `ajustes-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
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
function sesion(perfil_id: string, id: string, cambios: Partial<Sesion> = {}): Sesion {
  return {
    id,
    perfil_id,
    texto_id: "practica-1",
    leccion_id: "u1-l1",
    palabras: 200,
    tiempo_ms: 60_000,
    ppm: 200,
    comprension_pct: 80,
    ppm_efectiva: 160,
    modo: "manual",
    tamano_salto: 3,
    palabras_por_grupo_media: 2.8,
    con_guia: true,
    ppm_configurada: null,
    es_test: false,
    fiable: true,
    creado_en: "2027-01-03T15:00:00.000Z",
    ...cambios,
  };
}
async function volcado(nombre: string): Promise<Record<string, Fila[]>> {
  const db = base(nombre);
  const salida: Record<string, Fila[]> = {};
  for (const t of db.tables) salida[t.name] = (await t.toArray()) as Fila[];
  return salida;
}
const porId = (a: Sesion[]) => [...a].sort((x, y) => x.id.localeCompare(y.id));

describe("obtenerLecturas", () => {
  it("devuelve todas las sesiones del perfil, sin filtrar y tal como están", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const filas = [
      sesion(ana.id, "s1", { creado_en: "2027-01-02T15:00:00.000Z" }),
      sesion(ana.id, "s2", { modo: "automatico", ppm_configurada: 250 }),
      sesion(ana.id, "s3", { fiable: false }),
      sesion(ana.id, "s4", { es_test: true, texto_id: "test-inicial", modo: "libre" }),
      sesion(ana.id, "s5", { ppm: null, ppm_efectiva: null, tiempo_ms: 0 }),
    ];
    await base(nombre).table("sesiones").bulkAdd(filas);
    const res = await r.obtenerLecturas(ana.id);
    if (!res.ok) throw new Error(res.error);
    expect(porId(res.valor)).toEqual(porId(filas));
  });

  it("solo las del perfil pedido", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await base(nombre)
      .table("sesiones")
      .bulkAdd([sesion(ana.id, "a1"), sesion(beto.id, "b1"), sesion(beto.id, "b2")]);
    const a = await r.obtenerLecturas(ana.id);
    const b = await r.obtenerLecturas(beto.id);
    expect(a.ok && a.valor.map((s) => s.id)).toEqual(["a1"]);
    expect(b.ok && b.valor.map((s) => s.id).sort()).toEqual(["b1", "b2"]);
  });

  it("perfil sin sesiones: lista vacía", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    expect(await r.obtenerLecturas(ana.id)).toEqual({ ok: true, valor: [] });
  });

  it("perfil que no existe: lista vacía (no perfil_inexistente), sin crear nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    expect(await r.obtenerLecturas("no-existe")).toEqual({ ok: true, valor: [] });
    expect(await base(nombre).table("perfiles").count()).toBe(0);
  });

  it("solo lee: la base queda igual", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await base(nombre)
      .table("sesiones")
      .bulkAdd([sesion(ana.id, "s1"), sesion(ana.id, "s2")]);
    const antes = await volcado(nombre);
    expect((await r.obtenerLecturas(ana.id)).ok).toBe(true);
    expect(await volcado(nombre)).toEqual(antes);
  });

  it("sin IndexedDB (navegador que no deja guardar): no_disponible y no lanza", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    expect(await repo(nombreUnico()).obtenerLecturas("x")).toEqual({
      ok: false,
      error: "no_disponible",
    });
  });
});

describe("actualizarPreferencias: tema y recordatorio de respaldo (Bolt 026)", () => {
  it.each(["auto", "claro", "oscuro"] as const)("acepta tema %s y solo cambia eso", async (t) => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const antes = (await base(nombre).table("perfiles").get(ana.id)) as Fila;
    const res = await r.actualizarPreferencias(ana.id, { tema: t });
    expect(res).toEqual({ ok: true, valor: { ...ana, tema: t } });
    expect(await base(nombre).table("perfiles").get(ana.id)).toEqual({ ...antes, tema: t });
  });

  it("acepta recordatorio_respaldo false y true", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    expect(ana.recordatorio_respaldo).toBe(true);
    const apagado = await r.actualizarPreferencias(ana.id, { recordatorio_respaldo: false });
    expect(apagado).toEqual({ ok: true, valor: { ...ana, recordatorio_respaldo: false } });
    const encendido = await r.actualizarPreferencias(ana.id, { recordatorio_respaldo: true });
    expect(encendido).toEqual({ ok: true, valor: ana });
  });

  it("los cinco campos juntos en una llamada", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const cambios = {
      genero_preferido: "aventura",
      meta_diaria_min: 15,
      tamano_letra: "grande",
      tema: "oscuro",
      recordatorio_respaldo: false,
    } as const;
    const res = await r.actualizarPreferencias(ana.id, cambios);
    expect(res).toEqual({ ok: true, valor: { ...ana, ...cambios } });
    expect(await r.obtenerPerfil(ana.id)).toEqual({ ok: true, valor: { ...ana, ...cambios } });
  });

  it("cada perfil tiene su tema", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await r.actualizarPreferencias(ana.id, { tema: "oscuro" });
    await r.actualizarPreferencias(beto.id, { tema: "claro" });
    const a = await r.obtenerPerfil(ana.id);
    const b = await r.obtenerPerfil(beto.id);
    expect(a.ok && a.valor?.tema).toBe("oscuro");
    expect(b.ok && b.valor?.tema).toBe("claro");
  });

  const invalidos: [string, Record<string, unknown>][] = [
    ["tema desconocido", { tema: "rosa" }],
    ["tema en inglés", { tema: "dark" }],
    ["tema con mayúscula", { tema: "Oscuro" }],
    ["tema automático escrito entero", { tema: "automatico" }],
    ["tema null", { tema: null }],
    ["tema como número", { tema: 1 }],
    ["recordatorio como texto", { recordatorio_respaldo: "true" }],
    ["recordatorio como número", { recordatorio_respaldo: 1 }],
    ["recordatorio 0", { recordatorio_respaldo: 0 }],
    ["recordatorio null", { recordatorio_respaldo: null }],
  ];
  for (const [caso, cambios] of invalidos)
    it(`${caso}: preferencia_invalida y el perfil sin cambios`, async () => {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const ana = await crear(r, "Ana");
      const antes = await base(nombre).table("perfiles").get(ana.id);
      expect(await r.actualizarPreferencias(ana.id, cambios as Cambios)).toEqual({
        ok: false,
        error: "preferencia_invalida",
      });
      expect(await base(nombre).table("perfiles").get(ana.id)).toEqual(antes);
    });

  it("un tema inválido junto a otros valores válidos: no se escribe ninguno", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const antes = await base(nombre).table("perfiles").get(ana.id);
    const res = await r.actualizarPreferencias(ana.id, {
      meta_diaria_min: 10,
      recordatorio_respaldo: false,
      tema: "noche",
    } as unknown as Cambios);
    expect(res).toEqual({ ok: false, error: "preferencia_invalida" });
    expect(await base(nombre).table("perfiles").get(ana.id)).toEqual(antes);
  });

  it("perfil que no existe: perfil_inexistente", async () => {
    const r = repo(nombreUnico());
    expect(await r.actualizarPreferencias("no-existe", { tema: "oscuro" })).toEqual({
      ok: false,
      error: "perfil_inexistente",
    });
  });

  it("el tema y el recordatorio viajan en el respaldo y vuelven iguales", async () => {
    const ro = repo(nombreUnico());
    const ana = await crear(ro, "Ana");
    const act = await ro.actualizarPreferencias(ana.id, {
      tema: "oscuro",
      recordatorio_respaldo: false,
    });
    if (!act.ok) throw new Error(act.error);
    const leidos = await ro.leerParaRespaldo([ana.id]);
    if (!leidos.ok) throw new Error(leidos.error);
    const texto = JSON.stringify(
      await armarRespaldo(leidos.valor, new Date("2027-01-05T00:00:00.000Z"), "0.1.0"),
    );
    const analisis = await analizarRespaldo(texto, { perfiles: [], ultimaSesionPorPerfil: {} });
    if (!analisis.ok) throw new Error(`el archivo propio no pasó: ${analisis.error}`);
    const rd = repo(nombreUnico());
    expect((await rd.importarRespaldo(analisis.informe, { [ana.id]: "importar" })).ok).toBe(true);
    const importado = await rd.obtenerPerfil(ana.id);
    expect(importado.ok && importado.valor).toMatchObject({
      tema: "oscuro",
      recordatorio_respaldo: false,
    });
  });
});
