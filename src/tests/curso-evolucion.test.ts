// @QA Bolt 026, historia 1: la evolución del Perfil. Función pura de src/curso/evolucion.ts.
// Escritas antes de implementar (D-31). Contrato (docs/bolts/026-perfil-y-ajustes.md, sección 4):
//   LECTURAS_EN_EVOLUCION = 8
//   puntosDeEvolucion(sesiones: Sesion[], n = LECTURAS_EN_EVOLUCION) -> PuntoEvolucion[]
//   PuntoEvolucion = { sesion_id, dia: "AAAA-MM-DD" local, ppm_efectiva: redondeada,
//                      comprension_pct, es_punto_de_partida }
//
// Interpretaciones fijadas (para @Builder), con la decisión 1 aprobada del plan:
// - Entran SOLO las lecturas con fiable === true y modo !== "automatico" (manual y libre sí; con o
//   sin guía; el punto de partida y las prácticas también). Una lectura con ppm_efectiva null
//   (tiempo cero) no tiene barra: queda fuera.
// - Orden por creado_en, de la más antigua a la más reciente (izquierda a derecha); se devuelven las
//   n MÁS RECIENTES de las que entran. La lista de entrada puede venir en cualquier orden y no se
//   modifica.
// - n por defecto = 8. n = 0 o negativo: lista vacía. n mayor que las que hay: todas.
// - dia = diaLocal(creado_en) (el día del dispositivo, no el de UTC).
// - ppm_efectiva = Math.round(ppm_efectiva). comprension_pct se copia tal cual.
// - es_punto_de_partida: la MISMA sesión que daría obtenerPuntoDePartida (el test inicial más
//   reciente: es_test === true y texto_id === "test-inicial"). Un test con otro texto (el test final
//   futuro) no es el punto de partida. Si ese test más reciente no entra (no fiable, fuera de las n
//   últimas), ninguna barra se marca: no se «asciende» un test más antiguo.
process.env.TZ = "America/La_Paz";

import { beforeAll, describe, expect, it } from "vitest";
import { LECTURAS_EN_EVOLUCION, puntosDeEvolucion } from "../curso/evolucion";
import type { Sesion } from "../datos/contratos";

beforeAll(() => {
  expect(new Date("2027-01-04T01:00:00.000Z").getTimezoneOffset()).toBe(240);
});

let sec = 0;
function sesion(cambios: Partial<Sesion> = {}): Sesion {
  sec++;
  return {
    id: `s${sec}`,
    perfil_id: "p1",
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
    creado_en: `2027-01-${String(10 + (sec % 18)).padStart(2, "0")}T15:00:00.000Z`,
    ...cambios,
  };
}
const test0 = (cambios: Partial<Sesion> = {}) =>
  sesion({
    texto_id: "test-inicial",
    leccion_id: "u0-l1",
    es_test: true,
    modo: "libre",
    ...cambios,
  });
const dia = (d: number, hora = "15:00:00") => `2027-01-${String(d).padStart(2, "0")}T${hora}.000Z`;

describe("puntosDeEvolucion", () => {
  it("LECTURAS_EN_EVOLUCION es 8", () => {
    expect(LECTURAS_EN_EVOLUCION).toBe(8);
  });

  it("lista vacía: ningún punto", () => {
    expect(puntosDeEvolucion([])).toEqual([]);
  });

  it("devuelve cada punto con su forma exacta", () => {
    const s = sesion({ id: "a", creado_en: dia(5), ppm_efectiva: 150, comprension_pct: 75 });
    expect(puntosDeEvolucion([s])).toEqual([
      {
        sesion_id: "a",
        dia: "2027-01-05",
        ppm_efectiva: 150,
        comprension_pct: 75,
        es_punto_de_partida: false,
      },
    ]);
  });

  it("ordena por fecha, de la más antigua a la más reciente, aunque lleguen desordenadas", () => {
    const a = sesion({ id: "a", creado_en: dia(3) });
    const b = sesion({ id: "b", creado_en: dia(1) });
    const c = sesion({ id: "c", creado_en: dia(2) });
    const d = sesion({ id: "d", creado_en: dia(2, "18:00:00") });
    expect(puntosDeEvolucion([a, b, c, d]).map((p) => p.sesion_id)).toEqual(["b", "c", "d", "a"]);
  });

  it("no modifica la lista de entrada", () => {
    const lista = [sesion({ id: "a", creado_en: dia(3) }), sesion({ id: "b", creado_en: dia(1) })];
    const copia = structuredClone(lista);
    puntosDeEvolucion(lista);
    expect(lista).toEqual(copia);
  });

  it("por defecto, las 8 más recientes", () => {
    const lista = Array.from({ length: 11 }, (_, i) =>
      sesion({ id: `x${i + 1}`, creado_en: dia(i + 1) }),
    );
    const ids = puntosDeEvolucion(lista.reverse()).map((p) => p.sesion_id);
    expect(ids).toEqual(["x4", "x5", "x6", "x7", "x8", "x9", "x10", "x11"]);
  });

  it("respeta n: las n más recientes; n mayor que las que hay, todas; n 0 o negativo, ninguna", () => {
    const lista = Array.from({ length: 5 }, (_, i) =>
      sesion({ id: `x${i + 1}`, creado_en: dia(i + 1) }),
    );
    expect(puntosDeEvolucion(lista, 3).map((p) => p.sesion_id)).toEqual(["x3", "x4", "x5"]);
    expect(puntosDeEvolucion(lista, 1).map((p) => p.sesion_id)).toEqual(["x5"]);
    expect(puntosDeEvolucion(lista, 20)).toHaveLength(5);
    expect(puntosDeEvolucion(lista, 0)).toEqual([]);
    expect(puntosDeEvolucion(lista, -2)).toEqual([]);
  });

  it("las no fiables y las automáticas quedan fuera; manual y libre, con y sin guía, entran", () => {
    const lista = [
      sesion({ id: "manual", creado_en: dia(1), modo: "manual", con_guia: true }),
      sesion({ id: "libre", creado_en: dia(2), modo: "libre", con_guia: false }),
      sesion({ id: "auto", creado_en: dia(3), modo: "automatico", ppm_configurada: 250 }),
      sesion({ id: "no-fiable", creado_en: dia(4), fiable: false }),
      sesion({ id: "auto-no-fiable", creado_en: dia(5), modo: "automatico", fiable: false }),
      sesion({ id: "sin-ppm", creado_en: dia(6), ppm: null, ppm_efectiva: null }),
    ];
    expect(puntosDeEvolucion(lista).map((p) => p.sesion_id)).toEqual(["manual", "libre"]);
  });

  it("el límite cuenta solo las que entran: 8 fiables aunque haya automáticas más recientes", () => {
    const fiables = Array.from({ length: 8 }, (_, i) =>
      sesion({ id: `f${i + 1}`, creado_en: dia(i + 1) }),
    );
    const automaticas = Array.from({ length: 4 }, (_, i) =>
      sesion({ id: `a${i + 1}`, creado_en: dia(20 + i), modo: "automatico" }),
    );
    const ids = puntosDeEvolucion([...automaticas, ...fiables]).map((p) => p.sesion_id);
    expect(ids).toEqual(["f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8"]);
  });

  it("la fecha es el día LOCAL: 01:00 UTC del 4 de enero es el 3 en Bolivia", () => {
    const s = sesion({ creado_en: "2027-01-04T01:00:00.000Z" });
    const t = sesion({ creado_en: "2027-01-04T04:30:00.000Z" });
    expect(puntosDeEvolucion([s, t]).map((p) => p.dia)).toEqual(["2027-01-03", "2027-01-04"]);
  });

  it("redondea la PPM efectiva al entero más cercano; la comprensión se copia", () => {
    const lista = [
      sesion({ id: "a", creado_en: dia(1), ppm_efectiva: 152.4, comprension_pct: 80 }),
      sesion({ id: "b", creado_en: dia(2), ppm_efectiva: 152.5, comprension_pct: 60 }),
      sesion({ id: "c", creado_en: dia(3), ppm_efectiva: 99.99, comprension_pct: 100 }),
      sesion({ id: "d", creado_en: dia(4), ppm_efectiva: 0, comprension_pct: 0 }),
    ];
    const p = puntosDeEvolucion(lista);
    expect(p.map((x) => x.ppm_efectiva)).toEqual([152, 153, 100, 0]);
    expect(p.map((x) => x.comprension_pct)).toEqual([80, 60, 100, 0]);
    for (const x of p) expect(Number.isInteger(x.ppm_efectiva)).toBe(true);
  });

  describe("punto de partida", () => {
    it("marca el test inicial y solo ese", () => {
      const lista = [
        test0({ id: "t", creado_en: dia(1) }),
        sesion({ id: "a", creado_en: dia(2) }),
        sesion({ id: "b", creado_en: dia(3) }),
      ];
      const p = puntosDeEvolucion(lista);
      expect(p.map((x) => [x.sesion_id, x.es_punto_de_partida])).toEqual([
        ["t", true],
        ["a", false],
        ["b", false],
      ]);
    });

    it("con dos tests iniciales, el punto de partida es el más reciente (como obtenerPuntoDePartida)", () => {
      const lista = [
        test0({ id: "t1", creado_en: dia(1) }),
        sesion({ id: "a", creado_en: dia(2) }),
        test0({ id: "t2", creado_en: dia(3) }),
      ];
      const marcados = puntosDeEvolucion(lista).filter((x) => x.es_punto_de_partida);
      expect(marcados.map((x) => x.sesion_id)).toEqual(["t2"]);
      // El test anterior sigue como una lectura más.
      expect(puntosDeEvolucion(lista).map((x) => x.sesion_id)).toEqual(["t1", "a", "t2"]);
    });

    it("un test con otro texto (el test final futuro) no es el punto de partida", () => {
      const lista = [
        test0({ id: "t", creado_en: dia(1) }),
        sesion({ id: "final", creado_en: dia(5), es_test: true, texto_id: "test-final" }),
      ];
      const p = puntosDeEvolucion(lista);
      expect(p.find((x) => x.sesion_id === "final")?.es_punto_de_partida).toBe(false);
      expect(p.find((x) => x.sesion_id === "t")?.es_punto_de_partida).toBe(true);
    });

    it("sin test inicial, ninguna barra se marca", () => {
      const lista = [sesion({ creado_en: dia(1) }), sesion({ creado_en: dia(2) })];
      expect(puntosDeEvolucion(lista).some((x) => x.es_punto_de_partida)).toBe(false);
    });

    it("si el test más reciente no es fiable, queda fuera y no se marca otro más antiguo", () => {
      const lista = [
        test0({ id: "t1", creado_en: dia(1) }),
        sesion({ id: "a", creado_en: dia(2) }),
        test0({ id: "t2", creado_en: dia(3), fiable: false }),
      ];
      const p = puntosDeEvolucion(lista);
      expect(p.map((x) => x.sesion_id)).toEqual(["t1", "a"]);
      expect(p.some((x) => x.es_punto_de_partida)).toBe(false);
    });

    it("si el test quedó fuera de las 8 últimas, no aparece y nada se marca", () => {
      const lista = [
        test0({ id: "t", creado_en: dia(1) }),
        ...Array.from({ length: 8 }, (_, i) => sesion({ id: `x${i}`, creado_en: dia(i + 2) })),
      ];
      const p = puntosDeEvolucion(lista);
      expect(p).toHaveLength(8);
      expect(p.map((x) => x.sesion_id)).not.toContain("t");
      expect(p.some((x) => x.es_punto_de_partida)).toBe(false);
    });
  });
});
