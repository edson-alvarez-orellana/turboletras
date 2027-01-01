// @QA Bolt 025: la condición de cada medalla como función pura (src/curso/medallas.ts). Escritas
// antes de implementar (D-31). Contrato (docs/bolts/025-medallas-y-logros.md, sección 4):
//   export const PPM_RAPIDO = 300;
//   export const MEJORA_PCT = 20;
//   export type DatosMedallas = { sesiones: Sesion[]; progreso: ProgresoLeccion[];
//     racha_maxima: number; puntoDePartida: Sesion | null };
//   export function medallasGanadas(d: DatosMedallas, curso: Curso): MedallaId[];
//
// Reglas (tabla del plan y decisiones aprobadas):
// - Primera lectura: cualquier sesión guardada, también el test de lectura.
// - Rápido y claro: una lectura fiable, no automática, con ppm >= 300 y comprensión >= 80 %.
// - Racha de 3 / 7 días: racha_maxima >= 3 / >= 7 (no la racha actual).
// - Leí sin ayuda: una lectura con con_guia === false y es_test === false (decisión 1: los tests
//   no cuentan).
// - Comprensión perfecta: 100 % (5 de 5) en una lectura fiable, no automática.
// - Unidad completada: alguna unidad CON lecciones tiene todas sus lecciones en «completada» (la
//   Unidad 0 cuenta; una unidad vacía, «Llega pronto», no cuenta).
// - Mejora del 20 %: una lectura fiable, no automática, de una lección (leccion_id no null) y que
//   no es un test, con ppm_efectiva >= ppm_efectiva del punto de partida × (1 + 20/100).
//
// Supuestos de @QA (ver el informe):
// - El resultado va en el orden del catálogo MEDALLAS y sin repetidos.
// - Sin punto de partida, o con uno sin PPM efectiva (null) o con PPM efectiva 0, «Mejora del 20 %»
//   no se gana (no hay de dónde mejorar) y nunca se divide por cero.
// - «En el límite» gana: 300 PPM exactos, 80 % exacto y 120 % exacto del punto de partida.
//   Se usa un punto de partida de 100 para que el límite (120) sea exacto en coma flotante.
import { describe, expect, it } from "vitest";
import { CURSO, type Unidad } from "../contenido/curso";
import { MEDALLAS, type MedallaId } from "../contenido/medallas";
import { type DatosMedallas, MEJORA_PCT, medallasGanadas, PPM_RAPIDO } from "../curso/medallas";
import type { ProgresoLeccion, Sesion } from "../datos/contratos";

let n = 0;
/** Una lectura de Luciérnaga con guía, fiable, manual, 3 de 5 a 200 PPM (no gana nada más). */
function sesion(cambios: Partial<Sesion> = {}): Sesion {
  n++;
  return {
    id: `s${n}`,
    perfil_id: "p1",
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
    creado_en: "2027-01-04T15:00:00.000Z",
    ...cambios,
  };
}
/** El test de lectura (sin guía, modo libre). */
function test(cambios: Partial<Sesion> = {}): Sesion {
  return sesion({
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
    es_test: true,
    ...cambios,
  });
}
function hecha(leccion_id: string, cambios: Partial<ProgresoLeccion> = {}): ProgresoLeccion {
  return {
    perfil_id: "p1",
    leccion_id,
    estado: "completada",
    mejor_comprension: null,
    intentos: 1,
    completada_en: "2027-01-04T15:00:00.000Z",
    ...cambios,
  };
}
function datos(cambios: Partial<DatosMedallas> = {}): DatosMedallas {
  return { sesiones: [], progreso: [], racha_maxima: 0, puntoDePartida: null, ...cambios };
}
/** Las medallas ganadas con el curso real. */
const ganadas = (d: Partial<DatosMedallas>, curso: Unidad[] = CURSO) =>
  medallasGanadas(datos(d), curso);
/** ¿Gana esa medalla con esas lecturas (y, si hace falta, ese punto de partida)? */
const gana = (id: MedallaId, d: Partial<DatosMedallas>, curso: Unidad[] = CURSO) =>
  ganadas(d, curso).includes(id);

/** Curso de prueba: una unidad de 2 lecciones, otra de 1 y una vacía («Llega pronto»). */
const CURSO_PRUEBA: Unidad[] = [
  {
    numero: 0,
    titulo: "Prueba A",
    lecciones: [
      { id: "a1", titulo: "A1", tipo: "mi_meta" },
      { id: "a2", titulo: "A2", tipo: "mi_meta" },
    ],
  },
  { numero: 1, titulo: "Prueba B", lecciones: [{ id: "b1", titulo: "B1", tipo: "mi_meta" }] },
  { numero: 2, titulo: "Prueba vacía", lecciones: [] },
];

describe("constantes", () => {
  it("PPM_RAPIDO = 300 y MEJORA_PCT = 20", () => {
    expect(PPM_RAPIDO).toBe(300);
    expect(MEJORA_PCT).toBe(20);
  });
});

describe("medallasGanadas: el resultado", () => {
  it("sin nada: ninguna medalla", () => {
    expect(ganadas({})).toEqual([]);
    expect(ganadas({}, CURSO_PRUEBA)).toEqual([]);
  });

  it("con todo cumplido: las 8, en el orden del catálogo y sin repetir", () => {
    const pp = test({ ppm_efectiva: 100 });
    const r = ganadas({
      sesiones: [
        pp,
        sesion({ ppm: 300, comprension_pct: 100, ppm_efectiva: 300 }),
        sesion({ con_guia: false, ppm: 300, comprension_pct: 100, ppm_efectiva: 300 }),
      ],
      progreso: ["u0-l1", "u0-l2", "u0-l3"].map((id) => hecha(id)),
      racha_maxima: 9,
      puntoDePartida: pp,
    });
    expect(r).toEqual(MEDALLAS.map((m) => m.id));
  });

  it("varias lecturas que cumplen lo mismo: cada medalla una sola vez", () => {
    const r = ganadas({ sesiones: [sesion(), sesion(), sesion()] });
    expect(r).toEqual(["primera-lectura"]);
  });

  it("no modifica los datos que recibe", () => {
    const d = datos({
      sesiones: [sesion({ comprension_pct: 100 })],
      progreso: [hecha("u0-l1")],
      racha_maxima: 3,
    });
    const copia = structuredClone(d);
    medallasGanadas(d, CURSO);
    expect(d).toEqual(copia);
  });
});

describe("📖 Primera lectura", () => {
  it("en el límite: una sola sesión guardada la gana", () => {
    expect(gana("primera-lectura", { sesiones: [sesion()] })).toBe(true);
  });
  it("justo debajo: sin sesiones no se gana (aunque haya progreso y racha)", () => {
    expect(
      gana("primera-lectura", { progreso: [hecha("u0-l2")], racha_maxima: 2, sesiones: [] }),
    ).toBe(false);
  });
  it("el test de lectura también cuenta", () => {
    expect(gana("primera-lectura", { sesiones: [test()] })).toBe(true);
  });
  it("también cuenta una lectura no aprobada, no fiable o en automático (se guardó igual)", () => {
    expect(gana("primera-lectura", { sesiones: [sesion({ comprension_pct: 0 })] })).toBe(true);
    expect(gana("primera-lectura", { sesiones: [sesion({ fiable: false })] })).toBe(true);
    expect(gana("primera-lectura", { sesiones: [sesion({ modo: "automatico" })] })).toBe(true);
  });
});

describe("⚡ Rápido y claro (300 PPM con 80 % o más)", () => {
  it("en el límite: 300 PPM y 80 % la gana", () => {
    expect(gana("rapido-y-claro", { sesiones: [sesion({ ppm: 300, comprension_pct: 80 })] })).toBe(
      true,
    );
  });
  it("más rápido y con más comprensión también", () => {
    expect(gana("rapido-y-claro", { sesiones: [sesion({ ppm: 450, comprension_pct: 100 })] })).toBe(
      true,
    );
  });
  it("justo debajo de la velocidad: 299 PPM con 100 % no la gana", () => {
    expect(gana("rapido-y-claro", { sesiones: [sesion({ ppm: 299, comprension_pct: 100 })] })).toBe(
      false,
    );
  });
  it("justo debajo de la comprensión: 500 PPM con 79 % (o 60 %) no la gana", () => {
    expect(gana("rapido-y-claro", { sesiones: [sesion({ ppm: 500, comprension_pct: 79 })] })).toBe(
      false,
    );
    expect(gana("rapido-y-claro", { sesiones: [sesion({ ppm: 500, comprension_pct: 60 })] })).toBe(
      false,
    );
  });
  it("una lectura NO fiable no cuenta, aunque tenga 300 PPM y 100 %", () => {
    expect(
      gana("rapido-y-claro", {
        sesiones: [sesion({ ppm: 900, comprension_pct: 100, fiable: false })],
      }),
    ).toBe(false);
  });
  it("una lectura en modo AUTOMÁTICO no cuenta (el PPM no es una medición)", () => {
    expect(
      gana("rapido-y-claro", {
        sesiones: [
          sesion({ ppm: 350, comprension_pct: 100, modo: "automatico", ppm_configurada: 350 }),
        ],
      }),
    ).toBe(false);
  });
  it("sin PPM (tiempo cero, ppm null) no cuenta ni falla", () => {
    expect(
      gana("rapido-y-claro", {
        sesiones: [sesion({ ppm: null, ppm_efectiva: null, comprension_pct: 100 })],
      }),
    ).toBe(false);
  });
  it("las dos condiciones en LA MISMA lectura: una rápida sin comprensión y otra lenta con comprensión no suman", () => {
    expect(
      gana("rapido-y-claro", {
        sesiones: [
          sesion({ ppm: 400, comprension_pct: 40 }),
          sesion({ ppm: 150, comprension_pct: 100 }),
        ],
      }),
    ).toBe(false);
  });
});

describe("🔥 Racha de 3 días y 🌋 Racha de 7 días (racha máxima)", () => {
  it("Racha de 3: en el límite (racha_maxima 3) sí; justo debajo (2) no", () => {
    expect(gana("racha-3", { racha_maxima: 3 })).toBe(true);
    expect(gana("racha-3", { racha_maxima: 2 })).toBe(false);
  });
  it("Racha de 7: en el límite (racha_maxima 7) sí; justo debajo (6) no", () => {
    expect(gana("racha-7", { racha_maxima: 7 })).toBe(true);
    expect(gana("racha-7", { racha_maxima: 6 })).toBe(false);
  });
  it("con 6 días se gana la de 3 y no la de 7; con 12, las dos", () => {
    expect(ganadas({ racha_maxima: 6 })).toEqual(["racha-3"]);
    expect(ganadas({ racha_maxima: 12 })).toEqual(["racha-3", "racha-7"]);
  });
  it("solo cuenta la racha máxima: 0, negativa o no finita no gana nada", () => {
    expect(ganadas({ racha_maxima: 0 })).toEqual([]);
    expect(ganadas({ racha_maxima: -3 })).toEqual([]);
    expect(ganadas({ racha_maxima: Number.NaN })).toEqual([]);
  });
});

describe("🧭 Leí sin ayuda (sin el punto rojo, fuera de los tests: decisión 1)", () => {
  it("en el límite: una lectura con con_guia false y es_test false la gana", () => {
    expect(gana("lei-sin-ayuda", { sesiones: [sesion({ con_guia: false })] })).toBe(true);
  });
  it("justo debajo: la misma lectura CON el punto rojo no la gana", () => {
    expect(gana("lei-sin-ayuda", { sesiones: [sesion({ con_guia: true })] })).toBe(false);
  });
  it("el test de lectura (sin guía, pero es_test) NO la gana", () => {
    expect(gana("lei-sin-ayuda", { sesiones: [test({ con_guia: false, es_test: true })] })).toBe(
      false,
    );
  });
  it("un perfil que solo hizo el test y lecturas con guía la tiene en gris", () => {
    expect(
      ganadas({ sesiones: [test(), sesion(), sesion({ comprension_pct: 80 })] }),
    ).not.toContain("lei-sin-ayuda");
  });
});

describe("🎯 Comprensión perfecta (5 de 5 en una lectura fiable)", () => {
  it("en el límite: 100 % fiable la gana", () => {
    expect(gana("comprension-perfecta", { sesiones: [sesion({ comprension_pct: 100 })] })).toBe(
      true,
    );
  });
  it("justo debajo: 80 % (4 de 5) no la gana", () => {
    expect(gana("comprension-perfecta", { sesiones: [sesion({ comprension_pct: 80 })] })).toBe(
      false,
    );
  });
  it("una lectura NO fiable con 5 de 5 no cuenta", () => {
    expect(
      gana("comprension-perfecta", {
        sesiones: [sesion({ comprension_pct: 100, fiable: false, ppm: 3000 })],
      }),
    ).toBe(false);
  });
  it("una lectura en modo AUTOMÁTICO con 5 de 5 no cuenta", () => {
    expect(
      gana("comprension-perfecta", {
        sesiones: [sesion({ comprension_pct: 100, modo: "automatico", ppm_configurada: 250 })],
      }),
    ).toBe(false);
  });
});

describe("🏁 Unidad completada (cualquier unidad; la Unidad 0 cuenta)", () => {
  const U0 = ["u0-l1", "u0-l2", "u0-l3"];
  const U1 = ["u1-l1", "u1-l2", "u1-l3", "u1-l4"];

  it("curso real, en el límite: la Unidad 0 completa la gana", () => {
    expect(gana("unidad-completada", { progreso: U0.map((id) => hecha(id)) })).toBe(true);
  });
  it("curso real, justo debajo: a la Unidad 0 le falta una lección", () => {
    expect(gana("unidad-completada", { progreso: U0.slice(0, 2).map((id) => hecha(id)) })).toBe(
      false,
    );
  });
  it("curso real: la Unidad 1 completa también la gana (aunque la 0 no lo esté)", () => {
    expect(gana("unidad-completada", { progreso: U1.map((id) => hecha(id)) })).toBe(true);
  });
  it("curso real: una lección «en_curso» o «bloqueada» no cuenta como completada", () => {
    const progreso = [
      hecha("u0-l1"),
      hecha("u0-l2"),
      hecha("u0-l3", { estado: "en_curso", completada_en: null }),
    ];
    expect(gana("unidad-completada", { progreso })).toBe(false);
    progreso[2] = hecha("u0-l3", { estado: "bloqueada", completada_en: null });
    expect(gana("unidad-completada", { progreso })).toBe(false);
  });
  it("curso real: filas de lecciones que no existen no completan nada", () => {
    expect(
      gana("unidad-completada", { progreso: ["u0-l1", "u0-l2", "u9-l9"].map((id) => hecha(id)) }),
    ).toBe(false);
  });
  it("curso de prueba: la unidad de 2 en el límite sí y con 1 de 2 no", () => {
    expect(gana("unidad-completada", { progreso: [hecha("a1"), hecha("a2")] }, CURSO_PRUEBA)).toBe(
      true,
    );
    expect(gana("unidad-completada", { progreso: [hecha("a1")] }, CURSO_PRUEBA)).toBe(false);
  });
  it("curso de prueba: una unidad de una sola lección también cuenta", () => {
    expect(gana("unidad-completada", { progreso: [hecha("b1")] }, CURSO_PRUEBA)).toBe(true);
  });
  it("una unidad VACÍA («Llega pronto») no cuenta como completada", () => {
    expect(gana("unidad-completada", { progreso: [] }, CURSO_PRUEBA)).toBe(false);
    const soloVacia: Unidad[] = [{ numero: 5, titulo: "Vacía", lecciones: [] }];
    expect(gana("unidad-completada", {}, soloVacia)).toBe(false);
    expect(gana("unidad-completada", {}, [])).toBe(false);
  });
});

describe("📈 Mejora del 20 % (sobre la PPM efectiva del punto de partida)", () => {
  const PP = test({ ppm_efectiva: 100 });
  /** Una lectura de una lección con esa PPM efectiva (fiable, manual). */
  const con = (ppm_efectiva: number | null, cambios: Partial<Sesion> = {}) =>
    sesion({ ppm_efectiva, ...cambios });

  it("en el límite: 120 sobre un punto de partida de 100 la gana", () => {
    expect(gana("mejora-20", { sesiones: [PP, con(120)], puntoDePartida: PP })).toBe(true);
  });
  it("justo debajo: 119 sobre 100 no la gana", () => {
    expect(gana("mejora-20", { sesiones: [PP, con(119)], puntoDePartida: PP })).toBe(false);
    expect(gana("mejora-20", { sesiones: [PP, con(119.9)], puntoDePartida: PP })).toBe(false);
  });
  it("con otro punto de partida: 180 sobre 150 sí, 179 no (cuenta la efectiva del punto de partida)", () => {
    const pp = test({ ppm_efectiva: 150 });
    expect(gana("mejora-20", { sesiones: [pp, con(180)], puntoDePartida: pp })).toBe(true);
    expect(gana("mejora-20", { sesiones: [pp, con(179)], puntoDePartida: pp })).toBe(false);
  });
  it("sin punto de partida no se gana (y no se divide por cero)", () => {
    expect(() => ganadas({ sesiones: [con(500)], puntoDePartida: null })).not.toThrow();
    expect(gana("mejora-20", { sesiones: [con(500)], puntoDePartida: null })).toBe(false);
  });
  it("un punto de partida sin PPM efectiva (null) o con 0 no permite ganarla", () => {
    const nulo = test({ ppm: null, ppm_efectiva: null });
    const cero = test({ comprension_pct: 0, ppm_efectiva: 0 });
    for (const pp of [nulo, cero]) {
      expect(() => ganadas({ sesiones: [pp, con(500)], puntoDePartida: pp })).not.toThrow();
      expect(gana("mejora-20", { sesiones: [pp, con(500)], puntoDePartida: pp })).toBe(false);
    }
  });
  // Arreglo del revisor del Bolt 025: un punto de partida no fiable no es una medición.
  it("un punto de partida NO fiable no permite ganarla, aunque su PPM efectiva sea baja", () => {
    const noFiable = test({ ppm_efectiva: 50, fiable: false });
    expect(() =>
      ganadas({ sesiones: [noFiable, con(500)], puntoDePartida: noFiable }),
    ).not.toThrow();
    expect(gana("mejora-20", { sesiones: [noFiable, con(500)], puntoDePartida: noFiable })).toBe(
      false,
    );
    expect(gana("mejora-20", { sesiones: [noFiable, con(60)], puntoDePartida: noFiable })).toBe(
      false,
    );
  });
  it("una lectura NO fiable no cuenta", () => {
    expect(
      gana("mejora-20", { sesiones: [PP, con(300, { fiable: false })], puntoDePartida: PP }),
    ).toBe(false);
  });
  it("una lectura en modo AUTOMÁTICO no cuenta", () => {
    expect(
      gana("mejora-20", {
        sesiones: [PP, con(300, { modo: "automatico", ppm_configurada: 400 })],
        puntoDePartida: PP,
      }),
    ).toBe(false);
  });
  it("una lectura sin PPM efectiva (null) no cuenta ni falla", () => {
    expect(gana("mejora-20", { sesiones: [PP, con(null)], puntoDePartida: PP })).toBe(false);
  });
  it("debe ser la lectura de una lección: una sin lección (leccion_id null) no cuenta", () => {
    expect(
      gana("mejora-20", { sesiones: [PP, con(300, { leccion_id: null })], puntoDePartida: PP }),
    ).toBe(false);
  });
  it("un test (el mismo punto de partida repetido o el test final) no cuenta como mejora", () => {
    const otroTest = test({ ppm_efectiva: 200, creado_en: "2027-01-09T15:00:00.000Z" });
    expect(gana("mejora-20", { sesiones: [PP, otroTest], puntoDePartida: PP })).toBe(false);
  });
});
