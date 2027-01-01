// @QA Bolt 011, historia 2: importarRespaldo (una sola transacción) sobre IndexedDB simulada,
// y la ida y vuelta exportar -> importar en una base limpia.
// Firma supuesta: repositorio.importarRespaldo(informe, decisiones) -> Promise<Resultado<ResultadoImportacion>>
// (decisiones: clave = id del perfil EN EL ARCHIVO; "importar" para los que no chocan).
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  DecisionImportar,
  InformeRespaldo,
  Perfil,
  RegistrosPerfil,
  RepositorioProgreso,
  ResultadoImportacion,
} from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { normalizarApodo } from "../datos/normalizar";
import { crearRepositorio } from "../datos/repositorio";
import { analizarRespaldo } from "../respaldo/analizar";
import { armarRespaldo } from "../respaldo/armar";

type Repo = RepositorioProgreso & { cerrar(): void };
type Fila = Record<string, unknown>;

const EXPORTADO = "2026-12-07T15:30:00.000Z";
const TABLAS = [
  "perfiles",
  "progreso_leccion",
  "sesiones",
  "respuestas",
  "medallas_perfil",
  "resultados_juego", // Bolt 024 (D-44)
] as const;

let n = 0;
const nombreUnico = () => `imp-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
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
  const res = await r.crearPerfil({ apodo, avatar: "panda" });
  if (!res.ok) throw new Error(`no se pudo crear ${apodo}: ${res.error}`);
  return res.valor;
}

/** Filas completas (todas las columnas de plan-tecnico 5.1) para un perfil, con un prefijo de ids. */
function filas(perfilId: string, prefijo = perfilId) {
  return {
    progreso_leccion: ["u1-l1", "u1-l2"].map((leccion, i) => ({
      perfil_id: perfilId,
      leccion_id: leccion,
      estado: i === 0 ? "completada" : "en_curso",
      mejor_comprension: 80,
      intentos: i + 1,
      completada_en: i === 0 ? "2026-12-02T10:00:00.000Z" : null,
    })),
    sesiones: [1, 2].map((i) => ({
      id: `${prefijo}-s${i}`,
      perfil_id: perfilId,
      texto_id: "texto-1",
      leccion_id: "u1-l1",
      palabras: 200,
      tiempo_ms: 60000,
      ppm: 200 + i,
      comprension_pct: 80,
      ppm_efectiva: 160,
      modo: "manual",
      tamano_salto: 3,
      palabras_por_grupo_media: 2.8,
      con_guia: false,
      ppm_configurada: null,
      es_test: false,
      fiable: true,
      creado_en: `2026-12-0${i + 1}T10:00:00.000Z`,
    })),
    respuestas: [1, 1, 2].map((s, i) => ({
      id: `${prefijo}-r${i + 1}`,
      sesion_id: `${prefijo}-s${s}`,
      pregunta_id: `q${i + 1}`,
      opcion_elegida: 1,
      correcta: i % 2 === 0,
    })),
    medallas_perfil: ["m1", "m2"].map((m) => ({
      perfil_id: perfilId,
      medalla_id: m,
      obtenida_en: "2026-12-02T10:00:00.000Z",
    })),
    // Bolt 024 (D-44): un resultado de cada juego.
    resultados_juego: [
      {
        id: `${prefijo}-j1`,
        perfil_id: perfilId,
        leccion_id: "u1-l2",
        juego: "dedo_y_lapiz" as const,
        puntaje: 12,
        total: null,
        duracion_ms: 120_000,
        creado_en: "2026-12-02T10:05:00.000Z",
      },
      {
        id: `${prefijo}-j2`,
        perfil_id: perfilId,
        leccion_id: "u1-l3",
        juego: "encuentra_renglon" as const,
        puntaje: 7,
        total: 8,
        duracion_ms: 95_000,
        creado_en: "2026-12-02T10:10:00.000Z",
      },
    ],
  };
}

function perfilDelArchivo(id: string, apodo: string, extra: Partial<Perfil> = {}): Perfil {
  return {
    id,
    apodo,
    avatar: "gato",
    genero_preferido: "aventura",
    xp_total: 120,
    racha_actual: 3,
    racha_maxima: 6,
    ultima_actividad: "2026-12-06",
    gracia_usada_semana: "2026-W49",
    meta_diaria_min: 10,
    tamano_letra: "grande",
    tema: "oscuro",
    creado_en: "2026-11-01T10:00:00.000Z",
    ultimo_respaldo: null,
    meta_cumplida_dia: null,
    recordatorio_respaldo: false,
    sonidos: false, // Bolt 027
    ...extra,
  };
}

function registros(id: string, apodo: string, extra: Partial<Perfil> = {}): RegistrosPerfil {
  return { perfil: perfilDelArchivo(id, apodo, extra), ...filas(id) } as RegistrosPerfil;
}

/** Informe como lo daría analizarRespaldo: choca por id y, si no, por apodo normalizado. */
function informe(lista: RegistrosPerfil[], locales: Perfil[] = []): InformeRespaldo {
  return {
    exportado_en: EXPORTADO,
    perfiles: lista.map((registros) => {
      const porId = locales.find((l) => l.id === registros.perfil.id);
      const porApodo = locales.find(
        (l) => normalizarApodo(l.apodo) === normalizarApodo(registros.perfil.apodo),
      );
      const local = porId ?? porApodo;
      return {
        registros,
        resumen: {
          sesiones: registros.sesiones.length,
          xp: registros.perfil.xp_total,
          medallas: registros.medallas_perfil.length,
        },
        choca: local
          ? {
              perfil: local,
              por: porId ? ("id" as const) : ("apodo" as const),
              localMasReciente: false,
            }
          : null,
      };
    }),
  };
}

async function sembrar(nombre: string, perfilId: string, prefijo = perfilId) {
  const db = base(nombre);
  const f = filas(perfilId, prefijo);
  await db.table("progreso_leccion").bulkAdd(f.progreso_leccion);
  await db.table("sesiones").bulkAdd(f.sesiones);
  await db.table("respuestas").bulkAdd(f.respuestas);
  await db.table("medallas_perfil").bulkAdd(f.medallas_perfil);
  await db.table("resultados_juego").bulkAdd(f.resultados_juego);
}

const clave = (f: Fila) =>
  String(f.id ?? `${f.perfil_id}|${f.leccion_id ?? ""}|${f.medalla_id ?? ""}`);
/** Todas las filas de todas las tablas, en orden estable. */
async function volcar(nombre: string): Promise<Record<string, Fila[]>> {
  const db = base(nombre);
  const salida: Record<string, Fila[]> = {};
  for (const t of TABLAS) {
    salida[t] = ((await db.table(t).toArray()) as Fila[]).sort((a, b) =>
      clave(a).localeCompare(clave(b)),
    );
  }
  return salida;
}

const ordenar = (r: ResultadoImportacion) => [...r].sort((a, b) => a.apodo.localeCompare(b.apodo));

async function importar(
  r: Repo,
  inf: InformeRespaldo,
  decisiones: Record<string, DecisionImportar>,
): Promise<ResultadoImportacion> {
  const res = await r.importarRespaldo(inf, decisiones);
  if (!res.ok) throw new Error(`la importación falló: ${res.error}`);
  return res.valor;
}

describe("equipo vacío", () => {
  it("todos los perfiles entran con sus cinco tablas tal cual (mismos ids y datos)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const lista = [registros("f1", "Ana"), registros("f2", "Beto")];
    const res = await importar(r, informe(lista), { f1: "importar", f2: "importar" });
    expect(ordenar(res)).toEqual([
      { apodo: "Ana", como: "nuevo" },
      { apodo: "Beto", como: "nuevo" },
    ]);

    const leidos = await r.leerParaRespaldo(["f1", "f2"]);
    expect(leidos.ok).toBe(true);
    if (!leidos.ok) return;
    const esperado = lista.map((x) => ({
      ...x,
      perfil: { ...x.perfil, ultimo_respaldo: EXPORTADO },
    }));
    expect(leidos.valor).toEqual(esperado);
  });

  it("recalcula apodo_normalizado (y así un apodo importado no se puede repetir)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await importar(r, informe([registros("f1", "Ñandú")]), { f1: "importar" });
    const fila = (await volcar(nombre)).perfiles?.[0];
    expect(fila?.apodo_normalizado).toBe(normalizarApodo("Ñandú"));
    expect(await r.crearPerfil({ apodo: "NANDU", avatar: "zorro" })).toEqual({
      ok: false,
      error: "apodo_repetido",
    });
  });

  it("«Último respaldo» de un perfil importado es la fecha del archivo", async () => {
    const r = repo(nombreUnico());
    await importar(r, informe([registros("f1", "Ana", { ultimo_respaldo: null })]), {
      f1: "importar",
    });
    const p = await r.obtenerPerfil("f1");
    expect(p.ok && p.valor?.ultimo_respaldo).toBe(EXPORTADO);
  });

  it("ocho perfiles de una vez", async () => {
    const r = repo(nombreUnico());
    const ocho = Array.from({ length: 8 }, (_, i) => registros(`f${i}`, `Perfil${i}`));
    const decisiones = Object.fromEntries(ocho.map((x) => [x.perfil.id, "importar" as const]));
    expect(await importar(r, informe(ocho), decisiones)).toHaveLength(8);
    const lista = await r.listarPerfiles();
    expect(lista.ok && lista.valor.length).toBe(8);
  });
});

describe("Reemplazar", () => {
  it("por id: el perfil y TODAS sus filas se sustituyen; no queda ninguna fila vieja suelta", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await sembrar(nombre, ana.id, `${ana.id}-viejo`);
    await sembrar(nombre, beto.id);
    const antesBeto = (await r.leerParaRespaldo([beto.id])) as { ok: true; valor: unknown };

    const delArchivo = registros(ana.id, "Ana", { xp_total: 999 });
    const res = await importar(r, informe([delArchivo], [ana, beto]), { [ana.id]: "reemplazar" });
    expect(res).toEqual([{ apodo: "Ana", como: "reemplazado" }]);

    const t = await volcar(nombre);
    const deAna = (f: Fila) => f.perfil_id === ana.id;
    expect(t.sesiones?.filter(deAna).map((s) => s.id)).toEqual([`${ana.id}-s1`, `${ana.id}-s2`]);
    expect(t.respuestas?.filter((x) => String(x.id).includes("viejo"))).toEqual([]);
    expect(t.sesiones?.filter((x) => String(x.id).includes("viejo"))).toEqual([]);
    // Bolt 024: tampoco quedan resultados de juego viejos; entran los del archivo.
    expect(t.resultados_juego?.filter((x) => String(x.id).includes("viejo"))).toEqual([]);
    expect(t.resultados_juego?.filter(deAna).map((x) => x.id)).toEqual([
      `${ana.id}-j1`,
      `${ana.id}-j2`,
    ]);
    // Ninguna respuesta queda colgando de una sesión que ya no existe.
    const sesiones = new Set(t.sesiones?.map((s) => s.id));
    expect(t.respuestas?.every((x) => sesiones.has(x.sesion_id))).toBe(true);

    const leido = await r.leerParaRespaldo([ana.id]);
    expect(leido.ok && leido.valor[0]).toEqual({
      ...delArchivo,
      perfil: { ...delArchivo.perfil, ultimo_respaldo: EXPORTADO },
    });
    // Beto no se toca.
    expect(await r.leerParaRespaldo([beto.id])).toEqual(antesBeto);
  });

  it("por apodo (otro id): el perfil local y sus filas desaparecen y entra el del archivo", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const local = await crear(r, "mateo");
    await sembrar(nombre, local.id);
    const res = await importar(r, informe([registros("f1", "Mateo")], [local]), {
      f1: "reemplazar",
    });
    expect(res).toEqual([{ apodo: "Mateo", como: "reemplazado" }]);

    const t = await volcar(nombre);
    expect(t.perfiles?.map((p) => [p.id, p.apodo])).toEqual([["f1", "Mateo"]]);
    for (const tabla of [
      "progreso_leccion",
      "sesiones",
      "medallas_perfil",
      "resultados_juego",
    ] as const) {
      expect(
        t[tabla]?.some((f) => f.perfil_id === local.id),
        tabla,
      ).toBe(false);
    }
    expect(t.respuestas?.some((x) => String(x.sesion_id).startsWith(local.id))).toBe(false);
    expect(t.sesiones).toHaveLength(2);
    expect(t.respuestas).toHaveLength(3);
  });

  it("reimportar el mismo archivo con Reemplazar no choca consigo mismo (mismos ids de filas)", async () => {
    const r = repo(nombreUnico());
    const inf = informe([registros("f1", "Ana")]);
    await importar(r, inf, { f1: "importar" });
    const lista = await r.listarPerfiles();
    if (!lista.ok) throw new Error("no se pudo listar");
    const otra = await importar(r, informe([registros("f1", "Ana")], lista.valor), {
      f1: "reemplazar",
    });
    expect(otra).toEqual([{ apodo: "Ana", como: "reemplazado" }]);
  });
});

describe("Guardar como copia", () => {
  it("crea un perfil nuevo con ids nuevos y « (copia)»; el local no cambia", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrar(nombre, ana.id);
    const antes = await volcar(nombre);

    const delArchivo = registros("f1", "Ana");
    // Los ids nuevos son al azar y a veces empiezan con «f1»: se comparan con los del archivo.
    const sesionesArchivo = new Set(delArchivo.sesiones.map((s) => String(s.id)));
    const respuestasArchivo = new Set(delArchivo.respuestas.map((x) => String(x.id)));
    const res = await importar(r, informe([delArchivo], [ana]), { f1: "copia" });
    expect(res).toEqual([{ apodo: "Ana (copia)", como: "copia" }]);

    const t = await volcar(nombre);
    // Lo local sigue idéntico.
    for (const tabla of TABLAS) {
      for (const fila of antes[tabla] ?? []) expect(t[tabla]).toContainEqual(fila);
    }
    const copia = t.perfiles?.find((p) => p.apodo === "Ana (copia)");
    expect(copia).toBeDefined();
    expect(copia?.id).not.toBe("f1");
    expect(copia?.id).not.toBe(ana.id);
    expect(copia?.apodo_normalizado).toBe(normalizarApodo("Ana (copia)"));
    expect(copia?.xp_total).toBe(120);

    const sesionesCopia = t.sesiones?.filter((s) => s.perfil_id === copia?.id) ?? [];
    expect(sesionesCopia).toHaveLength(2);
    expect(sesionesCopia.some((s) => sesionesArchivo.has(String(s.id)))).toBe(false);
    const idsSesion = new Set(sesionesCopia.map((s) => s.id));
    const respuestasCopia = t.respuestas?.filter((x) => idsSesion.has(x.sesion_id)) ?? [];
    expect(respuestasCopia).toHaveLength(3);
    expect(respuestasCopia.some((x) => respuestasArchivo.has(String(x.id)))).toBe(false);
    expect(t.progreso_leccion?.filter((f) => f.perfil_id === copia?.id)).toHaveLength(2);
    expect(t.medallas_perfil?.filter((f) => f.perfil_id === copia?.id)).toHaveLength(2);
    // Bolt 024: los resultados de juego de la copia tienen ids nuevos y apuntan a la copia.
    const resultadosArchivo = new Set(delArchivo.resultados_juego.map((x) => String(x.id)));
    const juegosCopia = t.resultados_juego?.filter((f) => f.perfil_id === copia?.id) ?? [];
    expect(juegosCopia).toHaveLength(2);
    expect(juegosCopia.some((x) => resultadosArchivo.has(String(x.id)))).toBe(false);
    expect(juegosCopia.map((x) => [x.juego, x.puntaje]).sort()).toEqual([
      ["dedo_y_lapiz", 12],
      ["encuentra_renglon", 7],
    ]);
  });

  it("choque por id: la copia recibe otro id (no pisa al local)", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrar(nombre, ana.id);
    await importar(r, informe([registros(ana.id, "Ana")], [ana]), { [ana.id]: "copia" });
    const t = await volcar(nombre);
    expect(t.perfiles).toHaveLength(2);
    expect(t.perfiles?.find((p) => p.id === ana.id)?.apodo).toBe("Ana");
    expect(t.sesiones).toHaveLength(4);
    expect(t.respuestas).toHaveLength(6);
    expect(t.resultados_juego).toHaveLength(4);
  });

  it("si « (copia)» ya existe en el equipo, usa « (copia 2)»", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const copia = await crear(r, "Ana (copia)");
    const res = await importar(r, informe([registros("f1", "Ana")], [ana, copia]), {
      f1: "copia",
    });
    expect(res).toEqual([{ apodo: "Ana (copia 2)", como: "copia" }]);
  });

  it("recorta el apodo para no pasar de 16 letras", async () => {
    const r = repo(nombreUnico());
    const local = await crear(r, "Valentina Sofia");
    const res = await importar(r, informe([registros("f1", "Valentina Sofia")], [local]), {
      f1: "copia",
    });
    expect(res).toEqual([{ apodo: "Valentin (copia)", como: "copia" }]);
  });
});

describe("Omitir y mezcla", () => {
  it("Omitir: no entra nada y el local no cambia", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrar(nombre, ana.id);
    const antes = await volcar(nombre);
    const res = await importar(r, informe([registros("f1", "Ana")], [ana]), { f1: "omitir" });
    expect(res).toEqual([]);
    expect(await volcar(nombre)).toEqual(antes);
  });

  it("un perfil nuevo también se puede omitir", async () => {
    const r = repo(nombreUnico());
    const res = await importar(r, informe([registros("f1", "Ana"), registros("f2", "Beto")]), {
      f1: "omitir",
      f2: "importar",
    });
    expect(res).toEqual([{ apodo: "Beto", como: "nuevo" }]);
    const lista = await r.listarPerfiles();
    expect(lista.ok && lista.valor.map((p) => p.apodo)).toEqual(["Beto"]);
  });

  it("mezcla de nuevo, reemplazar, copia y omitir en una sola importación", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const beto = await crear(r, "Beto");
    const carla = await crear(r, "Carla");
    const dani = await crear(r, "Dani");
    const archivo = [
      registros("f1", "Ana"),
      registros("f2", "Beto"),
      registros("f3", "Carla"),
      registros("f4", "Dani"),
    ];
    const res = await importar(r, informe(archivo, [beto, carla, dani]), {
      f1: "importar",
      f2: "reemplazar",
      f3: "copia",
      f4: "omitir",
    });
    expect(ordenar(res)).toEqual([
      { apodo: "Ana", como: "nuevo" },
      { apodo: "Beto", como: "reemplazado" },
      { apodo: "Carla (copia)", como: "copia" },
    ]);
    const lista = await r.listarPerfiles();
    if (!lista.ok) throw new Error("no se pudo listar");
    expect(lista.valor.map((p) => p.apodo).sort()).toEqual(
      ["Ana", "Beto", "Carla", "Carla (copia)", "Dani"].sort(),
    );
    expect(lista.valor.find((p) => p.apodo === "Beto")?.id).toBe("f2");
    expect(lista.valor.find((p) => p.apodo === "Dani")).toEqual(dani);
    expect(lista.valor.find((p) => p.apodo === "Carla")).toEqual(carla);
  });
});

describe("límite de 8 perfiles (se comprueba dentro de la transacción)", () => {
  it("6 en el equipo + 3 nuevos: limite_perfiles y no cambia nada", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    for (let i = 0; i < 6; i++) await crear(r, `Local${i}`);
    const antes = await volcar(nombre);
    const lista = [registros("f1", "Ana"), registros("f2", "Beto"), registros("f3", "Carla")];
    const res = await r.importarRespaldo(informe(lista), {
      f1: "importar",
      f2: "importar",
      f3: "importar",
    });
    expect(res).toEqual({ ok: false, error: "limite_perfiles" });
    expect(await volcar(nombre)).toEqual(antes);
  });

  it("7 en el equipo + reemplazar uno + un nuevo = 8: entra", async () => {
    const r = repo(nombreUnico());
    const locales: Perfil[] = [];
    for (let i = 0; i < 7; i++) locales.push(await crear(r, `Local${i}`));
    const lista = [registros("f1", "Local0"), registros("f2", "Nuevo")];
    const res = await importar(r, informe(lista, locales), { f1: "reemplazar", f2: "importar" });
    expect(res).toHaveLength(2);
    const l = await r.listarPerfiles();
    expect(l.ok && l.valor.length).toBe(8);
  });

  it("8 en el equipo + una copia: limite_perfiles", async () => {
    const r = repo(nombreUnico());
    const locales: Perfil[] = [];
    for (let i = 0; i < 8; i++) locales.push(await crear(r, `Local${i}`));
    const res = await r.importarRespaldo(informe([registros("f1", "Local0")], locales), {
      f1: "copia",
    });
    expect(res).toEqual({ ok: false, error: "limite_perfiles" });
  });
});

describe("otra pestaña y conflictos de ids", () => {
  it("otra pestaña creó un perfil con ese apodo entre el resumen e Importar: apodo_repetido, sin cambios", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await crear(r, "Ana");
    const inf = informe([registros("f1", "Mateo"), registros("f2", "Beto")]);
    // La otra pestaña es otra conexión a la misma base.
    await crear(repo(nombre), "MATEO");
    const antes = await volcar(nombre);
    const res = await r.importarRespaldo(inf, { f1: "importar", f2: "importar" });
    expect(res).toEqual({ ok: false, error: "apodo_repetido" });
    expect(await volcar(nombre)).toEqual(antes);
  });

  it("una sesión del archivo con el id de una sesión de OTRO perfil del equipo: conflicto_ids, sin cambios", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrar(nombre, ana.id, "comun");
    const antes = await volcar(nombre);
    const beto = { perfil: perfilDelArchivo("f2", "Beto"), ...filas("f2", "comun") };
    const res = await r.importarRespaldo(informe([beto as RegistrosPerfil], [ana]), {
      f2: "importar",
    });
    expect(res).toEqual({ ok: false, error: "conflicto_ids" });
    expect(await volcar(nombre)).toEqual(antes);
  });

  it("una respuesta del archivo con el id de una respuesta de otro perfil: conflicto_ids", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrar(nombre, ana.id);
    const beto = registros("f2", "Beto");
    beto.respuestas = beto.respuestas.map((x, i) => (i === 0 ? { ...x, id: `${ana.id}-r1` } : x));
    const antes = await volcar(nombre);
    const res = await r.importarRespaldo(informe([beto], [ana]), { f2: "importar" });
    expect(res).toEqual({ ok: false, error: "conflicto_ids" });
    expect(await volcar(nombre)).toEqual(antes);
  });

  it("Bolt 024: un resultado de juego del archivo con el id de uno de otro perfil: conflicto_ids, sin cambios", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrar(nombre, ana.id);
    const beto = registros("f2", "Beto");
    beto.resultados_juego = beto.resultados_juego.map((x, i) =>
      i === 0 ? { ...x, id: `${ana.id}-j1` } : x,
    );
    const antes = await volcar(nombre);
    const res = await r.importarRespaldo(informe([beto], [ana]), { f2: "importar" });
    expect(res).toEqual({ ok: false, error: "conflicto_ids" });
    expect(await volcar(nombre)).toEqual(antes);
  });

  it("un perfil nuevo cuyo id ya existe en el equipo (otra pestaña lo importó antes): falla sin duplicar", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const inf = informe([registros("f1", "Ana")]);
    await importar(repo(nombre), inf, { f1: "importar" });
    const antes = await volcar(nombre);
    const res = await r.importarRespaldo(inf, { f1: "importar" });
    expect(res.ok).toBe(false);
    expect(await volcar(nombre)).toEqual(antes);
  });
});

describe("todo o nada", () => {
  /** Hace fallar cualquier escritura en `medallas_perfil` (la última tabla), como si se llenara el disco. */
  function fallarAlEscribirMedallas(nombre: string) {
    // Los métodos de las tablas de Dexie viven en un prototipo compartido por todas las bases.
    type Metodo = (this: { name: string }, ...a: unknown[]) => unknown;
    let proto = Object.getPrototypeOf(base(nombre).table("medallas_perfil"));
    while (proto && !Object.hasOwn(proto, "bulkAdd")) proto = Object.getPrototypeOf(proto);
    if (!proto) throw new Error("no se encontró el prototipo de las tablas de Dexie");
    const metodos = proto as Record<string, Metodo>;
    for (const metodo of ["add", "put", "bulkAdd", "bulkPut"]) {
      const original = metodos[metodo];
      if (typeof original !== "function") continue;
      vi.spyOn(metodos, metodo).mockImplementation(function (this: { name: string }, ...args) {
        if (this.name === "medallas_perfil")
          return Promise.reject(new DOMException("sin espacio", "QuotaExceededError"));
        return original.apply(this, args);
      });
    }
  }

  it("si falla a mitad (se llena el espacio) no queda nada escrito: ni perfiles ni filas", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    await crear(r, "Local");
    const antes = await volcar(nombre);
    fallarAlEscribirMedallas(nombre);
    const res = await r.importarRespaldo(
      informe([registros("f1", "Ana"), registros("f2", "Beto")]),
      {
        f1: "importar",
        f2: "importar",
      },
    );
    expect(res).toEqual({ ok: false, error: "cuota_llena" });
    vi.restoreAllMocks();
    expect(await volcar(nombre)).toEqual(antes);
  });

  it("si falla a mitad de un Reemplazar, el perfil local sigue completo con todas sus filas", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    await sembrar(nombre, ana.id, `${ana.id}-viejo`);
    const antes = await volcar(nombre);
    fallarAlEscribirMedallas(nombre);
    const res = await r.importarRespaldo(informe([registros(ana.id, "Ana")], [ana]), {
      [ana.id]: "reemplazar",
    });
    expect(res.ok).toBe(false);
    vi.restoreAllMocks();
    expect(await volcar(nombre)).toEqual(antes);
  });

  it("después de un fallo se puede reintentar y entra completo", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const inf = informe([registros("f1", "Ana")]);
    fallarAlEscribirMedallas(nombre);
    expect((await r.importarRespaldo(inf, { f1: "importar" })).ok).toBe(false);
    vi.restoreAllMocks();
    expect(await importar(r, inf, { f1: "importar" })).toEqual([{ apodo: "Ana", como: "nuevo" }]);
    const t = await volcar(nombre);
    expect(t.medallas_perfil).toHaveLength(2);
  });

  it("dos importaciones a la vez (doble toque) del mismo archivo: entra una sola vez", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const inf = informe([registros("f1", "Ana"), registros("f2", "Beto")]);
    const decisiones = { f1: "importar", f2: "importar" } as const;
    const [a, b] = await Promise.all([
      r.importarRespaldo(inf, decisiones),
      r.importarRespaldo(inf, decisiones),
    ]);
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1);
    const t = await volcar(nombre);
    expect(t.perfiles).toHaveLength(2);
    expect(t.sesiones).toHaveLength(4);
    expect(t.respuestas).toHaveLength(6);
  });

  it("sin IndexedDB: devuelve no_disponible y no lanza", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    const res = await repo(nombreUnico()).importarRespaldo(informe([registros("f1", "Ana")]), {
      f1: "importar",
    });
    expect(res).toEqual({ ok: false, error: "no_disponible" });
  });
});

describe("ida y vuelta: exportar todos -> importar en una base limpia", () => {
  it("los datos quedan idénticos, salvo ultimo_respaldo (que pasa a ser la fecha del archivo)", async () => {
    const origen = nombreUnico();
    const ro = repo(origen);
    const ana = await crear(ro, "Ána María");
    const beto = await crear(ro, "Beto 🦊");
    await crear(ro, "Sin datos");
    await sembrar(origen, ana.id);
    await sembrar(origen, beto.id);
    await base(origen).table("perfiles").update(ana.id, { xp_total: 75, racha_actual: 4 });

    const lista = await ro.listarPerfiles();
    if (!lista.ok) throw new Error("no se pudo listar");
    const leidos = await ro.leerParaRespaldo(lista.valor.map((p) => p.id));
    if (!leidos.ok) throw new Error("no se pudo leer");
    const ahora = new Date("2026-12-07T15:30:00.000Z");
    const texto = JSON.stringify(await armarRespaldo(leidos.valor, ahora, "0.1.0"));

    const analisis = await analizarRespaldo(texto, { perfiles: [], ultimaSesionPorPerfil: {} });
    if (!analisis.ok) throw new Error(`el archivo propio no pasó el análisis: ${analisis.error}`);
    const destino = nombreUnico();
    const rd = repo(destino);
    const decisiones = Object.fromEntries(
      analisis.informe.perfiles.map((p) => [p.registros.perfil.id, "importar" as const]),
    );
    const res = await importar(rd, analisis.informe, decisiones);
    expect(res).toHaveLength(3);

    const sinMarca = (t: Record<string, Fila[]>) => ({
      ...t,
      perfiles: t.perfiles?.map(({ ultimo_respaldo: _u, ...p }) => p),
    });
    const a = await volcar(origen);
    const b = await volcar(destino);
    expect(sinMarca(b)).toEqual(sinMarca(a));
    expect(b.perfiles?.every((p) => p.ultimo_respaldo === ahora.toISOString())).toBe(true);
  });
});
