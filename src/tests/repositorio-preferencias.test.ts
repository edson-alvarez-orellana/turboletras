// @QA Bolt 019, historia 2: `actualizarPreferencias` de RepositorioProgreso sobre IndexedDB simulada.
// Escritas antes de implementar (D-31). Firma (docs/bolts/019-habitos-y-meta.md, sección 4):
//   actualizarPreferencias(perfilId,
//     cambios: Partial<Pick<Perfil, "genero_preferido" | "meta_diaria_min" | "tamano_letra">>)
//     -> Promise<Resultado<Perfil>>
//
// Interpretaciones fijadas:
// - Solo cambia los campos indicados de esos tres; los demás campos del perfil (XP, racha,
//   ultima_actividad, apodo, tema, respaldo…) quedan igual. Devuelve el perfil completo ya
//   actualizado, igual a lo que da obtenerPerfil (sin el campo interno apodo_normalizado).
// - Valores válidos: genero_preferido ∈ {misterio, aventura, ciencia_ficcion, mezclar},
//   meta_diaria_min ∈ {5, 10, 15, 20} (número), tamano_letra ∈ {pequena, normal, grande}.
// - NUEVO código de error `preferencia_invalida` (se agrega a ErrorRepositorio): un valor fuera de la
//   lista, de otro tipo o null. Con un solo valor inválido no se escribe NADA (tampoco los válidos).
// - Otras claves que lleguen en `cambios` (a la fuerza, fuera del tipo) nunca se escriben: se
//   ignoran o se rechazan con preferencia_invalida, pero el perfil no cambia en esos campos.
// - Bolt 026: también acepta `tema` y `recordatorio_respaldo` (ver repositorio-ajustes.test.ts).
// - `cambios` vacío: ok, devuelve el perfil sin cambios.
// - Perfil que no existe: perfil_inexistente, sin crear nada. Fallo de escritura: cuota_llena.
// - No toca progreso_leccion ni sesiones. Sin cambio de esquema ni de formato del respaldo: las
//   preferencias viajan en el respaldo y vuelven iguales al importarlo en una base limpia.
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Perfil, RepositorioProgreso } from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { crearRepositorio } from "../datos/repositorio";
import { analizarRespaldo } from "../respaldo/analizar";
import { armarRespaldo } from "../respaldo/armar";

type Repo = RepositorioProgreso & { cerrar(): void };
type Cambios = Parameters<RepositorioProgreso["actualizarPreferencias"]>[1];
type Fila = Record<string, unknown>;

let n = 0;
const nombreUnico = () => `pref-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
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
async function filaPerfil(nombre: string, id: string): Promise<Fila | undefined> {
  return (await base(nombre).table("perfiles").get(id)) as Fila | undefined;
}

/** Hace fallar con «sin espacio» toda escritura sobre esa tabla (prototipo común de Dexie). */
function romperEscrituras(nombre: string, tabla: string) {
  type Metodo = (this: { name: string }, ...a: unknown[]) => unknown;
  let proto = Object.getPrototypeOf(base(nombre).table(tabla));
  while (proto && !Object.hasOwn(proto, "bulkAdd")) proto = Object.getPrototypeOf(proto);
  if (!proto) throw new Error("no se encontró el prototipo de las tablas de Dexie");
  const metodos = proto as Record<string, Metodo>;
  for (const metodo of ["add", "put", "update", "bulkAdd", "bulkPut", "upsert", "modify"]) {
    const original = metodos[metodo];
    if (typeof original !== "function") continue;
    vi.spyOn(metodos, metodo).mockImplementation(function (this: { name: string }, ...args) {
      if (this.name === tabla)
        return Promise.reject(new DOMException("sin espacio", "QuotaExceededError"));
      return original.apply(this, args);
    });
  }
}

describe("actualizarPreferencias: lo que guarda", () => {
  it("guarda los tres campos y devuelve el perfil completo actualizado", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const res = await r.actualizarPreferencias(ana.id, {
      genero_preferido: "ciencia_ficcion",
      meta_diaria_min: 15,
      tamano_letra: "grande",
    });
    if (!res.ok) throw new Error(res.error);
    const esperado = {
      ...ana,
      genero_preferido: "ciencia_ficcion",
      meta_diaria_min: 15,
      tamano_letra: "grande",
    };
    expect(res.valor).toEqual(esperado);
    expect(await r.obtenerPerfil(ana.id)).toEqual({ ok: true, valor: esperado });
    // En la base, el resto de la fila (incluido el campo interno) queda igual.
    const fila = await filaPerfil(nombre, ana.id);
    expect(fila).toMatchObject(esperado);
    expect(fila?.apodo_normalizado).toBe("ana");
    expect(res.valor).not.toHaveProperty("apodo_normalizado");
  });

  it("un solo campo: cambia ese y deja los otros dos", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const a = await r.actualizarPreferencias(ana.id, { tamano_letra: "pequena" });
    expect(a).toEqual({ ok: true, valor: { ...ana, tamano_letra: "pequena" } });
    const b = await r.actualizarPreferencias(ana.id, { meta_diaria_min: 20 });
    expect(b).toEqual({
      ok: true,
      valor: { ...ana, tamano_letra: "pequena", meta_diaria_min: 20 },
    });
    const c = await r.actualizarPreferencias(ana.id, { genero_preferido: "misterio" });
    expect(c).toEqual({
      ok: true,
      valor: { ...ana, tamano_letra: "pequena", meta_diaria_min: 20, genero_preferido: "misterio" },
    });
  });

  it("acepta todos los valores de la lista", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    for (const g of ["misterio", "aventura", "ciencia_ficcion", "mezclar"] as const)
      expect((await r.actualizarPreferencias(ana.id, { genero_preferido: g })).ok, g).toBe(true);
    for (const m of [5, 10, 15, 20])
      expect((await r.actualizarPreferencias(ana.id, { meta_diaria_min: m })).ok, `${m}`).toBe(
        true,
      );
    for (const t of ["pequena", "normal", "grande"] as const)
      expect((await r.actualizarPreferencias(ana.id, { tamano_letra: t })).ok, t).toBe(true);
    const fin = await r.obtenerPerfil(ana.id);
    expect(fin.ok && fin.valor).toMatchObject({
      genero_preferido: "mezclar",
      meta_diaria_min: 20,
      tamano_letra: "grande",
    });
  });

  it("cambios vacíos: ok y el perfil igual", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    expect(await r.actualizarPreferencias(ana.id, {})).toEqual({ ok: true, valor: ana });
  });

  it("no toca XP, racha, ultima_actividad, tema, apodo, avatar ni respaldo", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const db = base(nombre);
    const datos = {
      xp_total: 120,
      racha_actual: 3,
      racha_maxima: 5,
      ultima_actividad: "2027-01-02",
      gracia_usada_semana: "2027-W01",
      tema: "oscuro",
      ultimo_respaldo: "2027-01-01T10:00:00.000Z",
      recordatorio_respaldo: false,
    };
    await db.table("perfiles").update(ana.id, datos);
    const antes = (await filaPerfil(nombre, ana.id)) as Fila;
    const res = await r.actualizarPreferencias(ana.id, { meta_diaria_min: 10 });
    expect(res.ok).toBe(true);
    expect(await filaPerfil(nombre, ana.id)).toEqual({ ...antes, meta_diaria_min: 10 });
  });

  it("solo cambia el perfil indicado", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await r.actualizarPreferencias(ana.id, {
      tamano_letra: "grande",
      genero_preferido: "aventura",
    });
    expect(await r.obtenerPerfil(beto.id)).toEqual({ ok: true, valor: beto });
  });

  it("no escribe progreso ni sesiones", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await r.actualizarPreferencias(ana.id, { tamano_letra: "grande" });
    const db = base(nombre);
    expect(await db.table("progreso_leccion").toArray()).toEqual([]);
    expect(await db.table("sesiones").toArray()).toEqual([]);
    expect(await db.table("respuestas").toArray()).toEqual([]);
  });
});

describe("actualizarPreferencias: valores no válidos", () => {
  const invalidos: [string, Record<string, unknown>][] = [
    ["género desconocido", { genero_preferido: "terror" }],
    ["género en mayúsculas", { genero_preferido: "Misterio" }],
    ["género null", { genero_preferido: null }],
    ["minutos fuera de la lista", { meta_diaria_min: 7 }],
    ["minutos 0", { meta_diaria_min: 0 }],
    ["minutos 25", { meta_diaria_min: 25 }],
    ["minutos negativos", { meta_diaria_min: -5 }],
    ["minutos decimales", { meta_diaria_min: 5.5 }],
    ["minutos como texto", { meta_diaria_min: "10" }],
    ["minutos NaN", { meta_diaria_min: Number.NaN }],
    ["minutos null", { meta_diaria_min: null }],
    ["letra desconocida", { tamano_letra: "enorme" }],
    ["letra con eñe", { tamano_letra: "pequeña" }],
    ["letra como número", { tamano_letra: 2 }],
  ];
  for (const [caso, cambios] of invalidos)
    it(`${caso}: preferencia_invalida y el perfil sin cambios`, async () => {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const ana = await crear(r, "Ana");
      const antes = await filaPerfil(nombre, ana.id);
      expect(await r.actualizarPreferencias(ana.id, cambios as Cambios)).toEqual({
        ok: false,
        error: "preferencia_invalida",
      });
      expect(await filaPerfil(nombre, ana.id)).toEqual(antes);
    });

  it("un valor inválido junto a otros válidos: no se escribe ninguno", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const antes = await filaPerfil(nombre, ana.id);
    const res = await r.actualizarPreferencias(ana.id, {
      genero_preferido: "aventura",
      tamano_letra: "grande",
      meta_diaria_min: 12,
    } as Cambios);
    expect(res).toEqual({ ok: false, error: "preferencia_invalida" });
    expect(await filaPerfil(nombre, ana.id)).toEqual(antes);
  });

  // Bolt 026: `tema` y `recordatorio_respaldo` ya son preferencias (repositorio-ajustes.test.ts).
  it("otras claves a la fuerza (XP, apodo, id) nunca se escriben", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const antes = (await filaPerfil(nombre, ana.id)) as Fila;
    const res = await r.actualizarPreferencias(ana.id, {
      tamano_letra: "grande",
      xp_total: 9999,
      apodo: "Otra",
      apodo_normalizado: "otra",
      id: "otro-id",
      racha_actual: 50,
    } as unknown as Cambios);
    if (!res.ok) expect(res.error).toBe("preferencia_invalida");
    const despues = (await filaPerfil(nombre, ana.id)) as Fila;
    expect(despues).toBeDefined();
    for (const k of ["xp_total", "apodo", "apodo_normalizado", "id", "racha_actual"])
      expect(despues[k], k).toEqual(antes[k]);
    expect(await base(nombre).table("perfiles").count()).toBe(1);
  });
});

describe("actualizarPreferencias: bordes", () => {
  it("perfil que no existe (o borrado en otra pestaña): perfil_inexistente sin crear nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    expect(await r.actualizarPreferencias("no-existe", { tamano_letra: "grande" })).toEqual({
      ok: false,
      error: "perfil_inexistente",
    });
    const ana = await crear(r, "Ana");
    // Otra pestaña lo borra.
    const otra = repo(nombre);
    expect((await otra.borrarPerfil(ana.id)).ok).toBe(true);
    expect(await r.actualizarPreferencias(ana.id, { meta_diaria_min: 10 })).toEqual({
      ok: false,
      error: "perfil_inexistente",
    });
    expect(await base(nombre).table("perfiles").toArray()).toEqual([]);
  });

  it("si escribir falla (sin espacio): cuota_llena y el perfil sin cambios", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const antes = await filaPerfil(nombre, ana.id);
    romperEscrituras(nombre, "perfiles");
    expect(await r.actualizarPreferencias(ana.id, { tamano_letra: "grande" })).toEqual({
      ok: false,
      error: "cuota_llena",
    });
    vi.restoreAllMocks();
    expect(await filaPerfil(nombre, ana.id)).toEqual(antes);
  });

  it("dos llamadas seguidas sin esperar: gana la última y no se pierde ningún campo", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const [a, b] = await Promise.all([
      r.actualizarPreferencias(ana.id, { tamano_letra: "grande", meta_diaria_min: 10 }),
      r.actualizarPreferencias(ana.id, { genero_preferido: "misterio" }),
    ]);
    expect(a.ok && b.ok).toBe(true);
    const fin = await r.obtenerPerfil(ana.id);
    expect(fin.ok && fin.valor).toMatchObject({
      tamano_letra: "grande",
      meta_diaria_min: 10,
      genero_preferido: "misterio",
    });
  });
});

describe("respaldo con las preferencias", () => {
  it("ida y vuelta: exportar e importar en una base limpia trae el mismo género, minutos y letra", async () => {
    const ro = repo(nombreUnico());
    const ana = await crear(ro, "Ana");
    const act = await ro.actualizarPreferencias(ana.id, {
      genero_preferido: "aventura",
      meta_diaria_min: 20,
      tamano_letra: "pequena",
    });
    if (!act.ok) throw new Error(act.error);
    const leidos = await ro.leerParaRespaldo([ana.id]);
    if (!leidos.ok) throw new Error(leidos.error);
    expect(leidos.valor[0]?.perfil).toMatchObject({
      genero_preferido: "aventura",
      meta_diaria_min: 20,
      tamano_letra: "pequena",
    });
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
    const importado = await rd.obtenerPerfil(ana.id);
    if (!importado.ok || !importado.valor) throw new Error("no se importó el perfil");
    expect(importado.valor).toMatchObject({
      genero_preferido: "aventura",
      meta_diaria_min: 20,
      tamano_letra: "pequena",
    });
  });
});
