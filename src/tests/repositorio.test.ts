// @QA Bolt 009: RepositorioProgreso (crear, listar, obtener, tieneProgreso) sobre IndexedDB simulada.
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import {
  type DatosPerfilNuevo,
  MAX_PERFILES,
  type Perfil,
  type RepositorioProgreso,
} from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { crearRepositorio } from "../datos/repositorio";

type Repo = RepositorioProgreso & { cerrar(): void };

let n = 0;
const nombreUnico = () => `repo-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
const cierres: (() => void)[] = [];
afterEach(() => {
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

async function crear(r: Repo, apodo: string, avatar = "zorro"): Promise<Perfil> {
  const res = await r.crearPerfil({ apodo, avatar });
  if (!res.ok) throw new Error(`no se pudo crear ${apodo}: ${res.error}`);
  return res.valor;
}

const nombres = (ps: Perfil[]) => ps.map((p) => p.apodo);

describe("crearPerfil: valores iniciales", () => {
  it("guarda con los valores iniciales de la seccion 4, un uuid y creado_en ISO", async () => {
    const r = repo(nombreUnico());
    const antes = Date.now();
    const res = await r.crearPerfil({ apodo: "Mateo", avatar: "gato" });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const p = res.valor;
    expect(p).toMatchObject({
      apodo: "Mateo",
      avatar: "gato",
      genero_preferido: "mezclar",
      xp_total: 0,
      racha_actual: 0,
      racha_maxima: 0,
      ultima_actividad: null,
      gracia_usada_semana: null,
      meta_diaria_min: 5,
      tamano_letra: "normal",
      tema: "auto",
      ultimo_respaldo: null,
      recordatorio_respaldo: true,
      meta_cumplida_dia: null, // Bolt 024
    });
    expect(p.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    expect(p.creado_en).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/);
    const t = new Date(p.creado_en).getTime();
    expect(t).toBeGreaterThanOrEqual(antes - 5000);
    expect(t).toBeLessThanOrEqual(Date.now() + 5000);
  });

  it("el perfil devuelto no incluye el campo interno apodo_normalizado", async () => {
    const r = repo(nombreUnico());
    const p = await crear(r, "Mateo");
    expect(p).not.toHaveProperty("apodo_normalizado");
    const lista = await r.listarPerfiles();
    expect(lista.ok && lista.valor[0]).not.toHaveProperty("apodo_normalizado");
    const uno = await r.obtenerPerfil(p.id);
    expect(uno.ok && uno.valor).not.toHaveProperty("apodo_normalizado");
  });

  it("dos perfiles tienen ids distintos", async () => {
    const r = repo(nombreUnico());
    const a = await crear(r, "Ana");
    const b = await crear(r, "Beto");
    expect(a.id).not.toBe(b.id);
  });

  it("guarda el apodo ya sin espacios en los extremos", async () => {
    const r = repo(nombreUnico());
    const p = await crear(r, "  Mateo  ");
    expect(p.apodo).toBe("Mateo");
  });
});

describe("listarPerfiles y obtenerPerfil", () => {
  it("sin perfiles devuelve una lista vacia (datos vacios)", async () => {
    const r = repo(nombreUnico());
    expect(await r.listarPerfiles()).toEqual({ ok: true, valor: [] });
  });

  it("devuelve del mas antiguo al mas reciente", async () => {
    const r = repo(nombreUnico());
    for (const a of ["Ana", "Beto", "Carla", "Dani"]) {
      await crear(r, a);
      await new Promise((ok) => setTimeout(ok, 3));
    }
    const lista = await r.listarPerfiles();
    expect(lista.ok && nombres(lista.valor)).toEqual(["Ana", "Beto", "Carla", "Dani"]);
  });

  it("obtenerPerfil devuelve el perfil por id y null si no existe", async () => {
    const r = repo(nombreUnico());
    const p = await crear(r, "Mateo");
    expect(await r.obtenerPerfil(p.id)).toEqual({ ok: true, valor: p });
    expect(await r.obtenerPerfil("no-existe")).toEqual({ ok: true, valor: null });
  });
});

describe("persistencia", () => {
  it("los datos persisten al cerrar y reabrir la base (segunda instancia)", async () => {
    const nombre = nombreUnico();
    const uno = crearRepositorio({ nombreBase: nombre });
    const creado = await crear(uno, "Mateo", "leon");
    await crear(uno, "Luna", "panda");
    uno.cerrar();

    const dos = repo(nombre);
    const lista = await dos.listarPerfiles();
    expect(lista.ok).toBe(true);
    if (!lista.ok) return;
    expect(lista.valor).toHaveLength(2);
    // Los dos pueden crearse en el mismo milisegundo: no se depende del orden del empate.
    const mateo = lista.valor.find((p) => p.id === creado.id);
    expect(mateo).toEqual(creado);
    expect(mateo).toMatchObject({ apodo: "Mateo", avatar: "leon" });
    expect(lista.valor.map((p) => p.apodo).sort()).toEqual(["Luna", "Mateo"]);
  });

  it("dos instancias abiertas a la vez (dos pestañas) ven los mismos perfiles sin duplicados", async () => {
    const nombre = nombreUnico();
    const a = repo(nombre);
    const b = repo(nombre);
    await crear(a, "Mateo");
    await crear(b, "Luna");
    for (const r of [a, b]) {
      const lista = await r.listarPerfiles();
      expect(lista.ok && nombres(lista.valor).sort()).toEqual(["Luna", "Mateo"]);
    }
  });

  it("sin opciones usa la base lectura_datos (y crearRepositorio no lanza)", () => {
    const r = crearRepositorio();
    expect(() => r.cerrar()).not.toThrow();
  });
});

describe("apodo repetido", () => {
  const variantes = ["mateo", " Mateo ", "Matéo", "MATEO", "Mateo"];
  for (const v of variantes) {
    it(`«${v}» se rechaza con apodo_repetido y no escribe nada`, async () => {
      const nombre = nombreUnico();
      const r = repo(nombre);
      await crear(r, "Mateo");
      const res = await r.crearPerfil({ apodo: v, avatar: "zorro" });
      expect(res).toEqual({ ok: false, error: "apodo_repetido" });
      expect(await base(nombre).table("perfiles").count()).toBe(1);
    });
  }

  it("«Mateo2» se acepta", async () => {
    const r = repo(nombreUnico());
    await crear(r, "Mateo");
    const res = await r.crearPerfil({ apodo: "Mateo2", avatar: "zorro" });
    expect(res.ok).toBe(true);
  });

  it("el repetido se detecta tambien con el perfil guardado con tilde", async () => {
    const r = repo(nombreUnico());
    await crear(r, "Matéo");
    expect(await r.crearPerfil({ apodo: "MATEO", avatar: "zorro" })).toEqual({
      ok: false,
      error: "apodo_repetido",
    });
  });

  it("dos crearPerfil a la vez con el mismo apodo: solo se crea uno", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const [a, b] = await Promise.all([
      r.crearPerfil({ apodo: "Mateo", avatar: "zorro" }),
      r.crearPerfil({ apodo: "mateo", avatar: "gato" }),
    ]);
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1);
    const fallo = a.ok ? b : a;
    expect(fallo).toEqual({ ok: false, error: "apodo_repetido" });
    expect(await base(nombre).table("perfiles").count()).toBe(1);
  });

  it("dos instancias (dos pestañas) creando el mismo apodo a la vez: solo se crea uno", async () => {
    const nombre = nombreUnico();
    const a = repo(nombre);
    const b = repo(nombre);
    const res = await Promise.all([
      a.crearPerfil({ apodo: "Mateo", avatar: "zorro" }),
      b.crearPerfil({ apodo: "Mateo", avatar: "zorro" }),
    ]);
    expect(res.filter((x) => x.ok)).toHaveLength(1);
    expect(await base(nombre).table("perfiles").count()).toBe(1);
  });
});

describe("limite de perfiles", () => {
  async function llenar(r: Repo, cuantos: number) {
    for (let i = 1; i <= cuantos; i++) await crear(r, `Perfil${i}`);
  }

  it("MAX_PERFILES es 8: se pueden crear 8", async () => {
    const r = repo(nombreUnico());
    await llenar(r, MAX_PERFILES);
    const lista = await r.listarPerfiles();
    expect(lista.ok && lista.valor).toHaveLength(8);
  });

  it("con 8 perfiles, el noveno devuelve limite_perfiles y no escribe", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await llenar(r, 8);
    expect(await r.crearPerfil({ apodo: "Noveno", avatar: "zorro" })).toEqual({
      ok: false,
      error: "limite_perfiles",
    });
    expect(await base(nombre).table("perfiles").count()).toBe(8);
  });

  it("dos creaciones simultaneas cuando ya hay 7 no pasan de 8", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await llenar(r, 7);
    const res = await Promise.all([
      r.crearPerfil({ apodo: "Octavo", avatar: "zorro" }),
      r.crearPerfil({ apodo: "Otro", avatar: "gato" }),
    ]);
    expect(res.filter((x) => x.ok)).toHaveLength(1);
    expect(res.find((x) => !x.ok)).toEqual({ ok: false, error: "limite_perfiles" });
    expect(await base(nombre).table("perfiles").count()).toBe(8);
  });

  it("dos instancias creando a la vez el octavo no pasan de 8", async () => {
    const nombre = nombreUnico();
    const a = repo(nombre);
    const b = repo(nombre);
    await llenar(a, 7);
    const res = await Promise.all([
      a.crearPerfil({ apodo: "Octavo", avatar: "zorro" }),
      b.crearPerfil({ apodo: "Otro", avatar: "gato" }),
    ]);
    expect(res.filter((x) => x.ok)).toHaveLength(1);
    expect(await base(nombre).table("perfiles").count()).toBe(8);
  });

  it("con 8 perfiles y un apodo repetido, se informa uno de los dos errores y no se escribe", async () => {
    const r = repo(nombreUnico());
    await llenar(r, 8);
    const res = await r.crearPerfil({ apodo: "perfil1", avatar: "zorro" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(["apodo_repetido", "limite_perfiles"]).toContain(res.error);
  });
});

describe("entradas invalidas: no escriben nada", () => {
  const casos: [string, DatosPerfilNuevo, string][] = [
    ["apodo de 1 letra", { apodo: "A", avatar: "zorro" }, "apodo_invalido"],
    ["apodo de 17 letras", { apodo: "a".repeat(17), avatar: "zorro" }, "apodo_invalido"],
    ["apodo vacio", { apodo: "", avatar: "zorro" }, "apodo_invalido"],
    ["apodo de solo espacios", { apodo: "     ", avatar: "zorro" }, "apodo_invalido"],
    ["avatar inexistente", { apodo: "Mateo", avatar: "dragon" }, "avatar_invalido"],
    ["avatar vacio", { apodo: "Mateo", avatar: "" }, "avatar_invalido"],
  ];
  for (const [nombreCaso, datos, error] of casos) {
    it(`${nombreCaso} devuelve ${error}`, async () => {
      const nombre = nombreUnico();
      const r = repo(nombre);
      expect(await r.crearPerfil(datos)).toEqual({ ok: false, error });
      expect(await base(nombre).table("perfiles").count()).toBe(0);
    });
  }

  it("16 letras y 2 letras (los limites) se aceptan", async () => {
    const r = repo(nombreUnico());
    expect((await r.crearPerfil({ apodo: "a".repeat(16), avatar: "zorro" })).ok).toBe(true);
    expect((await r.crearPerfil({ apodo: "Al", avatar: "zorro" })).ok).toBe(true);
  });

  const avatares = [
    "zorro",
    "panda",
    "buho",
    "pulpo",
    "unicornio",
    "tortuga",
    "gato",
    "rana",
    "pinguino",
    "leon",
    "conejo",
    "delfin",
  ];
  for (const id of avatares) {
    it(`el avatar predefinido «${id}» se acepta`, async () => {
      const r = repo(nombreUnico());
      expect((await r.crearPerfil({ apodo: "Mateo", avatar: id })).ok).toBe(true);
    });
  }
});

describe("apodos con marcas, emoji y ñ", () => {
  for (const apodo of ["<b>Hola</b>", "Sol 😀", "Ñandú", "Niño"]) {
    it(`«${apodo}» se guarda tal cual`, async () => {
      const nombre = nombreUnico();
      const r = repo(nombre);
      const p = await crear(r, apodo);
      expect(p.apodo).toBe(apodo);
      const lista = await r.listarPerfiles();
      expect(lista.ok && lista.valor[0]?.apodo).toBe(apodo);
      const fila = await base(nombre).table("perfiles").get(p.id);
      expect(fila.apodo).toBe(apodo);
    });
  }
});

describe("tieneProgreso", () => {
  it("es falso con un perfil nuevo", async () => {
    const r = repo(nombreUnico());
    const p = await crear(r, "Mateo");
    expect(await r.tieneProgreso(p.id)).toEqual({ ok: true, valor: false });
  });

  it("es verdadero con XP mayor que 0", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const p = await crear(r, "Mateo");
    await base(nombre).table("perfiles").update(p.id, { xp_total: 10 });
    expect(await r.tieneProgreso(p.id)).toEqual({ ok: true, valor: true });
  });

  it("es verdadero con al menos una sesion (aunque el XP sea 0)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const p = await crear(r, "Mateo");
    await base(nombre).table("sesiones").add({ id: "s1", perfil_id: p.id });
    expect(await r.tieneProgreso(p.id)).toEqual({ ok: true, valor: true });
  });

  it("la sesion de otro perfil no cuenta", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const a = await crear(r, "Ana");
    const b = await crear(r, "Beto");
    await base(nombre).table("sesiones").add({ id: "s1", perfil_id: b.id });
    expect(await r.tieneProgreso(a.id)).toEqual({ ok: true, valor: false });
    expect(await r.tieneProgreso(b.id)).toEqual({ ok: true, valor: true });
  });

  it("un id inexistente devuelve perfil_inexistente", async () => {
    const r = repo(nombreUnico());
    expect(await r.tieneProgreso("no-existe")).toEqual({ ok: false, error: "perfil_inexistente" });
  });
});
