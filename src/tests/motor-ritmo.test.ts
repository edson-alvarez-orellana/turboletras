// @QA Bolt 016, historia 1: ritmo del modo automático (motor-lector.md, 2.5 y 3). Función pura que
// reparte el tiempo del texto entre los grupos. Escritas antes de implementar (D-31).
//
// Fórmula fijada (plan del Bolt 016, sección 4, aprobada por Edson):
//   pesoMedio = media de `peso` de los grupos
//   base_i    = 0,5 + 0,5 × (peso_i ÷ pesoMedio)
//   extra_i   = 0,50 si el grupo es finDeParrafo; si no, 0,25 si es finDeOracion; si no, 0
//               (no se suman las dos); más 0,10 si el grupo es el último de su renglón y ese renglón
//               no es el último de su párrafo (barrido de retorno; el fin de párrafo ya tiene lo suyo)
//   crudo_i   = base_i × (1 + extra_i)
//   t_i       = crudo_i ÷ Σcrudo × (palabras ÷ ppm × 60 000), con palabras = Σ palabras.length
//
// Tolerancia: la suma va con ±1 ms y cada grupo con ±1 ms respecto de la fórmula, para que la
// implementación pueda redondear a milisegundos enteros (repartiendo el resto) si quiere.
import { describe, expect, it } from "vitest";
import { TEXTO_DE_PRUEBA } from "../features/lector/textoDePrueba";
import { agrupar } from "../motor/agrupar";
import { componerRenglones } from "../motor/renglones";
import { PASO_PPM, PPM_INICIAL, PPM_MAXIMA, PPM_MINIMA, tiemposDelTexto } from "../motor/ritmo";
import type { Grupo, PreferenciaLetra, Renglon, Salto } from "../motor/tipos";

const SALTOS: Salto[] = [2, 3, 4];
const LETRAS: PreferenciaLetra[] = ["pequena", "normal", "grande"];
const VELOCIDADES = [PPM_MINIMA, PPM_INICIAL, PPM_MAXIMA];

const palabrasDe = (grupos: Grupo[]) => grupos.reduce((s, g) => s + g.palabras.length, 0);
const totalEsperado = (grupos: Grupo[], ppm: number) => (palabrasDe(grupos) / ppm) * 60_000;
const suma = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

/** La fórmula del plan, escrita aparte para comparar (referencia de la prueba). */
function referencia(grupos: Grupo[], renglones: Renglon[], ppm: number): number[] {
  const pesoMedio = suma(grupos.map((g) => g.peso)) / grupos.length;
  // Último grupo de cada renglón que no es el último renglón de su párrafo.
  const conRetorno = new Set<number>();
  renglones.forEach((r, k) => {
    const ultimo = r.grupos[r.grupos.length - 1] as number;
    const siguiente = renglones[k + 1];
    const parrafo = grupos[ultimo]?.parrafo;
    const otroRenglonDelParrafo =
      siguiente !== undefined && grupos[siguiente.grupos[0] as number]?.parrafo === parrafo;
    if (otroRenglonDelParrafo) conRetorno.add(ultimo);
  });
  const crudos = grupos.map((g) => {
    const base = 0.5 + 0.5 * (g.peso / pesoMedio);
    let extra = g.finDeParrafo ? 0.5 : g.finDeOracion ? 0.25 : 0;
    if (conRetorno.has(g.indice)) extra += 0.1;
    return base * (1 + extra);
  });
  const total = suma(crudos);
  return crudos.map((c) => (c / total) * totalEsperado(grupos, ppm));
}

/** Un grupo hecho a mano (los campos que no importan van con valores neutros). */
function grupo(
  indice: number,
  peso: number,
  opciones: Partial<Pick<Grupo, "parrafo" | "finDeOracion" | "finDeParrafo">> & {
    palabras?: number;
  } = {},
): Grupo {
  const n = opciones.palabras ?? 2;
  const palabras = Array.from({ length: n }, (_, k) => `p${indice}_${k}`);
  return {
    indice,
    palabras,
    texto: palabras.join(" "),
    peso,
    parrafo: opciones.parrafo ?? 0,
    finDeOracion: opciones.finDeOracion ?? false,
    finDeParrafo: opciones.finDeParrafo ?? false,
    fronteraBlanda: false,
  };
}

function renglon(grupos: Grupo[], indices: number[]): Renglon {
  const texto = indices.map((i) => grupos[i]?.texto ?? "").join(" ");
  return { grupos: indices, texto, largo: texto.length };
}

function esperarCercanos(obtenidos: number[], esperados: number[], etiqueta: string) {
  expect(obtenidos.length, `${etiqueta}: un tiempo por grupo`).toBe(esperados.length);
  obtenidos.forEach((t, i) => {
    expect(Math.abs(t - (esperados[i] as number)), `${etiqueta}: grupo ${i}`).toBeLessThanOrEqual(
      1,
    );
  });
}

describe("constantes de velocidad", () => {
  it("de 100 a 500 PPM, de 25 en 25, empezando en 200", () => {
    expect(PPM_MINIMA).toBe(100);
    expect(PPM_MAXIMA).toBe(500);
    expect(PASO_PPM).toBe(25);
    expect(PPM_INICIAL).toBe(200);
    // 200 es un paso válido dentro del rango.
    expect((PPM_INICIAL - PPM_MINIMA) % PASO_PPM).toBe(0);
    expect((PPM_MAXIMA - PPM_MINIMA) % PASO_PPM).toBe(0);
  });
});

describe("tiemposDelTexto con el texto de prueba", () => {
  for (const salto of SALTOS) {
    for (const letra of LETRAS) {
      for (const ppm of VELOCIDADES) {
        it(`salto ${salto}, letra ${letra}, ${ppm} PPM: suma exacta, fórmula del plan y sin ceros`, () => {
          const grupos = agrupar(TEXTO_DE_PRUEBA, salto);
          const renglones = componerRenglones(grupos, salto, letra);
          const tiempos = tiemposDelTexto(grupos, renglones, ppm);
          const etiqueta = `salto ${salto}, ${letra}, ${ppm} PPM`;

          expect(tiempos).toHaveLength(grupos.length);
          for (const t of tiempos) {
            expect(Number.isFinite(t), etiqueta).toBe(true);
            expect(t, etiqueta).toBeGreaterThan(0);
          }
          expect(
            Math.abs(suma(tiempos) - totalEsperado(grupos, ppm)),
            etiqueta,
          ).toBeLessThanOrEqual(1);
          esperarCercanos(tiempos, referencia(grupos, renglones, ppm), etiqueta);
        });
      }
    }
  }

  it("a 200 PPM el total es palabras ÷ 200 × 60 000 ms (el promedio sigue siendo honesto)", () => {
    const grupos = agrupar(TEXTO_DE_PRUEBA, 2);
    const renglones = componerRenglones(grupos, 2, "normal");
    const palabras = TEXTO_DE_PRUEBA.join(" ").split(/\s+/u).filter(Boolean).length;
    expect(palabrasDe(grupos)).toBe(palabras);
    const tiempos = tiemposDelTexto(grupos, renglones, 200);
    expect(Math.abs(suma(tiempos) - (palabras / 200) * 60_000)).toBeLessThanOrEqual(1);
  });

  it("a 100 PPM cada grupo dura cinco veces lo que a 500 PPM", () => {
    const grupos = agrupar(TEXTO_DE_PRUEBA, 3);
    const renglones = componerRenglones(grupos, 3, "normal");
    const lentos = tiemposDelTexto(grupos, renglones, 100);
    const rapidos = tiemposDelTexto(grupos, renglones, 500);
    lentos.forEach((t, i) => {
      expect(Math.abs(t - 5 * (rapidos[i] as number))).toBeLessThanOrEqual(6);
    });
  });

  it("el último grupo del texto (fin de párrafo) dura más que la base de su peso", () => {
    const grupos = agrupar(TEXTO_DE_PRUEBA, 2);
    const renglones = componerRenglones(grupos, 2, "normal");
    const tiempos = tiemposDelTexto(grupos, renglones, 200);
    const ultimo = grupos[grupos.length - 1] as Grupo;
    expect(ultimo.finDeParrafo).toBe(true);
    expect(tiempos[tiempos.length - 1]).toBeGreaterThan(0);
    // Un grupo del medio con el mismo peso, sin pausa extra, dura menos.
    const igual = grupos.findIndex(
      (g, i) =>
        g.peso === ultimo.peso &&
        !g.finDeOracion &&
        !g.finDeParrafo &&
        !renglones.some((r) => r.grupos[r.grupos.length - 1] === i),
    );
    if (igual >= 0)
      expect(tiempos[tiempos.length - 1] as number).toBeGreaterThan(tiempos[igual] as number);
  });

  it("es pura: no cambia los grupos ni los renglones y repite el mismo resultado", () => {
    const grupos = agrupar(TEXTO_DE_PRUEBA, 2);
    const renglones = componerRenglones(grupos, 2, "grande");
    const copiaG = structuredClone(grupos);
    const copiaR = structuredClone(renglones);
    const a = tiemposDelTexto(grupos, renglones, 275);
    const b = tiemposDelTexto(grupos, renglones, 275);
    expect(a).toEqual(b);
    expect(grupos).toEqual(copiaG);
    expect(renglones).toEqual(copiaR);
  });
});

describe("tiemposDelTexto con grupos hechos a mano", () => {
  // Un párrafo de un solo renglón: ningún grupo tiene barrido de retorno salvo que se diga.
  it("con el mismo contexto, un grupo más pesado dura más, en la proporción de su base", () => {
    const g = [grupo(0, 1), grupo(1, 3), grupo(2, 2), grupo(3, 2, { finDeParrafo: true })];
    const r = [renglon(g, [0, 1, 2, 3])];
    const t = tiemposDelTexto(g, r, 100);
    // pesoMedio = 2: base 0,75 y 1,25.
    expect(t[1] as number).toBeGreaterThan(t[0] as number);
    expect((t[1] as number) / (t[0] as number)).toBeCloseTo(1.25 / 0.75, 2);
    esperarCercanos(t, referencia(g, r, 100), "pesos");
  });

  it("el último grupo de una oración tiene un 25 % más que uno igual sin pausa", () => {
    const g = [
      grupo(0, 2),
      grupo(1, 2, { finDeOracion: true }),
      grupo(2, 2),
      grupo(3, 2, { finDeOracion: true, finDeParrafo: true }),
    ];
    const r = [renglon(g, [0, 1, 2, 3])];
    const t = tiemposDelTexto(g, r, 100);
    expect((t[1] as number) / (t[0] as number)).toBeCloseTo(1.25, 2);
    esperarCercanos(t, referencia(g, r, 100), "oración");
  });

  it("el de un párrafo tiene un 50 % más, sin sumarle el 25 % de la oración", () => {
    const g = [
      grupo(0, 2),
      grupo(1, 2, { finDeOracion: true, finDeParrafo: true }),
      grupo(2, 2, { parrafo: 1 }),
      grupo(3, 2, { parrafo: 1, finDeParrafo: true }),
    ];
    const r = [renglon(g, [0, 1]), renglon(g, [2, 3])];
    const t = tiemposDelTexto(g, r, 100);
    // Fin de oración y de párrafo a la vez: 1,5 (no 1,875).
    expect((t[1] as number) / (t[0] as number)).toBeCloseTo(1.5, 2);
    // Fin de párrafo sin punto (raro, pero posible): también 1,5.
    expect((t[3] as number) / (t[2] as number)).toBeCloseTo(1.5, 2);
    esperarCercanos(t, referencia(g, r, 100), "párrafo");
  });

  it("el último de un renglón tiene un 10 % más; con fin de oración, 35 %", () => {
    const g = [
      grupo(0, 2),
      grupo(1, 2), // último del renglón 1
      grupo(2, 2),
      grupo(3, 2, { finDeOracion: true }), // último del renglón 2, fin de oración
      grupo(4, 2),
      grupo(5, 2, { finDeOracion: true, finDeParrafo: true }), // último renglón del párrafo
    ];
    const r = [renglon(g, [0, 1]), renglon(g, [2, 3]), renglon(g, [4, 5])];
    const t = tiemposDelTexto(g, r, 100);
    expect((t[1] as number) / (t[0] as number)).toBeCloseTo(1.1, 2);
    expect((t[3] as number) / (t[2] as number)).toBeCloseTo(1.35, 2);
    // El fin de párrafo, aunque cierre renglón, no suma el 10 %.
    expect((t[5] as number) / (t[4] as number)).toBeCloseTo(1.5, 2);
    esperarCercanos(t, referencia(g, r, 100), "renglón");
  });

  it("el último renglón de un párrafo que no es el último del texto no suma el 10 %", () => {
    const g = [
      grupo(0, 2),
      grupo(1, 2, { finDeOracion: true, finDeParrafo: true }),
      grupo(2, 2, { parrafo: 1 }),
      grupo(3, 2, { parrafo: 1, finDeOracion: true, finDeParrafo: true }),
    ];
    const r = [renglon(g, [0, 1]), renglon(g, [2, 3])];
    const t = tiemposDelTexto(g, r, 100);
    expect(t[1] as number).toBeCloseTo(t[3] as number, 0);
  });

  it("un texto de un solo grupo dura exactamente palabras ÷ PPM × 60 000 ms", () => {
    for (const ppm of [PPM_MINIMA, PPM_INICIAL, PPM_MAXIMA]) {
      // Una sola palabra (caso borde: último grupo de una sola palabra).
      const uno = [grupo(0, 1, { palabras: 1, finDeOracion: true, finDeParrafo: true })];
      const t1 = tiemposDelTexto(uno, [renglon(uno, [0])], ppm);
      expect(t1).toHaveLength(1);
      expect(Math.abs((t1[0] as number) - 60_000 / ppm)).toBeLessThanOrEqual(1);
      // Tres palabras.
      const tres = [grupo(0, 2.5, { palabras: 3, finDeParrafo: true })];
      const t3 = tiemposDelTexto(tres, [renglon(tres, [0])], ppm);
      expect(Math.abs((t3[0] as number) - (3 * 60_000) / ppm)).toBeLessThanOrEqual(1);
    }
  });

  it("un último grupo de una sola palabra, liviano, nunca dura cero", () => {
    const g = [
      grupo(0, 4, { palabras: 3 }),
      grupo(1, 4, { palabras: 3 }),
      grupo(2, 0.5, { palabras: 1, finDeOracion: true, finDeParrafo: true }),
    ];
    const r = [renglon(g, [0, 1]), renglon(g, [2])];
    for (const ppm of [PPM_MINIMA, PPM_MAXIMA]) {
      const t = tiemposDelTexto(g, r, ppm);
      for (const x of t) expect(x).toBeGreaterThan(0);
      expect(Math.abs(suma(t) - (7 / ppm) * 60_000)).toBeLessThanOrEqual(1);
      esperarCercanos(t, referencia(g, r, ppm), `${ppm} PPM`);
    }
  });
});
