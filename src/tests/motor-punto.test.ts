// @QA Bolt 015, historia 1: posición del punto rojo (motor-lector.md, sección 2.3; D-40). Función
// pura: el punto va bajo el centro geométrico del grupo ya dibujado, justo debajo del renglón, y las
// dos coordenadas son relativas al contenedor del texto. Escritas antes de implementar (D-31).
//
// Convención fijada (igual que el prototipo, docs/referencia/prototipo-lector.md, `place()`):
//   x = (grupo.izquierda + grupo.derecha) / 2 - contenedor.izquierda   (centro del punto)
//   y = grupo.abajo - contenedor.arriba + 1                             (borde de arriba del punto)
import { describe, expect, it } from "vitest";
import { posicionDelPunto } from "../motor/punto";
import type { Caja } from "../motor/tipos";

const caja = (izquierda: number, arriba: number, ancho: number, alto: number): Caja => ({
  izquierda,
  derecha: izquierda + ancho,
  arriba,
  abajo: arriba + alto,
});

const CONTENEDOR = caja(0, 0, 360, 2000);

describe("posicionDelPunto", () => {
  it("x es el centro del grupo, (izquierda + derecha) / 2", () => {
    const p = posicionDelPunto(caja(40, 100, 120, 30), CONTENEDOR);
    expect(p.x).toBeCloseTo(100, 6);
  });

  it("y queda justo debajo del renglón: abajo del grupo + 1 px", () => {
    const p = posicionDelPunto(caja(40, 100, 120, 30), CONTENEDOR);
    expect(p.y).toBeCloseTo(131, 6);
  });

  it("las dos coordenadas son relativas al contenedor (contenedor corrido a la derecha y abajo)", () => {
    const contenedor = caja(16, 200, 328, 900);
    const p = posicionDelPunto(caja(56, 300, 120, 30), contenedor);
    expect(p.x).toBeCloseTo(116 - 16, 6);
    expect(p.y).toBeCloseTo(330 - 200 + 1, 6);
  });

  it("con la página desplazada (el contenedor tiene arriba negativo) sigue siendo relativa", () => {
    // getBoundingClientRect es relativo a la ventana: al bajar la página, el contenedor sube.
    const contenedor = caja(16, -1234.5, 328, 3000);
    const grupo = caja(70.25, -1000.5, 90.5, 28.75);
    const p = posicionDelPunto(grupo, contenedor);
    expect(p.x).toBeCloseTo((70.25 + 160.75) / 2 - 16, 6);
    expect(p.y).toBeCloseTo(-1000.5 + 28.75 + 1234.5 + 1, 6);
    // El mismo grupo y contenedor, sin desplazar, dan el mismo punto.
    const sinDesplazar = posicionDelPunto(
      caja(70.25, -1000.5 + 1500, 90.5, 28.75),
      caja(16, -1234.5 + 1500, 328, 3000),
    );
    expect(sinDesplazar.x).toBeCloseTo(p.x, 6);
    expect(sinDesplazar.y).toBeCloseTo(p.y, 6);
  });

  it("grupo de una sola palabra (como el último grupo del texto): bajo su centro", () => {
    const p = posicionDelPunto(caja(200, 50, 44, 26), CONTENEDOR);
    expect(p.x).toBeCloseTo(222, 6);
    expect(p.y).toBeCloseTo(77, 6);
  });

  it("palabras de largo muy desigual: el centro del grupo, no la unión de las palabras", () => {
    // «de extraordinariamente»: «de» ocupa 20 px, el espacio 6 px y la otra 180 px.
    // La regla vieja (unión de las palabras centrales) daba x = 23; el centro del grupo es 103.
    const p = posicionDelPunto(caja(0, 0, 206, 30), CONTENEDOR);
    expect(p.x).toBeCloseTo(103, 6);
    expect(p.x).not.toBeCloseTo(23, 0);
  });

  it("acepta medidas fraccionarias sin redondear", () => {
    const p = posicionDelPunto(caja(10.3, 20.7, 33.3, 25.55), caja(0.5, 0.25, 300, 300));
    expect(p.x).toBeCloseTo((10.3 + 43.6) / 2 - 0.5, 6);
    expect(p.y).toBeCloseTo(20.7 + 25.55 - 0.25 + 1, 6);
  });

  it("es pura: no modifica las cajas recibidas", () => {
    const grupo = Object.freeze(caja(40, 100, 120, 30));
    const contenedor = Object.freeze(caja(5, 5, 300, 300));
    const a = posicionDelPunto(grupo, contenedor);
    const b = posicionDelPunto(grupo, contenedor);
    expect(a).toEqual(b);
    expect(grupo).toEqual(caja(40, 100, 120, 30));
  });
});
