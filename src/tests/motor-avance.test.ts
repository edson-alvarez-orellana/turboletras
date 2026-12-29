// @QA Bolt 015, historia 1: avance manual del punto (motor-lector.md, sección 3). Funciones puras:
// avanzar, retroceder, terminar y el retroceso bloqueado que usará la Unidad 2. Escritas antes de
// implementar (D-31).
//
// Interpretación fijada: al avanzar desde el último grupo se marca `terminado` y el índice se queda
// en el último grupo (total - 1); después de terminar, `siguiente` no cambia nada.
import { describe, expect, it } from "vitest";
import { anterior, type EstadoAvance, iniciarAvance, siguiente } from "../motor/avance";

const PERMITIDO = { retrocesoPermitido: true };
const BLOQUEADO = { retrocesoPermitido: false };

/** Aplica `siguiente` n veces. */
function avanzar(estado: EstadoAvance, n: number): EstadoAvance {
  let e = estado;
  for (let i = 0; i < n; i++) e = siguiente(e);
  return e;
}

describe("iniciarAvance", () => {
  it("empieza en el primer grupo, sin terminar", () => {
    expect(iniciarAvance(64)).toEqual({ indice: 0, total: 64, terminado: false });
  });
});

describe("siguiente", () => {
  it("avanza de a un grupo, en orden", () => {
    let e = iniciarAvance(5);
    const vistos = [e.indice];
    for (let i = 0; i < 4; i++) {
      e = siguiente(e);
      vistos.push(e.indice);
      expect(e.terminado).toBe(false);
    }
    expect(vistos).toEqual([0, 1, 2, 3, 4]);
    expect(e.total).toBe(5);
  });

  it("desde el último grupo marca terminado y el índice se queda en el último", () => {
    const ultimo = avanzar(iniciarAvance(5), 4);
    expect(ultimo).toEqual({ indice: 4, total: 5, terminado: false });
    expect(siguiente(ultimo)).toEqual({ indice: 4, total: 5, terminado: true });
  });

  it("después de terminar no cambia", () => {
    const fin = avanzar(iniciarAvance(3), 3);
    expect(fin.terminado).toBe(true);
    expect(siguiente(fin)).toEqual(fin);
    expect(avanzar(fin, 10)).toEqual(fin);
  });

  it("texto de un solo grupo: el primer avance termina", () => {
    const e = iniciarAvance(1);
    expect(e).toEqual({ indice: 0, total: 1, terminado: false });
    expect(siguiente(e)).toEqual({ indice: 0, total: 1, terminado: true });
  });

  it("muchos avances seguidos van de uno en uno, sin saltarse grupos", () => {
    let e = iniciarAvance(64);
    for (let i = 1; i < 64; i++) {
      e = siguiente(e);
      expect(e.indice).toBe(i);
    }
    expect(siguiente(e).terminado).toBe(true);
  });

  it("es pura: no modifica el estado recibido", () => {
    const e = Object.freeze(iniciarAvance(5));
    const s = siguiente(e);
    expect(e).toEqual({ indice: 0, total: 5, terminado: false });
    expect(s.indice).toBe(1);
  });
});

describe("anterior", () => {
  it("vuelve un grupo cuando el retroceso está permitido", () => {
    const e = avanzar(iniciarAvance(10), 3);
    expect(anterior(e, PERMITIDO)).toEqual({ indice: 2, total: 10, terminado: false });
    expect(anterior(anterior(e, PERMITIDO), PERMITIDO).indice).toBe(1);
  });

  it("en el primer grupo no retrocede", () => {
    const e = iniciarAvance(10);
    expect(anterior(e, PERMITIDO)).toEqual(e);
    expect(anterior(anterior(e, PERMITIDO), PERMITIDO)).toEqual(e);
  });

  it("con el retroceso bloqueado (Unidad 2) el grupo no cambia", () => {
    const e = avanzar(iniciarAvance(10), 5);
    expect(anterior(e, BLOQUEADO)).toEqual(e);
    expect(anterior(iniciarAvance(10), BLOQUEADO)).toEqual(iniciarAvance(10));
  });

  it("texto de un solo grupo: no retrocede", () => {
    const e = iniciarAvance(1);
    expect(anterior(e, PERMITIDO)).toEqual(e);
  });

  it("avanzar y retroceder es simétrico mientras no se termina", () => {
    const e = avanzar(iniciarAvance(8), 4);
    expect(anterior(siguiente(e), PERMITIDO)).toEqual(e);
  });

  it("es pura: no modifica el estado recibido", () => {
    const e = Object.freeze(avanzar(iniciarAvance(5), 2));
    anterior(e, PERMITIDO);
    expect(e.indice).toBe(2);
  });
});
