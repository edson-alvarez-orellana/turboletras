// @QA Bolt 009: normalizarApodo detecta apodos repetidos sin distinguir mayusculas, tildes ni espacios.
import { describe, expect, it } from "vitest";
import { normalizarApodo } from "../datos/normalizar";

describe("normalizarApodo", () => {
  it("pasa a minusculas", () => {
    expect(normalizarApodo("MATEO")).toBe("mateo");
    expect(normalizarApodo("Mateo")).toBe("mateo");
  });

  it("quita las tildes", () => {
    expect(normalizarApodo("Matéo")).toBe("mateo");
    expect(normalizarApodo("ÁÉÍÓÚ")).toBe("aeiou");
  });

  it("quita los espacios sobrantes de los extremos", () => {
    expect(normalizarApodo("  Mateo  ")).toBe("mateo");
    expect(normalizarApodo(" Mateo ")).toBe(normalizarApodo("mateo"));
  });

  it("las cuatro variantes del plan dan el mismo resultado", () => {
    const variantes = ["mateo", " Mateo ", "Matéo", "MATEO"];
    expect(new Set(variantes.map(normalizarApodo))).toEqual(new Set(["mateo"]));
  });

  it("apodos distintos siguen siendo distintos", () => {
    expect(normalizarApodo("Mateo2")).not.toBe(normalizarApodo("Mateo"));
    expect(normalizarApodo("Luna")).not.toBe(normalizarApodo("Lucas"));
  });

  it("no rompe con vacio, emoji ni marcas", () => {
    expect(normalizarApodo("")).toBe("");
    expect(normalizarApodo("   ")).toBe("");
    expect(normalizarApodo("<B>Hola</B>")).toBe("<b>hola</b>");
    expect(normalizarApodo("Sol 😀")).toBe("sol 😀");
  });

  it("es idempotente", () => {
    const una = normalizarApodo("  Matéo ÁÉ ");
    expect(normalizarApodo(una)).toBe(una);
  });
});
