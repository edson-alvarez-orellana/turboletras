// @QA Bolt 027, historia 1: la función pura `celebracionDe` (docs/bolts/027-safy-celebraciones-y-sonidos.md,
// sección 4). Escritas antes de implementar (D-31).
//
// Contrato (src/curso/celebracion.ts):
//   celebracionDe(premio: Premio | null, r: { aprobada: boolean; terminaUnidad: boolean })
//     -> { celebracion: Celebracion; avisos: Aviso[] }
//
// Interpretaciones fijadas por @QA (que @Builder debe respetar):
// 1. Sin premio (guardar falló): { celebracion: "ninguna", avisos: [] }, pase lo que pase.
// 2. La celebración es la MÁS GRANDE que corresponde: unidad > medalla > meta > lección > ánimo.
//    - "unidad": aprobada Y terminaUnidad (una lectura no aprobada nunca termina una unidad, aunque
//      llegue terminaUnidad: true).
//    - "medalla": alguna medalla nueva del catálogo (un id que no está en MEDALLAS se ignora: no
//      cuenta ni da aviso).
//    - "meta": premio.meta.cumplida_ahora.
//    - "leccion": aprobada.
//    - "animo": no aprobada y nada de lo anterior. Medalla o meta ganadas sin aprobar SÍ celebran
//      (la meta de una lectura fallida se festeja igual, Bolt 024).
// 3. Los avisos van en este orden fijo (el de la franja del premio, Bolt 023, con la unidad al final)
//    y con estos textos exactos:
//      { tipo: "xp",      texto: "+N XP" }                          si xp_ganado > 0
//      { tipo: "racha",   texto: "🔥 Racha: N días" | "🔥 Racha: 1 día" }  si racha_subio
//      { tipo: "racha",   texto: GRACIA }                           si uso_gracia (después del de racha)
//      { tipo: "meta",    texto: META_CUMPLIDA }                    si meta.cumplida_ahora
//      { tipo: "medalla", texto: "🏅 Nueva medalla: <nombre>" }      una por medalla, en el orden recibido
//      { tipo: "unidad",  texto: "🏁 ¡Unidad terminada!" }          si la celebración es "unidad"
//    «No sumaste XP esta vez: la próxima sí» NO es un aviso (lo sigue poniendo la franja).
// 4. Función pura: no cambia el premio recibido y con la misma entrada da lo mismo.
import { describe, expect, it } from "vitest";
import type { MedallaId } from "../contenido/medallas";
import { celebracionDe } from "../curso/celebracion";
import type { Premio } from "../datos/contratos";
import { GRACIA, META_CUMPLIDA } from "../features/lector/FranjaPremio";

const UNIDAD_TERMINADA = "🏁 ¡Unidad terminada!";

function premio(cambios: Partial<Premio> = {}): Premio {
  return {
    xp_ganado: 15,
    xp_total: 115,
    racha_actual: 4,
    racha_subio: false,
    uso_gracia: false,
    meta: { minutos_hoy: 2, meta_min: 5, cumplida_ahora: false },
    medallas_nuevas: [],
    ...cambios,
  };
}
const META = { minutos_hoy: 5, meta_min: 5, cumplida_ahora: true };
const si = { aprobada: true, terminaUnidad: false };
const no = { aprobada: false, terminaUnidad: false };
const fin = { aprobada: true, terminaUnidad: true };

describe("celebracionDe: sin premio", () => {
  for (const r of [si, no, fin])
    it(`guardar falló (${JSON.stringify(r)}): ninguna y sin avisos`, () => {
      expect(celebracionDe(null, r)).toEqual({ celebracion: "ninguna", avisos: [] });
    });
});

describe("celebracionDe: cada nivel", () => {
  it("aprobada, sin nada más: lección, con el aviso de XP", () => {
    expect(celebracionDe(premio(), si)).toEqual({
      celebracion: "leccion",
      avisos: [{ tipo: "xp", texto: "+15 XP" }],
    });
  });

  it("no aprobada y sin XP: ánimo, sin avisos", () => {
    expect(celebracionDe(premio({ xp_ganado: 0 }), no)).toEqual({
      celebracion: "animo",
      avisos: [],
    });
  });

  it("aprobada con la meta cumplida: meta", () => {
    const c = celebracionDe(premio({ meta: META }), si);
    expect(c.celebracion).toBe("meta");
    expect(c.avisos).toEqual([
      { tipo: "xp", texto: "+15 XP" },
      { tipo: "meta", texto: META_CUMPLIDA },
    ]);
  });

  it("aprobada con una medalla nueva: medalla", () => {
    const c = celebracionDe(premio({ medallas_nuevas: ["comprension-perfecta"] }), si);
    expect(c.celebracion).toBe("medalla");
    expect(c.avisos).toEqual([
      { tipo: "xp", texto: "+15 XP" },
      { tipo: "medalla", texto: "🏅 Nueva medalla: Comprensión perfecta" },
    ]);
  });

  it("aprobada y termina la unidad: unidad, con el aviso al final", () => {
    const c = celebracionDe(premio(), fin);
    expect(c.celebracion).toBe("unidad");
    expect(c.avisos).toEqual([
      { tipo: "xp", texto: "+15 XP" },
      { tipo: "unidad", texto: UNIDAD_TERMINADA },
    ]);
  });
});

describe("celebracionDe: la más grande gana", () => {
  it("unidad > medalla > meta > lección", () => {
    const todo = premio({ meta: META, medallas_nuevas: ["primera-lectura"] });
    expect(celebracionDe(todo, fin).celebracion).toBe("unidad");
    expect(celebracionDe(todo, si).celebracion).toBe("medalla");
    expect(celebracionDe(premio({ meta: META }), si).celebracion).toBe("meta");
    expect(celebracionDe(premio(), si).celebracion).toBe("leccion");
  });

  it("no aprobada con la meta cumplida: meta (la meta se festeja igual)", () => {
    const c = celebracionDe(premio({ xp_ganado: 0, meta: META }), no);
    expect(c.celebracion).toBe("meta");
    expect(c.avisos).toEqual([{ tipo: "meta", texto: META_CUMPLIDA }]);
  });

  it("no aprobada con una medalla nueva: medalla", () => {
    const c = celebracionDe(premio({ xp_ganado: 0, medallas_nuevas: ["primera-lectura"] }), no);
    expect(c.celebracion).toBe("medalla");
    expect(c.avisos).toEqual([{ tipo: "medalla", texto: "🏅 Nueva medalla: Primera lectura" }]);
  });

  it("no aprobada con terminaUnidad: no es unidad (no se termina una unidad sin aprobar)", () => {
    const c = celebracionDe(premio({ xp_ganado: 0 }), { aprobada: false, terminaUnidad: true });
    expect(c.celebracion).toBe("animo");
    expect(c.avisos.some((a) => a.tipo === "unidad")).toBe(false);
  });

  it("no aprobada con la racha que sube: sigue siendo ánimo, con el aviso de racha", () => {
    const c = celebracionDe(premio({ xp_ganado: 0, racha_subio: true, racha_actual: 2 }), no);
    expect(c).toEqual({
      celebracion: "animo",
      avisos: [{ tipo: "racha", texto: "🔥 Racha: 2 días" }],
    });
  });
});

describe("celebracionDe: los avisos en orden", () => {
  it("todo junto: XP, racha, gracia, meta, medallas (en el orden recibido) y unidad", () => {
    const p = premio({
      xp_ganado: 30,
      racha_subio: true,
      racha_actual: 7,
      uso_gracia: true,
      meta: META,
      medallas_nuevas: ["racha-7", "unidad-completada", "comprension-perfecta"],
    });
    expect(celebracionDe(p, fin)).toEqual({
      celebracion: "unidad",
      avisos: [
        { tipo: "xp", texto: "+30 XP" },
        { tipo: "racha", texto: "🔥 Racha: 7 días" },
        { tipo: "racha", texto: GRACIA },
        { tipo: "meta", texto: META_CUMPLIDA },
        { tipo: "medalla", texto: "🏅 Nueva medalla: Racha de 7 días" },
        { tipo: "medalla", texto: "🏅 Nueva medalla: Unidad completada" },
        { tipo: "medalla", texto: "🏅 Nueva medalla: Comprensión perfecta" },
        { tipo: "unidad", texto: UNIDAD_TERMINADA },
      ],
    });
  });

  it("racha de 1: «1 día» en singular", () => {
    const c = celebracionDe(premio({ racha_subio: true, racha_actual: 1 }), si);
    expect(c.avisos).toContainEqual({ tipo: "racha", texto: "🔥 Racha: 1 día" });
  });

  it("la racha que no sube no da aviso", () => {
    const c = celebracionDe(premio({ racha_subio: false, racha_actual: 9 }), si);
    expect(c.avisos.some((a) => a.tipo === "racha")).toBe(false);
  });

  it("XP 0 no da aviso de XP ni «No sumaste XP»", () => {
    const c = celebracionDe(premio({ xp_ganado: 0 }), si);
    expect(c.avisos).toEqual([]);
    expect(c.celebracion).toBe("leccion");
  });

  it("cada aviso tiene un tipo conocido y un texto no vacío", () => {
    const p = premio({
      racha_subio: true,
      uso_gracia: true,
      meta: META,
      medallas_nuevas: ["mejora-20"],
    });
    for (const a of celebracionDe(p, fin).avisos) {
      expect(["xp", "racha", "meta", "medalla", "unidad"]).toContain(a.tipo);
      expect(a.texto.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("celebracionDe: entradas raras", () => {
  it("un id de medalla fuera del catálogo se ignora: no cuenta ni da aviso", () => {
    const p = premio({ medallas_nuevas: ["m-desconocida" as MedallaId] });
    expect(celebracionDe(p, si)).toEqual({
      celebracion: "leccion",
      avisos: [{ tipo: "xp", texto: "+15 XP" }],
    });
  });

  it("es pura: no cambia el premio y da lo mismo dos veces", () => {
    const p = premio({ meta: META, medallas_nuevas: ["primera-lectura", "racha-3"] });
    const copia = structuredClone(p);
    const a = celebracionDe(p, fin);
    const b = celebracionDe(p, fin);
    expect(a).toEqual(b);
    expect(p).toEqual(copia);
  });
});
