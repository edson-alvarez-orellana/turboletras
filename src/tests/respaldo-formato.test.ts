// @QA Bolt 010: armarRespaldo y esquema zod del archivo (Historia 1: formato 5.4 y validacion).
import { describe, expect, it } from "vitest";
import { type Perfil, type RegistrosPerfil, VERSION_ESQUEMA } from "../datos/contratos";
import { armarRespaldo } from "../respaldo/armar";
import { esquemaRespaldo, VERSION_FORMATO } from "../respaldo/formato";
import { calcularHuella, verificarHuella } from "../respaldo/huella";

const AHORA = new Date("2026-12-07T15:30:00.000Z");

function perfil(id: string, apodo: string, extra: Record<string, unknown> = {}): Perfil {
  return {
    id,
    apodo,
    avatar: "zorro",
    genero_preferido: "mezclar",
    xp_total: 0,
    racha_actual: 0,
    racha_maxima: 0,
    ultima_actividad: null,
    gracia_usada_semana: null,
    meta_diaria_min: 5,
    tamano_letra: "normal",
    tema: "auto",
    creado_en: "2026-12-01T10:00:00.000Z",
    ultimo_respaldo: null,
    meta_cumplida_dia: null,
    recordatorio_respaldo: true,
    ...extra,
  } as Perfil;
}

function registros(id: string, apodo: string, conDatos = false): RegistrosPerfil {
  return {
    perfil: perfil(id, apodo, conDatos ? { xp_total: 40 } : {}),
    progreso_leccion: conDatos
      ? [
          {
            perfil_id: id,
            leccion_id: "u1l1",
            estado: "completada",
            mejor_comprension: 80,
            intentos: 1,
            completada_en: "2026-12-02T10:00:00.000Z",
          },
        ]
      : [],
    sesiones: conDatos
      ? [
          {
            id: `${id}-s1`,
            perfil_id: id,
            texto_id: "t1",
            palabras: 200,
            tiempo_ms: 60000,
            ppm: 200,
            comprension_pct: 80,
            ppm_efectiva: 160,
            modo: "manual",
            con_guia: false,
            es_test: false,
            fiable: true,
            creado_en: "2026-12-02T10:00:00.000Z",
          },
        ]
      : [],
    respuestas: conDatos
      ? [
          {
            id: `${id}-r1`,
            sesion_id: `${id}-s1`,
            pregunta_id: "q1",
            opcion_elegida: 1,
            correcta: true,
          },
        ]
      : [],
    medallas_perfil: conDatos
      ? [{ perfil_id: id, medalla_id: "m1", obtenida_en: "2026-12-02T10:00:00.000Z" }]
      : [],
    // Bolt 024 (D-44): la sexta tabla del perfil.
    resultados_juego: conDatos
      ? [
          {
            id: `${id}-j1`,
            perfil_id: id,
            leccion_id: "u1l2",
            juego: "dedo_y_lapiz",
            puntaje: 12,
            total: null,
            duracion_ms: 120_000,
            creado_en: "2026-12-02T10:05:00.000Z",
          },
        ]
      : [],
  };
}

describe("armarRespaldo: estructura de plan-tecnico 5.4", () => {
  it("un perfil: cabecera, perfil con sus seis tablas e integridad SHA-256 (Bolt 024: formato 2)", async () => {
    const r = await armarRespaldo([registros("p1", "Ana", true)], AHORA, "0.1.0");
    expect(r.formato).toBe("lectura-respaldo");
    expect(r.version_formato).toBe(2);
    expect(r.version_esquema).toBe(2);
    expect(r.version_formato).toBe(VERSION_FORMATO);
    expect(r.version_esquema).toBe(VERSION_ESQUEMA);
    expect(r.exportado_en).toBe("2026-12-07T15:30:00.000Z");
    expect(r.app).toBe("0.1.0");
    expect(r.perfiles).toHaveLength(1);
    expect(Object.keys(r.perfiles[0] ?? {}).sort()).toEqual(
      [
        "medallas_perfil",
        "perfil",
        "progreso_leccion",
        "respuestas",
        "resultados_juego",
        "sesiones",
      ].sort(),
    );
    expect(r.perfiles[0]?.sesiones).toHaveLength(1);
    expect(r.perfiles[0]?.resultados_juego).toHaveLength(1);
    expect(r.integridad.algoritmo).toBe("SHA-256");
    expect(r.integridad.huella).toMatch(/^[0-9a-f]{64}$/);
  });

  it("no incluye el campo interno apodo_normalizado, ni siquiera si venia en la fila", async () => {
    const entrada = registros("p1", "Ana");
    (entrada.perfil as unknown as Record<string, unknown>).apodo_normalizado = "ana";
    const r = await armarRespaldo([entrada], AHORA, "0.1.0");
    expect(JSON.stringify(r)).not.toContain("apodo_normalizado");
  });

  it("varios perfiles: cada uno conserva solo sus propias filas", async () => {
    const r = await armarRespaldo(
      [registros("p1", "Ana", true), registros("p2", "Beto", true)],
      AHORA,
      "0.1.0",
    );
    expect(r.perfiles.map((p) => p.perfil.apodo)).toEqual(["Ana", "Beto"]);
    for (const p of r.perfiles) {
      const id = p.perfil.id;
      expect(p.sesiones.every((s: { perfil_id: string }) => s.perfil_id === id)).toBe(true);
      expect(p.progreso_leccion.every((s: { perfil_id: string }) => s.perfil_id === id)).toBe(true);
      expect(p.resultados_juego.every((s: { perfil_id: string }) => s.perfil_id === id)).toBe(true);
    }
  });

  it("perfil recien creado: listas vacias, pero presentes", async () => {
    const r = await armarRespaldo([registros("p1", "Ana")], AHORA, "0.1.0");
    expect(r.perfiles[0]?.progreso_leccion).toEqual([]);
    expect(r.perfiles[0]?.sesiones).toEqual([]);
    expect(r.perfiles[0]?.respuestas).toEqual([]);
    expect(r.perfiles[0]?.medallas_perfil).toEqual([]);
    expect(r.perfiles[0]?.resultados_juego).toEqual([]);
  });

  it("ocho perfiles a la vez", async () => {
    const ocho = Array.from({ length: 8 }, (_, i) => registros(`p${i}`, `Perfil${i}`, i % 2 === 0));
    const r = await armarRespaldo(ocho, AHORA, "0.1.0");
    expect(r.perfiles).toHaveLength(8);
    expect(esquemaRespaldo.safeParse(r).success).toBe(true);
  });

  it("la huella guardada coincide con el contenido (verificarHuella) y es estable", async () => {
    const r = await armarRespaldo([registros("p1", "Ana", true)], AHORA, "0.1.0");
    expect(await verificarHuella(r)).toBe(true);
    const { integridad, ...sinIntegridad } = r;
    expect(integridad.huella).toBe(await calcularHuella(sinIntegridad));
    const otra = await armarRespaldo([registros("p1", "Ana", true)], AHORA, "0.1.0");
    expect(otra.integridad.huella).toBe(r.integridad.huella);
  });

  it("cambiar un solo caracter del archivo generado rompe la huella", async () => {
    const r = await armarRespaldo([registros("p1", "Ana", true)], AHORA, "0.1.0");
    const alterado = JSON.parse(JSON.stringify(r));
    alterado.perfiles[0].perfil.apodo = "Anb";
    expect(await verificarHuella(alterado)).toBe(false);
  });

  it("el apodo con marcas HTML o emojis viaja como texto y sobrevive a JSON.stringify/parse", async () => {
    const r = await armarRespaldo([registros("p1", "<b>Ñu</b> 🦊")], AHORA, "0.1.0");
    const vuelta = JSON.parse(JSON.stringify(r));
    expect(vuelta.perfiles[0].perfil.apodo).toBe("<b>Ñu</b> 🦊");
    expect(await verificarHuella(vuelta)).toBe(true);
  });
});

describe("esquemaRespaldo (zod): el contrato del archivo", () => {
  const valido = () => armarRespaldo([registros("p1", "Ana", true)], AHORA, "0.1.0");
  // Copia profunda sin tipos: estas pruebas corrompen el archivo a proposito.
  // biome-ignore lint/suspicious/noExplicitAny: se alteran campos con tipos invalidos a proposito
  const clon = (x: unknown): any => JSON.parse(JSON.stringify(x));

  it("acepta cualquier archivo generado (un perfil, varios, sin datos)", async () => {
    for (const lista of [
      [registros("p1", "Ana", true)],
      [registros("p1", "Ana"), registros("p2", "Beto", true)],
      [registros("p1", "Ana")],
    ]) {
      const r = await armarRespaldo(lista, AHORA, "0.1.0");
      expect(esquemaRespaldo.safeParse(clon(r)).success).toBe(true);
    }
  });

  it("rechaza un formato distinto", async () => {
    const r = clon(await valido());
    r.formato = "otra-cosa";
    expect(esquemaRespaldo.safeParse(r).success).toBe(false);
  });

  it("rechaza una version de formato futura (3) y la 0", async () => {
    for (const v of [3, 99, 0]) {
      const r = clon(await valido());
      r.version_formato = v;
      expect(esquemaRespaldo.safeParse(r).success, `version ${v}`).toBe(false);
    }
  });

  it("rechaza si falta una tabla del perfil o la integridad", async () => {
    const a = clon(await valido());
    delete a.perfiles[0].sesiones;
    expect(esquemaRespaldo.safeParse(a).success).toBe(false);
    const b = clon(await valido());
    delete b.integridad;
    expect(esquemaRespaldo.safeParse(b).success).toBe(false);
  });

  it("rechaza algoritmo distinto de SHA-256 y huellas que no son hexadecimal de 64", async () => {
    const a = clon(await valido());
    a.integridad.algoritmo = "MD5";
    expect(esquemaRespaldo.safeParse(a).success).toBe(false);
    const b = clon(await valido());
    b.integridad.huella = "xyz";
    expect(esquemaRespaldo.safeParse(b).success).toBe(false);
  });

  it("rechaza tipos incorrectos (xp como texto, perfiles que no es lista, apodo numerico)", async () => {
    const a = clon(await valido());
    a.perfiles[0].perfil.xp_total = "40";
    expect(esquemaRespaldo.safeParse(a).success).toBe(false);
    const b = clon(await valido());
    b.perfiles = "no soy lista";
    expect(esquemaRespaldo.safeParse(b).success).toBe(false);
    const c = clon(await valido());
    c.perfiles[0].perfil.apodo = 7;
    expect(esquemaRespaldo.safeParse(c).success).toBe(false);
  });

  it("rechaza textos demasiado largos (apodo, ids, app)", async () => {
    const larga = "a".repeat(10_000);
    const a = clon(await valido());
    a.perfiles[0].perfil.apodo = larga;
    expect(esquemaRespaldo.safeParse(a).success).toBe(false);
    const b = clon(await valido());
    b.perfiles[0].perfil.id = larga;
    expect(esquemaRespaldo.safeParse(b).success).toBe(false);
    const c = clon(await valido());
    c.app = larga;
    expect(esquemaRespaldo.safeParse(c).success).toBe(false);
    const d = clon(await valido());
    d.perfiles[0].sesiones[0].texto_id = larga;
    expect(esquemaRespaldo.safeParse(d).success).toBe(false);
  });

  it("rechaza valores que no son un objeto del formato (null, texto, arreglo, vacio)", () => {
    for (const x of [null, "texto", [], {}, 42]) {
      expect(esquemaRespaldo.safeParse(x).success).toBe(false);
    }
  });

  it("rechaza enums fuera de rango del perfil (tema, tamano de letra, genero)", async () => {
    for (const [campo, valor] of [
      ["tema", "rosa"],
      ["tamano_letra", "gigante"],
      ["genero_preferido", "terror"],
    ] as const) {
      const r = clon(await valido());
      r.perfiles[0].perfil[campo] = valor;
      expect(esquemaRespaldo.safeParse(r).success, campo).toBe(false);
    }
  });

  it("un archivo entrante cargado con claves '__proto__' no contamina el objeto resultante", () => {
    const hostil = JSON.parse('{"__proto__":{"polucion":true},"formato":"lectura-respaldo"}');
    esquemaRespaldo.safeParse(hostil);
    expect(({} as Record<string, unknown>).polucion).toBeUndefined();
  });
});

// @QA Bolt 024 (D-44): la tabla resultados_juego en el contrato del archivo.
describe("esquemaRespaldo: resultados_juego (Bolt 024)", () => {
  const valido = () => armarRespaldo([registros("p1", "Ana", true)], AHORA, "0.1.0");
  // biome-ignore lint/suspicious/noExplicitAny: se alteran campos con tipos invalidos a proposito
  const clon = (x: unknown): any => JSON.parse(JSON.stringify(x));

  it("acepta los dos juegos, total null u 8 y puntaje 0", async () => {
    const r = clon(await valido());
    const base = r.perfiles[0].resultados_juego[0];
    r.perfiles[0].resultados_juego = [
      { ...base, id: "a", juego: "dedo_y_lapiz", puntaje: 0, total: null },
      { ...base, id: "b", juego: "encuentra_renglon", puntaje: 8, total: 8 },
    ];
    expect(esquemaRespaldo.safeParse(r).success).toBe(true);
  });

  it("rechaza si falta la tabla resultados_juego en un perfil del formato actual", async () => {
    const r = clon(await valido());
    delete r.perfiles[0].resultados_juego;
    expect(esquemaRespaldo.safeParse(r).success).toBe(false);
  });

  for (const [caso, alterar] of [
    ["puntaje negativo", (j: Record<string, unknown>) => (j.puntaje = -1)],
    ["puntaje con decimales", (j: Record<string, unknown>) => (j.puntaje = 2.5)],
    ["puntaje como texto", (j: Record<string, unknown>) => (j.puntaje = "12")],
    ["juego desconocido", (j: Record<string, unknown>) => (j.juego = "ajedrez")],
    ["duración negativa", (j: Record<string, unknown>) => (j.duracion_ms = -5)],
    ["sin id", (j: Record<string, unknown>) => delete j.id],
    ["sin perfil_id", (j: Record<string, unknown>) => delete j.perfil_id],
    ["id demasiado largo", (j: Record<string, unknown>) => (j.id = "a".repeat(10_000))],
  ] as const)
    it(`rechaza un resultado de juego mal formado: ${caso}`, async () => {
      const r = clon(await valido());
      alterar(r.perfiles[0].resultados_juego[0]);
      expect(esquemaRespaldo.safeParse(r).success).toBe(false);
    });
});
