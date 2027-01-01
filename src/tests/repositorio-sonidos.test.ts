// @QA Bolt 027, historia 2: el campo `sonidos` del perfil, en el repositorio y en el respaldo
// (docs/bolts/027-safy-celebraciones-y-sonidos.md, secciones 3 y 4; decisión 1: apagados por
// defecto). Escritas antes de implementar (D-31).
//
// Interpretaciones fijadas por @QA (que @Builder debe respetar):
// 1. `Perfil` suma `sonidos: boolean`. crearPerfil lo crea en false.
// 2. Sin cambio de esquema: VERSION_ESQUEMA sigue en 2 y no hay migración de la base. Un perfil
//    guardado antes (sin el campo) se LEE con `sonidos: false` (como `meta_cumplida_dia`), sin
//    reescribir la fila.
// 3. actualizarPreferencias acepta `sonidos` (solo true o false, como recordatorio_respaldo); otro
//    valor: preferencia_invalida sin escribir nada. Es lo que usa Ajustes → Sonidos.
// 4. Respaldo: el formato del archivo sigue en la versión 2. `sonidos` viaja con el perfil; un
//    perfil del archivo SIN el campo (archivos exportados antes de este Bolt, v1 o v2) se importa
//    con `sonidos: false`. El archivo es una entrada no confiable: un `sonidos` que no es booleano
//    («sí», 1, null) se rechaza con datos_invalidos, sin escribir nada.
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type Perfil, type RepositorioProgreso, VERSION_ESQUEMA } from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { crearRepositorio } from "../datos/repositorio";
import { analizarRespaldo } from "../respaldo/analizar";
import { armarRespaldo } from "../respaldo/armar";
import { calcularHuella } from "../respaldo/huella";

type Repo = RepositorioProgreso & { cerrar(): void };
type Cambios = Parameters<RepositorioProgreso["actualizarPreferencias"]>[1];
type Fila = Record<string, unknown>;
// biome-ignore lint/suspicious/noExplicitAny: estas pruebas alteran el archivo a propósito
type Crudo = any;

const EXPORTADO = new Date("2027-01-05T15:30:00.000Z");
const SIN_LOCAL = { perfiles: [] as Perfil[], ultimaSesionPorPerfil: {} as Record<string, string> };

let n = 0;
const nombreUnico = () => `sonidos-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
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

/** Una fila de perfil como las guardadas antes de este Bolt: sin `sonidos`. */
function filaVieja(id: string, apodo: string): Fila {
  return {
    id,
    apodo,
    apodo_normalizado: apodo.toLowerCase(),
    avatar: "gato",
    genero_preferido: "aventura",
    xp_total: 40,
    racha_actual: 1,
    racha_maxima: 3,
    ultima_actividad: "2027-01-04",
    gracia_usada_semana: null,
    meta_diaria_min: 10,
    tamano_letra: "grande",
    tema: "oscuro",
    creado_en: "2026-12-01T10:00:00.000Z",
    ultimo_respaldo: null,
    recordatorio_respaldo: true,
    meta_cumplida_dia: null,
  };
}

const clon = (x: unknown): Crudo => JSON.parse(JSON.stringify(x));
async function rehuella(obj: Crudo): Promise<Crudo> {
  const { integridad: _fuera, ...contenido } = obj;
  return { ...obj, integridad: { algoritmo: "SHA-256", huella: await calcularHuella(contenido) } };
}

/** Exporta con el repositorio `ro` los perfiles `ids` y devuelve el archivo como objeto. */
async function exportar(ro: Repo, ids: string[]): Promise<Crudo> {
  const leidos = await ro.leerParaRespaldo(ids);
  if (!leidos.ok) throw new Error(leidos.error);
  return clon(await armarRespaldo(leidos.valor, EXPORTADO, "0.1.0"));
}
/** Importa el archivo en una base nueva y devuelve el perfil `id` tal como quedó. */
async function importarEnOtra(archivo: Crudo, id: string): Promise<Perfil | null> {
  const analisis = await analizarRespaldo(JSON.stringify(archivo), SIN_LOCAL);
  if (!analisis.ok) throw new Error(`el archivo no pasó: ${analisis.error}`);
  const rd = repo(nombreUnico());
  const imp = await rd.importarRespaldo(analisis.informe, { [id]: "importar" });
  if (!imp.ok) throw new Error(imp.error);
  const p = await rd.obtenerPerfil(id);
  if (!p.ok) throw new Error(p.error);
  return p.valor;
}

describe("el perfil y sus sonidos", () => {
  it("sin cambio de esquema: la versión sigue en 2", () => {
    expect(VERSION_ESQUEMA).toBe(2);
  });

  it("un perfil nuevo tiene los sonidos apagados (también guardado así)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    expect(ana.sonidos).toBe(false);
    const leido = await r.obtenerPerfil(ana.id);
    expect(leido.ok && leido.valor?.sonidos).toBe(false);
    const fila = (await base(nombre).table("perfiles").get(ana.id)) as Fila;
    expect(fila.sonidos).toBe(false);
  });

  it("un perfil guardado antes (sin el campo) se lee con sonidos false, sin reescribir la fila", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await crear(r, "Primero"); // abre la base con el esquema actual
    await base(nombre).table("perfiles").put(filaVieja("viejo", "Viejo"));
    const uno = await r.obtenerPerfil("viejo");
    expect(uno.ok && uno.valor?.sonidos).toBe(false);
    const lista = await r.listarPerfiles();
    if (!lista.ok) throw new Error(lista.error);
    expect(lista.valor.find((p) => p.id === "viejo")?.sonidos).toBe(false);
    const fila = (await base(nombre).table("perfiles").get("viejo")) as Fila;
    expect("sonidos" in fila).toBe(false);
  });

  it("las otras lecturas del perfil viejo no cambian por el campo nuevo", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await crear(r, "Primero");
    const vieja = filaVieja("viejo", "Viejo");
    await base(nombre).table("perfiles").put(vieja);
    const uno = await r.obtenerPerfil("viejo");
    const { apodo_normalizado: _interno, ...publico } = vieja;
    expect(uno).toEqual({ ok: true, valor: { ...publico, sonidos: false } });
  });
});

describe("actualizarPreferencias: sonidos", () => {
  it("enciende y apaga, y solo cambia eso", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const antes = (await base(nombre).table("perfiles").get(ana.id)) as Fila;
    const on = await r.actualizarPreferencias(ana.id, { sonidos: true });
    expect(on).toEqual({ ok: true, valor: { ...ana, sonidos: true } });
    expect(await base(nombre).table("perfiles").get(ana.id)).toEqual({ ...antes, sonidos: true });
    const off = await r.actualizarPreferencias(ana.id, { sonidos: false });
    expect(off).toEqual({ ok: true, valor: { ...ana, sonidos: false } });
  });

  it("un perfil viejo (sin el campo) se puede encender", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await crear(r, "Primero");
    await base(nombre).table("perfiles").put(filaVieja("viejo", "Viejo"));
    const on = await r.actualizarPreferencias("viejo", { sonidos: true });
    expect(on.ok && on.valor.sonidos).toBe(true);
    const leido = await r.obtenerPerfil("viejo");
    expect(leido.ok && leido.valor?.sonidos).toBe(true);
  });

  it("cada perfil tiene su ajuste", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await r.actualizarPreferencias(ana.id, { sonidos: true });
    const a = await r.obtenerPerfil(ana.id);
    const b = await r.obtenerPerfil(beto.id);
    expect(a.ok && a.valor?.sonidos).toBe(true);
    expect(b.ok && b.valor?.sonidos).toBe(false);
  });

  const invalidos: [string, unknown][] = [
    ["texto «true»", "true"],
    ["texto «sí»", "sí"],
    ["número 1", 1],
    ["número 0", 0],
    ["null", null],
  ];
  for (const [caso, valor] of invalidos)
    it(`${caso}: preferencia_invalida y el perfil sin cambios`, async () => {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const ana = await crear(r, "Ana");
      const antes = await base(nombre).table("perfiles").get(ana.id);
      expect(
        await r.actualizarPreferencias(ana.id, { sonidos: valor } as unknown as Cambios),
      ).toEqual({ ok: false, error: "preferencia_invalida" });
      expect(await base(nombre).table("perfiles").get(ana.id)).toEqual(antes);
    });

  it("un sonidos inválido junto a otros valores válidos: no se escribe ninguno", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const antes = await base(nombre).table("perfiles").get(ana.id);
    const res = await r.actualizarPreferencias(ana.id, {
      tema: "oscuro",
      sonidos: "si",
    } as unknown as Cambios);
    expect(res).toEqual({ ok: false, error: "preferencia_invalida" });
    expect(await base(nombre).table("perfiles").get(ana.id)).toEqual(antes);
  });

  it("perfil que no existe: perfil_inexistente", async () => {
    const r = repo(nombreUnico());
    expect(await r.actualizarPreferencias("no-existe", { sonidos: true })).toEqual({
      ok: false,
      error: "perfil_inexistente",
    });
  });
});

describe("respaldo: los sonidos viajan con el perfil", () => {
  it("encendidos: se exportan y vuelven encendidos; el formato sigue en la versión 2", async () => {
    const ro = repo(nombreUnico());
    const ana = await crear(ro, "Ana");
    await ro.actualizarPreferencias(ana.id, { sonidos: true });
    const a = await exportar(ro, [ana.id]);
    expect(a.version_formato).toBe(2);
    expect(a.version_esquema).toBe(2);
    expect(a.perfiles[0].perfil.sonidos).toBe(true);
    expect((await importarEnOtra(a, ana.id))?.sonidos).toBe(true);
  });

  it("apagados: se exportan como false y vuelven apagados", async () => {
    const ro = repo(nombreUnico());
    const ana = await crear(ro, "Ana");
    const a = await exportar(ro, [ana.id]);
    expect(a.perfiles[0].perfil.sonidos).toBe(false);
    expect((await importarEnOtra(a, ana.id))?.sonidos).toBe(false);
  });

  it("un perfil viejo (fila sin el campo) se exporta con sonidos false", async () => {
    const nombre = nombreUnico();
    const ro = repo(nombre);
    await crear(ro, "Primero");
    await base(nombre).table("perfiles").put(filaVieja("viejo", "Viejo"));
    const a = await exportar(ro, ["viejo"]);
    expect(a.perfiles[0].perfil.sonidos).toBe(false);
  });

  it("un archivo v2 sin el campo (exportado antes de este Bolt) se importa con los sonidos apagados", async () => {
    const ro = repo(nombreUnico());
    const ana = await crear(ro, "Ana");
    await ro.actualizarPreferencias(ana.id, { sonidos: true, tema: "claro" });
    const a = await exportar(ro, [ana.id]);
    delete a.perfiles[0].perfil.sonidos;
    const importado = await importarEnOtra(await rehuella(a), ana.id);
    expect(importado?.sonidos).toBe(false);
    // Lo demás del perfil llega igual.
    expect(importado?.tema).toBe("claro");
    expect(importado?.apodo).toBe("Ana");
  });

  it("un archivo v1 (sin el campo) se importa con los sonidos apagados", async () => {
    const ro = repo(nombreUnico());
    const ana = await crear(ro, "Ana");
    const { sonidos: _s, meta_cumplida_dia: _m, ...perfilViejo } = ana;
    const contenido = {
      formato: "lectura-respaldo",
      version_formato: 1,
      version_esquema: 1,
      exportado_en: "2027-01-02T15:30:00.000Z",
      app: "0.1.0",
      perfiles: [
        {
          perfil: perfilViejo,
          progreso_leccion: [],
          sesiones: [],
          respuestas: [],
          medallas_perfil: [],
        },
      ],
    };
    const v1 = {
      ...contenido,
      integridad: { algoritmo: "SHA-256", huella: await calcularHuella(contenido) },
    };
    expect((await importarEnOtra(v1, ana.id))?.sonidos).toBe(false);
  });

  it("el informe del archivo sin el campo ya trae sonidos false (antes de escribir)", async () => {
    const ro = repo(nombreUnico());
    const ana = await crear(ro, "Ana");
    const a = await exportar(ro, [ana.id]);
    delete a.perfiles[0].perfil.sonidos;
    const r = await analizarRespaldo(JSON.stringify(await rehuella(a)), SIN_LOCAL);
    if (!r.ok) throw new Error(r.error);
    expect(r.informe.perfiles[0]?.registros.perfil.sonidos).toBe(false);
  });

  for (const [caso, valor] of [
    ["texto «sí»", "sí"],
    ["texto «true»", "true"],
    ["número 1", 1],
    ["null", null],
    ["objeto", { activo: true }],
  ] as const)
    it(`sonidos ${caso} en el archivo: datos_invalidos y no se escribe nada`, async () => {
      const ro = repo(nombreUnico());
      const ana = await crear(ro, "Ana");
      const a = await exportar(ro, [ana.id]);
      a.perfiles[0].perfil.sonidos = valor;
      const nombre = nombreUnico();
      const local = repo(nombre);
      await crear(local, "Local");
      const antes = await base(nombre).table("perfiles").toArray();
      const r = await analizarRespaldo(JSON.stringify(await rehuella(a)), SIN_LOCAL);
      expect(r.ok ? "ok" : r.error).toBe("datos_invalidos");
      expect(await base(nombre).table("perfiles").toArray()).toEqual(antes);
    });
});
