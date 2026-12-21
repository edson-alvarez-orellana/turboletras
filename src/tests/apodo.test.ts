// @QA Bolt 007: la regla del apodo (2 a 16 letras, sin contar espacios de los extremos).
import { describe, expect, it } from "vitest";
import { validarApodo } from "../features/perfiles/apodo";

describe("validarApodo", () => {
  it("campo vacío: no es válido y no muestra mensaje", () => {
    expect(validarApodo("")).toEqual({ valido: false, mensaje: "" });
  });

  it("solo espacios cuenta como vacío", () => {
    expect(validarApodo("     ")).toEqual({ valido: false, mensaje: "" });
  });

  it("1 letra: pide al menos 2", () => {
    expect(validarApodo("A")).toEqual({ valido: false, mensaje: "Escribe al menos 2 letras." });
    expect(validarApodo("  A  ")).toEqual({ valido: false, mensaje: "Escribe al menos 2 letras." });
  });

  it("2 letras es el mínimo válido", () => {
    expect(validarApodo("Al")).toEqual({ valido: true, apodo: "Al", mensaje: "¡Buen apodo!" });
  });

  it("16 letras es el máximo válido", () => {
    const apodo = "a".repeat(16);
    expect(validarApodo(apodo)).toEqual({ valido: true, apodo, mensaje: "¡Buen apodo!" });
  });

  it("17 letras ya no es válido y dice cuántas hay", () => {
    expect(validarApodo("a".repeat(17))).toEqual({
      valido: false,
      mensaje: "Máximo 16 letras (17 ahora).",
    });
  });

  it("20 letras (el tope del campo) también avisa", () => {
    expect(validarApodo("a".repeat(20)).mensaje).toBe("Máximo 16 letras (20 ahora).");
  });

  it("devuelve el apodo sin los espacios de los extremos", () => {
    expect(validarApodo("   Mateo  ")).toEqual({
      valido: true,
      apodo: "Mateo",
      mensaje: "¡Buen apodo!",
    });
  });

  it("los espacios de los extremos no cuentan para el máximo", () => {
    const r = validarApodo(`  ${"a".repeat(16)}  `);
    expect(r.valido).toBe(true);
  });

  it("acepta tildes y la letra ñ", () => {
    expect(validarApodo("Ñandú")).toEqual({
      valido: true,
      apodo: "Ñandú",
      mensaje: "¡Buen apodo!",
    });
  });

  it("cuenta cada emoji como un carácter, no como dos", () => {
    expect(validarApodo("😀😀").valido).toBe(true);
    expect(validarApodo("😀".repeat(16)).valido).toBe(true);
    expect(validarApodo("😀".repeat(17)).mensaje).toBe("Máximo 16 letras (17 ahora).");
  });

  it("no interpreta texto con etiquetas: lo trata como texto común", () => {
    const r = validarApodo("<b>Hola</b>");
    expect(r).toEqual({ valido: true, apodo: "<b>Hola</b>", mensaje: "¡Buen apodo!" });
  });
});
