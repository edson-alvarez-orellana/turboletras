// @QA Bolt 024, historia 3 (D-44): la versión 2 del archivo de respaldo.
//   - Exportar da `version_formato: 2` y `version_esquema: 2`, con `resultados_juego` en cada perfil,
//     cubiertos por la huella.
//   - Importar acepta archivos v1 (sin resultados de juego; el perfil queda igual, con
//     meta_cumplida_dia null) y v2; una versión desconocida se rechaza con `version_nueva`.
//   - Un `resultados_juego` mal formado (puntaje negativo, juego desconocido, perfil ajeno…) se
//     rechaza con `datos_invalidos` sin escribir nada: el archivo es una entrada no confiable.
//   - Ida y vuelta por el repositorio: los resultados de juego viajan y vuelven idénticos.
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import type { Perfil, RegistrosPerfil, RepositorioProgreso } from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { crearRepositorio } from "../datos/repositorio";
import { analizarRespaldo } from "../respaldo/analizar";
import { armarRespaldo } from "../respaldo/armar";
import { calcularHuella, verificarHuella } from "../respaldo/huella";

type Repo = RepositorioProgreso & { cerrar(): void };
// biome-ignore lint/suspicious/noExplicitAny: estas pruebas corrompen el archivo a propósito
type Crudo = any;

const EXPORTADO = new Date("2027-01-04T15:30:00.000Z");
const SIN_LOCAL = { perfiles: [] as Perfil[], ultimaSesionPorPerfil: {} as Record<string, string> };

let n = 0;
const nombreUnico = () => `rv2-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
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

function perfil(id: string, apodo: string): Perfil {
  return {
    id,
    apodo,
    avatar: "gato",
    genero_preferido: "aventura",
    xp_total: 60,
    racha_actual: 2,
    racha_maxima: 4,
    ultima_actividad: "2027-01-03",
    gracia_usada_semana: null,
    meta_diaria_min: 10,
    tamano_letra: "grande",
    tema: "oscuro",
    creado_en: "2026-12-01T10:00:00.000Z",
    ultimo_respaldo: null,
    recordatorio_respaldo: true,
    meta_cumplida_dia: "2027-01-03",
    sonidos: false, // Bolt 027
  };
}

function registros(id: string, apodo: string): RegistrosPerfil {
  return {
    perfil: perfil(id, apodo),
    progreso_leccion: [
      {
        perfil_id: id,
        leccion_id: "u1-l2",
        estado: "completada",
        mejor_comprension: null,
        intentos: 1,
        completada_en: "2027-01-03T10:00:00.000Z",
      },
    ],
    sesiones: [
      {
        id: `${id}-s1`,
        perfil_id: id,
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
        creado_en: "2027-01-03T09:00:00.000Z",
      },
    ],
    respuestas: [
      {
        id: `${id}-r1`,
        sesion_id: `${id}-s1`,
        pregunta_id: "q1",
        opcion_elegida: 1,
        correcta: true,
      },
    ],
    medallas_perfil: [],
    resultados_juego: [
      {
        id: `${id}-j1`,
        perfil_id: id,
        leccion_id: "u1-l2",
        juego: "dedo_y_lapiz",
        puntaje: 12,
        total: null,
        duracion_ms: 120_000,
        creado_en: "2027-01-03T10:00:00.000Z",
      },
      {
        id: `${id}-j2`,
        perfil_id: id,
        leccion_id: "u1-l3",
        juego: "encuentra_renglon",
        puntaje: 7,
        total: 8,
        duracion_ms: 95_000,
        creado_en: "2027-01-03T10:10:00.000Z",
      },
    ],
  };
}

const clon = (x: unknown): Crudo => JSON.parse(JSON.stringify(x));
async function archivo(lista: RegistrosPerfil[] = [registros("p1", "Ana")]): Promise<Crudo> {
  return clon(await armarRespaldo(lista, EXPORTADO, "0.1.0"));
}
async function rehuella(obj: Crudo): Promise<Crudo> {
  const { integridad: _fuera, ...contenido } = obj;
  return { ...obj, integridad: { algoritmo: "SHA-256", huella: await calcularHuella(contenido) } };
}
async function analizar(obj: Crudo) {
  return analizarRespaldo(JSON.stringify(obj), SIN_LOCAL);
}
async function errorDe(obj: Crudo) {
  const r = await analizar(obj);
  return r.ok ? "ok" : r.error;
}

/** Un archivo tal como lo exportaba la versión publicada (formato 1, esquema 1). */
async function archivoV1(): Promise<Crudo> {
  const r = registros("p1", "Ana");
  // Los archivos v1 tampoco traían `sonidos` (Bolt 027).
  const { meta_cumplida_dia: _m, sonidos: _s, ...perfilViejo } = r.perfil;
  const contenido = {
    formato: "lectura-respaldo",
    version_formato: 1,
    version_esquema: 1,
    exportado_en: "2027-01-02T15:30:00.000Z",
    app: "0.1.0",
    perfiles: [
      {
        perfil: perfilViejo,
        progreso_leccion: r.progreso_leccion,
        sesiones: r.sesiones,
        respuestas: r.respuestas,
        medallas_perfil: [{ perfil_id: "p1", medalla_id: "m1", obtenida_en: "2027-01-01" }],
      },
    ],
  };
  return {
    ...contenido,
    integridad: { algoritmo: "SHA-256", huella: await calcularHuella(contenido) },
  };
}

describe("exportar: formato 2", () => {
  it("version_formato 2, version_esquema 2 y resultados_juego en cada perfil", async () => {
    const a = await archivo([registros("p1", "Ana"), registros("p2", "Beto")]);
    expect(a.version_formato).toBe(2);
    expect(a.version_esquema).toBe(2);
    for (const p of a.perfiles) {
      expect(p.resultados_juego).toHaveLength(2);
      expect(
        p.resultados_juego.every((j: { perfil_id: string }) => j.perfil_id === p.perfil.id),
      ).toBe(true);
    }
    expect(a.perfiles[0].perfil.meta_cumplida_dia).toBe("2027-01-03");
  });

  it("la huella cubre los resultados de juego: cambiar un puntaje la rompe", async () => {
    const a = await archivo();
    expect(await verificarHuella(a)).toBe(true);
    a.perfiles[0].resultados_juego[0].puntaje = 99;
    expect(await verificarHuella(a)).toBe(false);
    expect(await errorDe(a)).toBe("danado");
  });

  it("quitar un resultado de juego sin recalcular la huella: danado", async () => {
    const a = await archivo();
    a.perfiles[0].resultados_juego.pop();
    expect(await errorDe(a)).toBe("danado");
  });
});

describe("importar: versiones 1 y 2", () => {
  it("un archivo v2 se acepta con sus resultados de juego tal cual", async () => {
    const original = registros("p1", "Ana");
    const r = await analizar(await archivo([original]));
    if (!r.ok) throw new Error(`se esperaba válido y dio ${r.error}`);
    expect(r.informe.perfiles[0]?.registros).toEqual(original);
  });

  it("un archivo v1 (sin resultados de juego) se acepta: el perfil queda igual, con lista vacía y meta_cumplida_dia null", async () => {
    const v1 = await archivoV1();
    const r = await analizar(v1);
    if (!r.ok) throw new Error(`el archivo v1 debía aceptarse y dio ${r.error}`);
    const reg = r.informe.perfiles[0]?.registros;
    expect(reg?.resultados_juego).toEqual([]);
    expect(reg?.perfil).toEqual({
      ...v1.perfiles[0].perfil,
      meta_cumplida_dia: null,
      sonidos: false, // Bolt 027: sin el campo, apagados
    });
    expect(reg?.progreso_leccion).toEqual(v1.perfiles[0].progreso_leccion);
    expect(reg?.sesiones).toEqual(v1.perfiles[0].sesiones);
    expect(reg?.respuestas).toEqual(v1.perfiles[0].respuestas);
    expect(reg?.medallas_perfil).toEqual(v1.perfiles[0].medallas_perfil);
    expect(r.informe.perfiles[0]?.resumen).toEqual({ sesiones: 1, xp: 60, medallas: 1 });
  });

  it("un archivo v1 con la huella rota sigue siendo danado", async () => {
    const v1 = await archivoV1();
    v1.perfiles[0].perfil.xp_total = 999;
    expect(await errorDe(v1)).toBe("danado");
  });

  it("un archivo v1 que ya trae resultados_juego (editado a mano) no escribe filas raras: o se acepta validado o datos_invalidos", async () => {
    const v1 = await archivoV1();
    v1.perfiles[0].resultados_juego = [
      { id: "x", perfil_id: "otro", juego: "ajedrez", puntaje: -3 },
    ];
    const r = await analizar(await rehuella(v1));
    if (r.ok) expect(r.informe.perfiles[0]?.registros.resultados_juego).toEqual([]);
    else expect(r.error).toBe("datos_invalidos");
  });

  it("version_formato desconocida (3): version_nueva, con el mensaje claro de hoy", async () => {
    const a = await archivo();
    a.version_formato = 3;
    expect(await errorDe(await rehuella(a))).toBe("version_nueva");
  });

  it("version_esquema desconocida (3): version_nueva", async () => {
    const a = await archivo();
    a.version_esquema = 3;
    expect(await errorDe(await rehuella(a))).toBe("version_nueva");
  });

  it("version_formato 0 o no numérica: no se acepta", async () => {
    for (const v of [0, "2", null]) {
      const a = await archivo();
      a.version_formato = v;
      expect(await errorDe(await rehuella(a)), `versión ${String(v)}`).not.toBe("ok");
    }
  });
});

describe("resultados_juego mal formados: datos_invalidos (huella correcta)", () => {
  const casos: [string, (a: Crudo) => void][] = [
    ["puntaje negativo", (a) => (a.perfiles[0].resultados_juego[0].puntaje = -1)],
    ["puntaje con decimales", (a) => (a.perfiles[0].resultados_juego[0].puntaje = 1.5)],
    ["puntaje como texto", (a) => (a.perfiles[0].resultados_juego[0].puntaje = "12")],
    ["juego desconocido", (a) => (a.perfiles[0].resultados_juego[0].juego = "ajedrez")],
    ["duración negativa", (a) => (a.perfiles[0].resultados_juego[0].duracion_ms = -1)],
    // Arreglo del revisor del Bolt 024: una partida no dura más de un día.
    [
      "duración mayor que un día (86 400 001 ms)",
      (a) => (a.perfiles[0].resultados_juego[0].duracion_ms = 86_400_001),
    ],
    [
      "duración enorme (una semana)",
      (a) => (a.perfiles[0].resultados_juego[0].duracion_ms = 7 * 86_400_000),
    ],
    [
      "perfil ajeno (otro perfil del archivo)",
      (a) => (a.perfiles[0].resultados_juego[0].perfil_id = "p2"),
    ],
    ["perfil inexistente", (a) => (a.perfiles[0].resultados_juego[0].perfil_id = "nadie")],
    [
      "id repetido en el mismo perfil",
      (a) => (a.perfiles[0].resultados_juego[1].id = a.perfiles[0].resultados_juego[0].id),
    ],
    ["id repetido entre perfiles", (a) => (a.perfiles[1].resultados_juego[0].id = "p1-j1")],
    ["no es una lista", (a) => (a.perfiles[0].resultados_juego = { id: "j" })],
    ["falta la tabla en un archivo v2", (a) => delete a.perfiles[0].resultados_juego],
  ];
  for (const [caso, alterar] of casos)
    it(caso, async () => {
      const a = await archivo([registros("p1", "Ana"), registros("p2", "Beto")]);
      alterar(a);
      expect(await errorDe(await rehuella(a))).toBe("datos_invalidos");
    });

  it("arreglo del revisor del Bolt 024: una duración de justo un día (86 400 000 ms) sí se acepta", async () => {
    const a = await archivo();
    a.perfiles[0].resultados_juego[0].duracion_ms = 86_400_000;
    const r = await analizar(await rehuella(a));
    if (!r.ok) throw new Error(r.error);
    expect(r.informe.perfiles[0]?.registros.resultados_juego[0]?.duracion_ms).toBe(86_400_000);
  });

  it("las claves desconocidas de un resultado no pasan (es la salida de zod)", async () => {
    const a = await archivo();
    a.perfiles[0].resultados_juego[0].clave_rara = "x";
    const r = await analizar(await rehuella(a));
    if (!r.ok) throw new Error(r.error);
    expect("clave_rara" in (r.informe.perfiles[0]?.registros.resultados_juego[0] ?? {})).toBe(
      false,
    );
  });
});

describe("el archivo no confiable no escribe nada", () => {
  it("analizar un archivo con resultados mal formados no toca la base", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const creado = await r.crearPerfil({ apodo: "Local", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    const db = base(nombre);
    const antes = {
      perfiles: await db.table("perfiles").toArray(),
      resultados: await db.table("resultados_juego").toArray(),
    };
    const a = await archivo();
    a.perfiles[0].resultados_juego[0].puntaje = -5;
    const res = await analizarRespaldo(JSON.stringify(await rehuella(a)), {
      perfiles: [creado.valor],
      ultimaSesionPorPerfil: {},
    });
    expect(res).toEqual({ ok: false, error: "datos_invalidos" });
    expect({
      perfiles: await db.table("perfiles").toArray(),
      resultados: await db.table("resultados_juego").toArray(),
    }).toEqual(antes);
  });
});

describe("ida y vuelta por el repositorio", () => {
  it("exportar → analizar → importar en otra base: los resultados de juego llegan idénticos", async () => {
    const origen = nombreUnico();
    const ro = repo(origen);
    const creado = await ro.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    const id = creado.valor.id;
    expect(
      (
        await ro.guardarJuego(id, {
          leccion_id: "u1-l2",
          juego: "dedo_y_lapiz",
          puntaje: 10,
          total: null,
          duracion_ms: 120_000,
          creado_en: "2027-01-04T12:00:00.000Z",
        })
      ).ok,
    ).toBe(true);
    const leidos = await ro.leerParaRespaldo([id]);
    if (!leidos.ok) throw new Error(leidos.error);
    expect(leidos.valor[0]?.resultados_juego).toHaveLength(1);
    const texto = JSON.stringify(await armarRespaldo(leidos.valor, EXPORTADO, "0.1.0"));

    const analisis = await analizarRespaldo(texto, SIN_LOCAL);
    if (!analisis.ok) throw new Error(analisis.error);
    const destino = nombreUnico();
    const rd = repo(destino);
    const res = await rd.importarRespaldo(analisis.informe, { [id]: "importar" });
    expect(res.ok).toBe(true);
    const a = await base(origen).table("resultados_juego").toArray();
    const b = await base(destino).table("resultados_juego").toArray();
    expect(b).toEqual(a);
  });

  it("un respaldo v1 importado como copia entra sin resultados de juego y con meta_cumplida_dia null", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const local = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!local.ok) throw new Error(local.error);
    const analisis = await analizarRespaldo(JSON.stringify(await archivoV1()), {
      perfiles: [local.valor],
      ultimaSesionPorPerfil: {},
    });
    if (!analisis.ok) throw new Error(analisis.error);
    const res = await r.importarRespaldo(analisis.informe, { p1: "copia" });
    expect(res).toEqual({ ok: true, valor: [{ apodo: "Ana (copia)", como: "copia" }] });
    const lista = await r.listarPerfiles();
    if (!lista.ok) throw new Error(lista.error);
    const copia = lista.valor.find((p) => p.apodo === "Ana (copia)");
    expect(copia?.meta_cumplida_dia).toBeNull();
    expect(copia?.xp_total).toBe(60);
    expect(await base(nombre).table("resultados_juego").count()).toBe(0);
  });

  it("borrar el perfil borra sus resultados de juego (y no los de otros)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    const beto = await r.crearPerfil({ apodo: "Beto", avatar: "gato" });
    if (!ana.ok || !beto.ok) throw new Error("no se pudieron crear");
    const juego = {
      leccion_id: "u1-l2",
      juego: "dedo_y_lapiz" as const,
      puntaje: 10,
      total: null,
      duracion_ms: 120_000,
      creado_en: "2027-01-04T12:00:00.000Z",
    };
    await r.guardarJuego(ana.valor.id, juego);
    await r.guardarJuego(ana.valor.id, juego);
    await r.guardarJuego(beto.valor.id, juego);
    expect(await r.borrarPerfil(ana.valor.id)).toEqual({ ok: true, valor: undefined });
    const quedan = await base(nombre).table("resultados_juego").toArray();
    expect(quedan.map((f) => f.perfil_id)).toEqual([beto.valor.id]);
  });
});
