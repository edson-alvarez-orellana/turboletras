// @QA Bolt 020, historia 2: qué tan parejo fue el ritmo en el avance manual. Función pura
// `regularidadDelRitmo` de src/motor/ritmo.ts. Escritas antes de implementar (D-31).
//
// Contrato acordado con @Builder:
//   type Regularidad = "parejo" | "algo_irregular" | "irregular"
//   REGULARIDAD_PAREJO = 0.35, REGULARIDAD_ALGO = 0.6, MINIMO_INTERVALOS = 10
//   regularidadDelRitmo(intervalosMs, pesos):
//   - intervalosMs[i] = tiempo que el punto estuvo en el grupo i; pesos[i] = peso visual del grupo i;
//   - se ignora el índice 0 y todo intervalo que no sea un número finito > 0 (una pausa va como NaN);
//   - se ignoran también los pesos que no sean > 0;
//   - cada intervalo válido se divide por su peso y se calcula el coeficiente de variación con la
//     desviación estándar POBLACIONAL (divide por n);
//   - con menos de 10 válidos: null; CV <= 0,35 «parejo»; <= 0,6 «algo_irregular»; si no,
//     «irregular».
import { describe, expect, it } from "vitest";
import {
  MINIMO_INTERVALOS,
  REGULARIDAD_ALGO,
  REGULARIDAD_PAREJO,
  type Regularidad,
  regularidadDelRitmo,
} from "../motor/ritmo";

/** Coeficiente de variación de referencia (desviación poblacional), escrito aparte. */
function cv(xs: number[]): number {
  const media = xs.reduce((s, x) => s + x, 0) / xs.length;
  const varianza = xs.reduce((s, x) => s + (x - media) ** 2, 0) / xs.length;
  return Math.sqrt(varianza) / media;
}

/** Intervalos de n grupos (más el 0, que se ignora), todos con peso 1. */
function conPeso1(normalizados: number[]): { intervalos: number[]; pesos: number[] } {
  return {
    intervalos: [99_999, ...normalizados],
    pesos: [1, ...normalizados.map(() => 1)],
  };
}

/**
 * Diez valores enteros con media 1000 y CV exactamente `d / 1000` (desviación poblacional): cinco
 * en 1000 - d y cinco en 1000 + d. Con enteros, los bordes no dependen del redondeo.
 */
const conDesvio = (d: number) => [
  ...Array.from({ length: 5 }, () => 1000 - d),
  ...Array.from({ length: 5 }, () => 1000 + d),
];

const clasificar = (normalizados: number[]): Regularidad | null => {
  const { intervalos, pesos } = conPeso1(normalizados);
  return regularidadDelRitmo(intervalos, pesos);
};

describe("constantes (iniciales, para calibrar en el piloto)", () => {
  it("umbrales 0,35 y 0,6, y un mínimo de 10 intervalos válidos", () => {
    expect(REGULARIDAD_PAREJO).toBe(0.35);
    expect(REGULARIDAD_ALGO).toBe(0.6);
    expect(MINIMO_INTERVALOS).toBe(10);
  });
});

describe("regularidadDelRitmo: clasificación", () => {
  it("todos iguales (CV 0): parejo", () => {
    expect(clasificar(Array.from({ length: 12 }, () => 800))).toBe("parejo");
  });

  it("la referencia de la prueba da el CV pedido (control de la ayuda)", () => {
    expect(cv(conDesvio(350))).toBeCloseTo(0.35, 10);
    expect(cv(conDesvio(600))).toBeCloseTo(0.6, 10);
  });

  it("borde de parejo: 0,35 es parejo; un poco más es algo irregular", () => {
    expect(clasificar(conDesvio(350))).toBe("parejo");
    expect(clasificar(conDesvio(351))).toBe("algo_irregular");
    expect(clasificar(conDesvio(340))).toBe("parejo");
  });

  it("borde de algo irregular: 0,6 es algo irregular; un poco más es irregular", () => {
    expect(clasificar(conDesvio(600))).toBe("algo_irregular");
    expect(clasificar(conDesvio(601))).toBe("irregular");
    expect(clasificar(conDesvio(450))).toBe("algo_irregular");
  });

  it("muy disparejo: irregular", () => {
    expect(clasificar(conDesvio(900))).toBe("irregular");
    expect(clasificar([100, 3000, 100, 3000, 100, 3000, 100, 3000, 100, 3000, 100])).toBe(
      "irregular",
    );
  });

  it("no depende de la escala: el mismo ritmo en ms o multiplicado por 10 da lo mismo", () => {
    const base = [500, 700, 600, 650, 550, 620, 580, 700, 500, 640, 610];
    const r = clasificar(base);
    expect(r).toBe(clasificar(base.map((x) => x * 10)));
    expect(r).toBe(cv(base) <= 0.35 ? "parejo" : cv(base) <= 0.6 ? "algo_irregular" : "irregular");
  });

  it("usa la desviación POBLACIONAL (con la muestral, este caso cruzaría el borde)", () => {
    // Diez valores con CV poblacional 0,34: con n - 1 sería 0,34 × √(10/9) ≈ 0,358 > 0,35.
    expect(clasificar(conDesvio(340))).toBe("parejo");
    // Y 0,58 poblacional (≈ 0,611 muestral) sigue siendo algo irregular.
    expect(clasificar(conDesvio(580))).toBe("algo_irregular");
  });
});

describe("regularidadDelRitmo: normaliza por el peso de cada grupo", () => {
  it("grupos más pesados que tardan proporcionalmente más: parejo", () => {
    const pesos = [3, 1, 2, 4, 1, 3, 2, 5, 1, 2, 4, 3];
    const intervalos = pesos.map((p) => p * 300);
    intervalos[0] = 12_345; // el primero se ignora
    expect(regularidadDelRitmo(intervalos, pesos)).toBe("parejo");
  });

  it("el mismo tiempo en grupos de pesos muy distintos: no es parejo", () => {
    const pesos = [1, 1, 4, 1, 4, 1, 4, 1, 4, 1, 4, 1];
    const intervalos = pesos.map(() => 600);
    // Normalizados: 600 y 150 alternados -> CV 0,6 aprox. (más que parejo).
    const r = regularidadDelRitmo(intervalos, pesos);
    expect(r).not.toBe("parejo");
    expect(r).not.toBeNull();
  });

  it("coincide con la referencia (intervalo ÷ peso, CV poblacional)", () => {
    const pesos = [2, 1.5, 2, 3, 1, 2.5, 2, 1, 3, 2, 1.5, 2, 2.5];
    const intervalos = [50, 400, 700, 900, 250, 800, 500, 400, 1300, 600, 300, 800, 700];
    const normalizados = intervalos.slice(1).map((x, i) => x / (pesos[i + 1] as number));
    const c = cv(normalizados);
    const esperado: Regularidad =
      c <= REGULARIDAD_PAREJO ? "parejo" : c <= REGULARIDAD_ALGO ? "algo_irregular" : "irregular";
    expect(regularidadDelRitmo(intervalos, pesos)).toBe(esperado);
  });
});

describe("regularidadDelRitmo: qué intervalos cuentan", () => {
  it("ignora el índice 0 aunque sea enorme (el primer grupo incluye arrancar)", () => {
    const iguales = Array.from({ length: 10 }, () => 700);
    expect(
      regularidadDelRitmo(
        [60_000, ...iguales],
        Array.from({ length: 11 }, () => 1),
      ),
    ).toBe("parejo");
  });

  it("ignora las pausas (NaN) y los no válidos: 0, negativos, Infinity", () => {
    const intervalos = [
      1,
      700,
      Number.NaN,
      700,
      0,
      700,
      -500,
      700,
      Number.POSITIVE_INFINITY,
      700,
      700,
      700,
      700,
      700,
      700,
    ];
    const pesos = intervalos.map(() => 1);
    // Válidos: los diez 700 -> parejo, aunque los inválidos, de contar, lo desordenarían.
    expect(regularidadDelRitmo(intervalos, pesos)).toBe("parejo");
  });

  it("ignora los grupos con peso 0, negativo o no válido (sin dividir por cero)", () => {
    const intervalos = [1, ...Array.from({ length: 10 }, () => 500), 9_000, 9_000, 9_000, 9_000];
    const pesos = [1, ...Array.from({ length: 10 }, () => 1), 0, -1, Number.NaN, Number.NaN];
    expect(regularidadDelRitmo(intervalos, pesos)).toBe("parejo");
  });

  it("si faltan pesos (lista más corta), esos intervalos no cuentan", () => {
    const intervalos = [1, ...Array.from({ length: 10 }, () => 500), 9_000, 9_000];
    const pesos = [1, ...Array.from({ length: 10 }, () => 1)];
    expect(regularidadDelRitmo(intervalos, pesos)).toBe("parejo");
  });

  it("con 10 válidos ya clasifica; con 9 devuelve null", () => {
    const diez = Array.from({ length: 10 }, () => 600);
    expect(regularidadDelRitmo([1, ...diez], [1, ...diez.map(() => 1)])).toBe("parejo");
    const nueve = diez.slice(1);
    expect(regularidadDelRitmo([1, ...nueve], [1, ...nueve.map(() => 1)])).toBeNull();
  });

  it("los ignorados no suman para el mínimo: 9 válidos y muchas pausas es null", () => {
    const intervalos = [1, ...Array.from({ length: 9 }, () => 600), Number.NaN, 0, Number.NaN];
    expect(
      regularidadDelRitmo(
        intervalos,
        intervalos.map(() => 1),
      ),
    ).toBeNull();
    // El índice 0 tampoco suma: once valores, pero el primero no cuenta.
    const once = Array.from({ length: 10 }, () => 600);
    expect(
      regularidadDelRitmo(
        once,
        once.map(() => 1),
      ),
    ).toBeNull();
  });

  it("listas vacías o de un solo valor: null sin lanzar", () => {
    expect(regularidadDelRitmo([], [])).toBeNull();
    expect(regularidadDelRitmo([500], [1])).toBeNull();
    expect(regularidadDelRitmo([Number.NaN, Number.NaN], [0, 0])).toBeNull();
  });

  it("es pura: no modifica las listas y da lo mismo al repetirse", () => {
    const intervalos = [1, 500, 600, 700, 800, 900, 500, 600, 700, 800, 900, Number.NaN];
    const pesos = [1, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1];
    const copiaI = [...intervalos];
    const copiaP = [...pesos];
    const a = regularidadDelRitmo(intervalos, pesos);
    const b = regularidadDelRitmo(intervalos, pesos);
    expect(a).toBe(b);
    expect(intervalos).toEqual(copiaI);
    expect(pesos).toEqual(copiaP);
  });
});
