// @QA Bolt 015, historia 2: cronómetro con reloj inyectado (motor-lector.md, secciones 1 y 6). El
// tiempo activo es la suma de los tramos en marcha: las pausas no cuentan. Escritas antes de
// implementar (D-31). El "ahora" lo pasa quien llama (en la app, performance.now()).
import { describe, expect, it } from "vitest";
import { arrancar, crearCronometro, pausar, tiempoActivo } from "../motor/cronometro";

describe("crearCronometro", () => {
  it("empieza en cero y detenido", () => {
    const c = crearCronometro();
    expect(c).toEqual({ acumuladoMs: 0, enMarchaDesde: null });
    expect(tiempoActivo(c, 0)).toBe(0);
    expect(tiempoActivo(c, 123_456)).toBe(0);
  });
});

describe("arrancar, pausar y reanudar", () => {
  it("en marcha, el tiempo activo es ahora menos el arranque", () => {
    const c = arrancar(crearCronometro(), 1_000);
    expect(c.enMarchaDesde).toBe(1_000);
    expect(tiempoActivo(c, 1_000)).toBe(0);
    expect(tiempoActivo(c, 3_500)).toBe(2_500);
  });

  it("con el reloj sin avanzar, el tiempo activo es cero", () => {
    const c = arrancar(crearCronometro(), 5_000);
    expect(tiempoActivo(c, 5_000)).toBe(0);
    expect(tiempoActivo(pausar(c, 5_000), 5_000)).toBe(0);
  });

  it("pausar acumula el tramo y detiene: el tiempo deja de correr", () => {
    const c = pausar(arrancar(crearCronometro(), 1_000), 4_000);
    expect(c).toEqual({ acumuladoMs: 3_000, enMarchaDesde: null });
    expect(tiempoActivo(c, 4_000)).toBe(3_000);
    expect(tiempoActivo(c, 999_999)).toBe(3_000);
  });

  it("reanudar suma un tramo nuevo; las pausas no cuentan", () => {
    // 65 s leyendo en dos tramos (40 s + 25 s), con 30 s de pausa en medio.
    let c = arrancar(crearCronometro(), 0);
    c = pausar(c, 40_000);
    c = arrancar(c, 70_000);
    expect(tiempoActivo(c, 70_000)).toBe(40_000);
    expect(tiempoActivo(c, 95_000)).toBe(65_000);
    c = pausar(c, 95_000);
    expect(tiempoActivo(c, 200_000)).toBe(65_000);
  });

  it("varios tramos y varias pausas: el total es la suma de los tramos", () => {
    const tramos: [number, number][] = [
      [100, 1_100],
      [5_000, 5_250],
      [9_000, 12_000],
      [20_000, 20_001],
    ];
    let c = crearCronometro();
    for (const [desde, hasta] of tramos) c = pausar(arrancar(c, desde), hasta);
    expect(tiempoActivo(c, 50_000)).toBe(1_000 + 250 + 3_000 + 1);
  });

  it("pausar dos veces no cambia nada", () => {
    const una = pausar(arrancar(crearCronometro(), 0), 10_000);
    const dos = pausar(una, 50_000);
    expect(dos).toEqual(una);
    expect(tiempoActivo(dos, 90_000)).toBe(10_000);
  });

  it("pausar un cronómetro que nunca arrancó no cambia nada", () => {
    const c = crearCronometro();
    expect(pausar(c, 10_000)).toEqual(c);
  });

  it("reanudar (arrancar) sin haber pausado no cambia nada: no reinicia el tramo", () => {
    const c = arrancar(crearCronometro(), 1_000);
    const otra = arrancar(c, 8_000);
    expect(otra).toEqual(c);
    expect(tiempoActivo(otra, 10_000)).toBe(9_000);
  });

  it("acepta tiempos fraccionarios, como los de performance.now()", () => {
    const c = pausar(arrancar(crearCronometro(), 12.5), 1_012.75);
    expect(tiempoActivo(c, 5_000)).toBeCloseTo(1_000.25, 6);
  });

  it("es puro: no modifica el cronómetro recibido", () => {
    const base = Object.freeze(crearCronometro());
    const enMarcha = Object.freeze(arrancar(base, 1_000));
    pausar(enMarcha, 2_000);
    expect(base).toEqual({ acumuladoMs: 0, enMarchaDesde: null });
    expect(enMarcha).toEqual({ acumuladoMs: 0, enMarchaDesde: 1_000 });
  });
});
