// @QA Bolt 019, historia 1: la función pura `perfilDeHabitos(respuestas)` (src/curso/habitos.ts).
// Escritas antes de implementar (D-31). Contrato (docs/bolts/019-habitos-y-meta.md, sección 4):
//   perfilDeHabitos(respuestas: Record<string, 0 | 1 | 2>): Habito[]   // de 0 a 2 hábitos
// - Las claves son los ids de PREGUNTAS_HABITOS («habito-1» a «habito-9»); el valor son los puntos
//   de la respuesta («Casi nunca» 0, «A veces» 1, «Seguido» 2).
// - Suma los puntos de cada hábito (regresiones tiene dos preguntas, así que llega hasta 4).
// - Devuelve los DOS con más puntos, de mayor a menor; los empates se ordenan por la posición en
//   HABITOS (el orden de la tabla de docs/contenido.md, sección 5). Los hábitos con 0 no salen.
// - Si NINGÚN hábito suma 2 o más, devuelve []. Si alguno suma 2 o más, el segundo puede tener 1.
// - Respuestas incompletas: cuenta lo que hay. Ids desconocidos: se ignoran. No cambia la entrada.
import { describe, expect, it } from "vitest";
import { HABITOS, type Habito, PREGUNTAS_HABITOS } from "../contenido/habitos";
import { perfilDeHabitos } from "../curso/habitos";

type Puntos = 0 | 1 | 2;

/** Respuestas: a cada pregunta de un hábito le da esos puntos; las demás, sin responder. */
function con(puntosPorHabito: Partial<Record<Habito, Puntos>>, resto?: Puntos) {
  const r: Record<string, Puntos> = {};
  for (const p of PREGUNTAS_HABITOS) {
    const v = puntosPorHabito[p.habito] ?? resto;
    if (v !== undefined) r[p.id] = v;
  }
  return r;
}

/** Respuestas por posición en PREGUNTAS_HABITOS. */
function porPosicion(puntos: Puntos[]) {
  const r: Record<string, Puntos> = {};
  PREGUNTAS_HABITOS.forEach((p, i) => {
    const v = puntos[i];
    if (v !== undefined) r[p.id] = v;
  });
  return r;
}

const ORDEN = HABITOS.map((h) => h.habito);

describe("perfilDeHabitos: casos básicos", () => {
  it("sin respuestas o todo «Casi nunca»: lista vacía", () => {
    expect(perfilDeHabitos({})).toEqual([]);
    expect(perfilDeHabitos(con({}, 0))).toEqual([]);
  });

  it("si ningún hábito llega a 2 puntos: lista vacía (la felicitación)", () => {
    // Todo «A veces» salvo regresiones en «Casi nunca»: cada hábito suma 1.
    expect(perfilDeHabitos(con({ regresiones: 0 }, 1))).toEqual([]);
    expect(perfilDeHabitos(con({ distraccion: 1, mismo_ritmo: 1 }, 0))).toEqual([]);
  });

  it("un solo hábito con puntos: devuelve solo ese", () => {
    expect(perfilDeHabitos(con({ vocalizacion: 2 }, 0))).toEqual(["vocalizacion"]);
  });

  it("los dos con más puntos, de mayor a menor", () => {
    // regresiones 4, distraccion 2, perder_renglon 1.
    expect(perfilDeHabitos(con({ regresiones: 2, distraccion: 2, perder_renglon: 1 }, 0))).toEqual([
      "regresiones",
      "distraccion",
    ]);
    // mismo_ritmo 2 está después en la lista, pero tiene más puntos que perder_renglon (1).
    expect(perfilDeHabitos(con({ perder_renglon: 1, mismo_ritmo: 2 }, 0))).toEqual([
      "mismo_ritmo",
      "perder_renglon",
    ]);
  });

  it("con un hábito en 2 o más, el segundo puede tener 1 punto", () => {
    expect(perfilDeHabitos(con({ olvidar_lo_leido: 2, palabras_dificiles: 1 }, 0))).toEqual([
      "olvidar_lo_leido",
      "palabras_dificiles",
    ]);
  });

  it("todo «A veces»: regresiones suma 2 (dos preguntas) y el segundo es el primero de la lista con 1", () => {
    expect(perfilDeHabitos(con({}, 1))).toEqual(["regresiones", ORDEN[0]]);
  });

  it("todo «Seguido»: regresiones (4) y luego el primero de la lista", () => {
    expect(perfilDeHabitos(con({}, 2))).toEqual(["regresiones", ORDEN[0]]);
  });

  it("los hábitos con 0 puntos nunca salen, aunque el otro tenga puntos", () => {
    const r = perfilDeHabitos(con({ palabra_a_palabra: 2 }, 0));
    expect(r).toEqual(["palabra_a_palabra"]);
  });

  it("devuelve como mucho dos hábitos, sin repetir, y todos de HABITOS", () => {
    for (const resto of [0, 1, 2] as const) {
      const r = perfilDeHabitos(con({}, resto));
      expect(r.length).toBeLessThanOrEqual(2);
      expect(new Set(r).size).toBe(r.length);
      for (const h of r) expect(ORDEN).toContain(h);
    }
  });
});

describe("perfilDeHabitos: desempate por el orden de HABITOS", () => {
  it("en cada par de hábitos empatados en 2, gana el que va antes en la lista", () => {
    for (let a = 0; a < ORDEN.length; a++)
      for (let b = a + 1; b < ORDEN.length; b++) {
        const ha = ORDEN[a] as Habito;
        const hb = ORDEN[b] as Habito;
        // Regresiones tiene dos preguntas: con «A veces» en las dos suma 2, igual que los demás.
        const puntos = (h: Habito): Puntos => (h === "regresiones" ? 1 : 2);
        const r = perfilDeHabitos(con({ [hb]: puntos(hb), [ha]: puntos(ha) }, 0));
        expect(r, `${ha} contra ${hb}`).toEqual([ha, hb]);
      }
  });

  it("tres empatados en el máximo: salen los dos primeros de la lista", () => {
    // Orden de la tabla: perder_renglon, distraccion, regresiones, palabra_a_palabra, vocalizacion…
    expect(perfilDeHabitos(con({ mismo_ritmo: 2, vocalizacion: 2, distraccion: 2 }, 0))).toEqual([
      "distraccion",
      "vocalizacion",
    ]);
  });

  it("empate en el segundo puesto: lo decide el orden", () => {
    expect(
      perfilDeHabitos(con({ regresiones: 2, mismo_ritmo: 1, palabra_a_palabra: 1 }, 0)),
    ).toEqual(["regresiones", "palabra_a_palabra"]);
  });

  it("el resultado no depende del orden de las claves de la entrada", () => {
    const r = con({ vocalizacion: 2, perder_renglon: 2, mismo_ritmo: 2 }, 1);
    const alReves = Object.fromEntries(Object.entries(r).reverse());
    expect(perfilDeHabitos(alReves)).toEqual(perfilDeHabitos(r));
  });
});

describe("perfilDeHabitos: entradas incompletas o raras", () => {
  it("respuestas incompletas: cuenta lo que hay", () => {
    const ultima = PREGUNTAS_HABITOS[PREGUNTAS_HABITOS.length - 1];
    if (!ultima) throw new Error("Faltan preguntas");
    expect(perfilDeHabitos({ [ultima.id]: 2 })).toEqual([ultima.habito]);
    // Solo una de las dos de regresiones, con «A veces»: 1 punto, no alcanza.
    const unaRegresion = PREGUNTAS_HABITOS.find((p) => p.habito === "regresiones");
    if (!unaRegresion) throw new Error("Falta regresiones");
    expect(perfilDeHabitos({ [unaRegresion.id]: 1 })).toEqual([]);
  });

  it("los ids desconocidos se ignoran", () => {
    expect(perfilDeHabitos({ "habito-99": 2, otra: 2, "": 2 })).toEqual([]);
    expect(perfilDeHabitos({ ...con({ distraccion: 2 }, 0), "habito-0": 2, x: 2 })).toEqual([
      "distraccion",
    ]);
  });

  it("es pura: no cambia la entrada y da lo mismo cada vez", () => {
    const r = porPosicion([2, 0, 1, 1, 2, 0, 0, 1, 0]);
    const copia = structuredClone(r);
    const a = perfilDeHabitos(r);
    const b = perfilDeHabitos(r);
    expect(a).toEqual(b);
    expect(r).toEqual(copia);
  });

  it("el escenario de las pruebas de navegador: distraccion y regresiones (empate en 2 con vocalizacion)", () => {
    // Lo mismo que se responde en e2e/habitos-y-meta.spec.ts.
    expect(perfilDeHabitos(porPosicion([0, 2, 1, 1, 0, 2, 0, 0, 1]))).toEqual([
      "distraccion",
      "regresiones",
    ]);
  });
});
