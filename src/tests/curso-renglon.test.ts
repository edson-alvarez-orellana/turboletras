// @QA Bolt 021, historia 1: las rondas de «Encuentra tu renglón» (J-1.2). Funciones puras de
// src/curso/renglon.ts. Escritas antes de implementar (D-31). Contrato (docs/bolts/021-renglon-y-
// papel.md, sección 4, y lo acordado con @Builder):
//   RONDAS_RENGLON = 8, PPM_RONDA_RENGLON = 200
//   limpiarPalabra(p): quita los signos del principio y del final («—No,» -> «No», «¿Qué» -> «Qué»).
//   rondasDeRenglon(renglones, cantidad, semilla):
//   - `cantidad` renglones distintos entre 0 y n-2 (nunca el último), en orden ascendente; si no
//     alcanzan, todos los posibles;
//   - la correcta es limpiarPalabra de la primera palabra del renglón siguiente;
//   - 2 distractoras: primeras palabras (limpias) de los renglones más cercanos al siguiente, en el
//     orden k+2, k, k+3, k-1, k+4, k-2...; se salta la que coincide con la correcta o con otra ya
//     elegida sin contar mayúsculas ni signos; si no hay 2, la ronda se descarta;
//   - las 3 opciones se mezclan con un generador sembrado: la misma semilla, el mismo resultado.
import { describe, expect, it } from "vitest";
import { TEXTOS } from "../contenido/textos";
import {
  limpiarPalabra,
  PPM_RONDA_RENGLON,
  RONDAS_RENGLON,
  type RondaRenglon,
  rondasDeRenglon,
} from "../curso/renglon";
import { agrupar } from "../motor/agrupar";
import { componerRenglones } from "../motor/renglones";
import type { PreferenciaLetra } from "../motor/tipos";

type Entrada = { primeraPalabra: string; parrafo: number };

/** Renglones de un solo párrafo con esas primeras palabras. */
const deUnParrafo = (palabras: string[]): Entrada[] =>
  palabras.map((primeraPalabra) => ({ primeraPalabra, parrafo: 0 }));

/** n renglones con primeras palabras distintas: «w0», «w1»... */
const distintas = (n: number, parrafo = (_i: number) => 0): Entrada[] =>
  Array.from({ length: n }, (_, i) => ({ primeraPalabra: `w${i}`, parrafo: parrafo(i) }));

const clave = (p: string) => limpiarPalabra(p).toLocaleLowerCase("es");

/** Todas las rondas posibles (pide más de las que caben). */
const todas = (r: Entrada[], semilla = 1) => rondasDeRenglon(r, r.length + 5, semilla);

const ronda = (rs: RondaRenglon[], k: number) => {
  const x = rs.find((r) => r.renglon === k);
  if (!x) throw new Error(`No hay ronda en el renglón ${k}`);
  return x;
};

/** Las distractoras de una ronda (sin orden). */
const distractorasDe = (r: RondaRenglon) => r.opciones.filter((_, i) => i !== r.correcta).sort();

/** Comprueba lo que toda ronda debe cumplir frente a sus renglones. */
function verRonda(r: RondaRenglon, renglones: Entrada[]) {
  expect(r.opciones).toHaveLength(3);
  expect(Number.isInteger(r.correcta)).toBe(true);
  expect(r.correcta).toBeGreaterThanOrEqual(0);
  expect(r.correcta).toBeLessThan(3);
  expect(r.renglon).toBeGreaterThanOrEqual(0);
  expect(r.renglon).toBeLessThanOrEqual(renglones.length - 2);
  const siguiente = renglones[r.renglon + 1] as Entrada;
  expect(r.opciones[r.correcta]).toBe(limpiarPalabra(siguiente.primeraPalabra));
  // Distintas entre sí y de la correcta, sin contar mayúsculas ni signos.
  expect(new Set(r.opciones.map(clave)).size).toBe(3);
  // Ninguna vacía y todas ya limpias.
  for (const o of r.opciones) {
    expect(o).not.toBe("");
    expect(limpiarPalabra(o)).toBe(o);
  }
  // Las distractoras son primeras palabras de otros renglones del texto.
  const primeras = renglones.map((x) => limpiarPalabra(x.primeraPalabra));
  for (const d of distractorasDe(r)) expect(primeras).toContain(d);
}

describe("constantes", () => {
  it("8 rondas a 200 PPM", () => {
    expect(RONDAS_RENGLON).toBe(8);
    expect(PPM_RONDA_RENGLON).toBe(200);
  });
});

describe("limpiarPalabra", () => {
  it.each([
    ["—No,", "No"],
    ["¿Qué", "Qué"],
    ["¡Hola!", "Hola"],
    ["«Río»,", "Río"],
    ["(sí).", "sí"],
    ["dijo—", "dijo"],
    ["ñandú...", "ñandú"],
    ["“Ayer”", "Ayer"],
    ["Pedro", "Pedro"],
  ])("«%s» da «%s»", (entrada, salida) => {
    expect(limpiarPalabra(entrada)).toBe(salida);
  });

  it("no toca los signos de adentro", () => {
    expect(limpiarPalabra("¿medio-día?")).toBe("medio-día");
  });

  it("una palabra que es solo signos queda vacía", () => {
    expect(limpiarPalabra("—")).toBe("");
    expect(limpiarPalabra("...")).toBe("");
  });
});

describe("rondasDeRenglon: qué renglones elige", () => {
  it("con renglones de sobra devuelve `cantidad` rondas distintas, en orden ascendente y nunca el último", () => {
    const r = distintas(30);
    for (let semilla = 1; semilla <= 25; semilla++) {
      const rs = rondasDeRenglon(r, 8, semilla);
      expect(rs).toHaveLength(8);
      const ks = rs.map((x) => x.renglon);
      expect(new Set(ks).size).toBe(8);
      expect([...ks].sort((a, b) => a - b)).toEqual(ks);
      expect(ks).not.toContain(29);
      for (const x of rs) verRonda(x, r);
    }
  });

  it("con menos candidatos que `cantidad` devuelve todos los posibles (0 a n-2)", () => {
    const r = distintas(6);
    const rs = rondasDeRenglon(r, 8, 7);
    expect(rs.map((x) => x.renglon)).toEqual([0, 1, 2, 3, 4]);
    for (const x of rs) verRonda(x, r);
  });

  it("con exactamente n-1 candidatos y cantidad n-1 los usa todos", () => {
    const r = distintas(9);
    expect(rondasDeRenglon(r, 8, 3).map((x) => x.renglon)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it("cantidad 0 no da rondas", () => {
    expect(rondasDeRenglon(distintas(20), 0, 1)).toEqual([]);
  });

  it("sin renglones, con uno solo o con dos (no hay 2 distractoras) no da rondas", () => {
    expect(rondasDeRenglon([], 8, 1)).toEqual([]);
    expect(rondasDeRenglon(distintas(1), 8, 1)).toEqual([]);
    expect(rondasDeRenglon(distintas(2), 8, 1)).toEqual([]);
  });

  it("con tres renglones: dos rondas, y la del renglón 1 usa los renglones 1 y 0 como distractoras", () => {
    const r = deUnParrafo(["Uno", "Dos", "Tres"]);
    const rs = todas(r);
    expect(rs.map((x) => x.renglon)).toEqual([0, 1]);
    expect(distractorasDe(ronda(rs, 0))).toEqual(["Tres", "Uno"]);
    expect(distractorasDe(ronda(rs, 1))).toEqual(["Dos", "Uno"]);
  });

  it("un texto de un solo párrafo funciona igual", () => {
    const r = distintas(12);
    const rs = rondasDeRenglon(r, 8, 11);
    expect(rs).toHaveLength(8);
    for (const x of rs) verRonda(x, r);
  });

  it("el salto entre párrafos vale: el último renglón de un párrafo puede ser una ronda", () => {
    // Párrafo 0: renglones 0 a 3; párrafo 1: 4 a 7.
    const r = distintas(8, (i) => (i < 4 ? 0 : 1));
    const rs = todas(r);
    expect(rs.map((x) => x.renglon)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(ronda(rs, 3).opciones[ronda(rs, 3).correcta]).toBe("w4");
  });
});

describe("rondasDeRenglon: la correcta y las distractoras", () => {
  it("la correcta es la primera palabra del renglón siguiente, sin signos", () => {
    const r = deUnParrafo(["Era", "—No,", "¿Qué", "«Luna»", "¡Mira!", "Fin"]);
    const rs = todas(r);
    const correctas = rs.map((x) => x.opciones[x.correcta]);
    expect(correctas).toEqual(["No", "Qué", "Luna", "Mira", "Fin"]);
  });

  it("las distractoras salen en orden de cercanía al renglón siguiente: k+2 y k", () => {
    const r = distintas(10);
    const rs = todas(r);
    expect(distractorasDe(ronda(rs, 4))).toEqual(["w4", "w6"]);
    // En el primer renglón: k+2 y k (el 2 y el 0).
    expect(distractorasDe(ronda(rs, 0))).toEqual(["w0", "w2"]);
    // En el penúltimo (k = 8, siguiente 9): k+2 no existe, siguen k y k-1.
    expect(distractorasDe(ronda(rs, 8))).toEqual(["w7", "w8"]);
  });

  it("descarta la que coincide con la correcta sin contar mayúsculas ni signos y sigue con k+3", () => {
    // k = 4: correcta «Sol» (renglón 5); el renglón 6 es «—sol,» (la misma), toca k (4) y k+3 (7).
    const r = deUnParrafo(["a", "b", "c", "d", "e", "Sol", "—sol,", "h", "i", "j"]);
    const x = ronda(todas(r), 4);
    expect(x.opciones[x.correcta]).toBe("Sol");
    expect(distractorasDe(x)).toEqual(["e", "h"]);
  });

  it("descarta la que coincide con otra ya elegida y sigue con la próxima más cercana", () => {
    // k = 4, siguiente 5 («f»): k+2 = 6 «Casa», k = 4 «CASA.» (repetida), k+3 = 7 «h».
    const r = deUnParrafo(["a", "b", "c", "d", "CASA.", "f", "Casa", "h", "i", "j"]);
    const x = ronda(todas(r), 4);
    expect(distractorasDe(x)).toEqual(["Casa", "h"]);
  });

  it("después de k+3 viene k-1", () => {
    // k = 4, siguiente 5 («f»): 6 y 4 repiten la correcta, 7 sirve, luego 3 («d»).
    const r = deUnParrafo(["a", "b", "c", "d", "F", "f", "f!", "h", "i", "j"]);
    const x = ronda(todas(r), 4);
    expect(distractorasDe(x)).toEqual(["d", "h"]);
  });

  it("si no hay dos distractoras distintas, la ronda se descarta (y no se inventan palabras)", () => {
    expect(todas(deUnParrafo(["El", "el", "EL,", "—el", "¿el?"]))).toEqual([]);
    // Solo dos palabras distintas en todo el texto: ninguna ronda tiene 3 opciones distintas.
    expect(todas(deUnParrafo(["sí", "no", "Sí", "No", "sí"]))).toEqual([]);
  });

  it("las rondas descartadas se reemplazan por otras si hay renglones de sobra", () => {
    // Los renglones 0 a 3 repiten la misma palabra; desde el 4, todas distintas.
    const r = deUnParrafo([
      "la",
      "La",
      "la,",
      "—la",
      ...Array.from({ length: 16 }, (_, i) => `p${i}`),
    ]);
    for (let semilla = 1; semilla <= 10; semilla++) {
      const rs = rondasDeRenglon(r, 8, semilla);
      expect(rs).toHaveLength(8);
      for (const x of rs) verRonda(x, r);
    }
  });
});

describe("rondasDeRenglon: la mezcla", () => {
  it("con la misma semilla, el mismo resultado", () => {
    const r = distintas(40);
    for (const semilla of [1, 2, 3, 99, 123_456]) {
      const a = rondasDeRenglon(r, 8, semilla);
      const b = rondasDeRenglon(r, 8, semilla);
      expect(b).toEqual(a);
    }
  });

  it("no cambia la entrada", () => {
    const r = distintas(20);
    const copia = structuredClone(r);
    rondasDeRenglon(r, 8, 5);
    expect(r).toEqual(copia);
  });

  it("semillas distintas dan rondas distintas (no siempre las mismas)", () => {
    const r = distintas(40);
    const vistos = new Set<string>();
    for (let semilla = 1; semilla <= 20; semilla++)
      vistos.add(JSON.stringify(rondasDeRenglon(r, 8, semilla)));
    expect(vistos.size).toBeGreaterThan(10);
  });

  it("la posición de la correcta se reparte entre las tres (no delata)", () => {
    const r = distintas(40);
    const cuenta = [0, 0, 0];
    for (let semilla = 1; semilla <= 200; semilla++)
      for (const x of rondasDeRenglon(r, 8, semilla))
        cuenta[x.correcta] = (cuenta[x.correcta] ?? 0) + 1;
    const total = cuenta.reduce((s, c) => s + c, 0);
    expect(total).toBe(1600);
    // Cada posición, cerca de un tercio (entre 25 % y 42 %).
    for (const c of cuenta) {
      expect(c / total).toBeGreaterThan(0.25);
      expect(c / total).toBeLessThan(0.42);
    }
  });

  it("los renglones elegidos se reparten por todo el texto (no siempre los primeros)", () => {
    const r = distintas(40);
    const usados = new Set<number>();
    for (let semilla = 1; semilla <= 30; semilla++)
      for (const x of rondasDeRenglon(r, 8, semilla)) usados.add(x.renglon);
    expect(usados.size).toBeGreaterThan(30);
    expect(Math.max(...usados)).toBeGreaterThan(30);
  });
});

describe("rondasDeRenglon con los textos de práctica", () => {
  const letras: PreferenciaLetra[] = ["pequena", "normal", "grande"];
  for (const id of ["practica-1", "practica-2", "practica-3"])
    for (const letra of letras)
      it(`${id} con letra ${letra}: 8 rondas válidas con las semillas 1 a 6`, () => {
        const t = TEXTOS.find((x) => x.id === id);
        if (!t) throw new Error(`Falta ${id}`);
        const grupos = agrupar(t.parrafos, 2);
        const renglones: Entrada[] = componerRenglones(grupos, 2, letra).map((rg) => {
          const g = grupos[rg.grupos[0] as number];
          if (!g) throw new Error("Renglón sin grupos");
          return { primeraPalabra: g.palabras[0] as string, parrafo: g.parrafo };
        });
        for (let semilla = 1; semilla <= 6; semilla++) {
          const rs = rondasDeRenglon(renglones, RONDAS_RENGLON, semilla);
          expect(rs).toHaveLength(RONDAS_RENGLON);
          for (const x of rs) verRonda(x, renglones);
        }
      });
});
