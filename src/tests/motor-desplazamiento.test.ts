// @QA Bolt 015, historia 1: desplazamiento automático (motor-lector.md, sección 6, punto 2). Función
// pura: cuánto desplazar la página para que el renglón actual quede en la franja cómoda, del 20 % al
// 60 % del alto visible. Escritas antes de implementar (D-31).
//
// Interpretación fijada:
// - Todas las medidas son en píxeles del documento; `desplazamientoActual` es window.scrollY.
// - El resultado es el desplazamiento NUEVO (absoluto, como el que recibe window.scrollTo), no una
//   diferencia; por eso "nunca negativo" tiene sentido. null = no hace falta moverse.
// - La franja incluye sus bordes: un renglón que toca justo el 20 % o el 60 % está dentro.
// - El valor exacto al que se lleva el renglón no se fija; sí que quede dentro de la franja, que al
//   volver a preguntar con el desplazamiento nuevo ya no pida moverse, y la dirección.
import { describe, expect, it } from "vitest";
import { desplazamientoParaVer } from "../motor/desplazamiento";

type Entrada = Parameters<typeof desplazamientoParaVer>[0];

const ALTO = 500; // franja: del 100 al 300 de la parte visible

/** El renglón está dentro de la franja con ese desplazamiento (bordes incluidos, ±0,5 px). */
function dentro(e: Entrada, desplazamiento: number): boolean {
  const arriba = desplazamiento + 0.2 * e.altoVisible;
  const abajo = desplazamiento + 0.6 * e.altoVisible;
  return e.arribaRenglon >= arriba - 0.5 && e.abajoRenglon <= abajo + 0.5;
}

describe("desplazamientoParaVer", () => {
  it("renglón dentro de la franja: null", () => {
    expect(
      desplazamientoParaVer({
        arribaRenglon: 1_150,
        abajoRenglon: 1_180,
        altoVisible: ALTO,
        desplazamientoActual: 1_000,
      }),
    ).toBeNull();
  });

  it("renglón justo en los bordes de la franja: null", () => {
    // Toca el 20 % por arriba.
    expect(
      desplazamientoParaVer({
        arribaRenglon: 1_100,
        abajoRenglon: 1_130,
        altoVisible: ALTO,
        desplazamientoActual: 1_000,
      }),
    ).toBeNull();
    // Toca el 60 % por abajo.
    expect(
      desplazamientoParaVer({
        arribaRenglon: 1_270,
        abajoRenglon: 1_300,
        altoVisible: ALTO,
        desplazamientoActual: 1_000,
      }),
    ).toBeNull();
  });

  it("renglón por debajo de la franja: la página baja (el texto sube) y el renglón queda dentro", () => {
    const e: Entrada = {
      arribaRenglon: 1_400,
      abajoRenglon: 1_430,
      altoVisible: ALTO,
      desplazamientoActual: 1_000,
    };
    const r = desplazamientoParaVer(e);
    expect(r).not.toBeNull();
    expect(r as number).toBeGreaterThan(1_000);
    expect(dentro(e, r as number)).toBe(true);
    expect(desplazamientoParaVer({ ...e, desplazamientoActual: r as number })).toBeNull();
  });

  it("renglón apenas debajo de la franja (aún visible en pantalla): también baja", () => {
    // 60 % = 1 300: el renglón termina en 1 320, todavía dentro de la pantalla (hasta 1 500).
    const e: Entrada = {
      arribaRenglon: 1_290,
      abajoRenglon: 1_320,
      altoVisible: ALTO,
      desplazamientoActual: 1_000,
    };
    const r = desplazamientoParaVer(e);
    expect(r).not.toBeNull();
    expect(r as number).toBeGreaterThan(1_000);
    expect(dentro(e, r as number)).toBe(true);
  });

  it("renglón por arriba de la franja (al retroceder): la página sube y el renglón queda dentro", () => {
    const e: Entrada = {
      arribaRenglon: 900,
      abajoRenglon: 930,
      altoVisible: ALTO,
      desplazamientoActual: 1_000,
    };
    const r = desplazamientoParaVer(e);
    expect(r).not.toBeNull();
    expect(r as number).toBeLessThan(1_000);
    expect(dentro(e, r as number)).toBe(true);
    expect(desplazamientoParaVer({ ...e, desplazamientoActual: r as number })).toBeNull();
  });

  it("nunca negativo: cerca del principio del documento se queda en 0", () => {
    const e: Entrada = {
      arribaRenglon: 20,
      abajoRenglon: 50,
      altoVisible: ALTO,
      desplazamientoActual: 300,
    };
    const r = desplazamientoParaVer(e);
    expect(r).toBe(0);
  });

  it("al principio del documento, sin desplazar, no pide un valor negativo", () => {
    // El primer renglón está arriba del 20 %, pero no se puede subir más: null o 0.
    const r = desplazamientoParaVer({
      arribaRenglon: 10,
      abajoRenglon: 40,
      altoVisible: ALTO,
      desplazamientoActual: 0,
    });
    expect(r === null || r === 0).toBe(true);
  });

  it("renglón más alto que la franja: su parte de arriba queda a la vista y no oscila", () => {
    const e: Entrada = {
      arribaRenglon: 2_000,
      abajoRenglon: 2_260, // 260 px, más que la franja de 200 px
      altoVisible: ALTO,
      desplazamientoActual: 1_000,
    };
    const r = desplazamientoParaVer(e);
    expect(r).not.toBeNull();
    const d = r as number;
    expect(d).toBeGreaterThanOrEqual(0);
    // El inicio del renglón queda dentro de la pantalla, no por encima del 20 % ni por debajo del 60 %.
    expect(e.arribaRenglon).toBeGreaterThanOrEqual(d + 0.2 * ALTO - 0.5);
    expect(e.arribaRenglon).toBeLessThanOrEqual(d + 0.6 * ALTO + 0.5);
    // Volver a preguntar no pide otro movimiento distinto (no oscila).
    const otra = desplazamientoParaVer({ ...e, desplazamientoActual: d });
    expect(otra === null || Math.abs(otra - d) < 0.5).toBe(true);
  });

  it("propiedad: en cualquier caso nunca es negativo y, si mueve, el renglón queda dentro", () => {
    for (const altoVisible of [390, 568, 800, 1024]) {
      for (const desplazamientoActual of [0, 37, 250, 1_000, 4_321.5]) {
        for (const arribaRenglon of [0, 15, 120, 400, 999, 1_500, 3_000, 5_000]) {
          for (const altoRenglon of [24, 41.6, 48]) {
            const e: Entrada = {
              arribaRenglon,
              abajoRenglon: arribaRenglon + altoRenglon,
              altoVisible,
              desplazamientoActual,
            };
            const r = desplazamientoParaVer(e);
            const etiqueta = JSON.stringify(e);
            if (r === null) {
              // null: ya está dentro, o está arriba de la franja sin poder subir más.
              const tope = desplazamientoActual === 0 && e.abajoRenglon <= 0.6 * altoVisible;
              expect(dentro(e, desplazamientoActual) || tope, etiqueta).toBe(true);
              continue;
            }
            expect(Number.isFinite(r), etiqueta).toBe(true);
            expect(r, etiqueta).toBeGreaterThanOrEqual(0);
            // Dentro de la franja, salvo que no se pueda subir más (tope en 0).
            if (r > 0) expect(dentro(e, r), etiqueta).toBe(true);
            else expect(e.abajoRenglon, etiqueta).toBeLessThanOrEqual(0.6 * altoVisible + 0.5);
          }
        }
      }
    }
  });

  it("es pura: no modifica la entrada", () => {
    const e = Object.freeze({
      arribaRenglon: 1_400,
      abajoRenglon: 1_430,
      altoVisible: ALTO,
      desplazamientoActual: 1_000,
    });
    const a = desplazamientoParaVer(e);
    const b = desplazamientoParaVer(e);
    expect(a).toEqual(b);
  });
});
