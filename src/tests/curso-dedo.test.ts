// @QA Bolt 021, historia 2: «Dedo y lápiz» (J-1.3). Constantes y validación del número de líneas,
// funciones puras de src/curso/dedo.ts. Escritas antes de implementar (D-31). Contrato
// (docs/bolts/021-renglon-y-papel.md, sección 4, y lo acordado con @Builder):
//   DURACION_DEDO_Y_LAPIZ_MS = 120_000, LINEAS_MAXIMAS = 300
//   leerLineas(entrada): un entero de 0 a 300; los espacios del principio y del final se ignoran
//   (algunos teclados del celular los agregan), los de en medio no. Si no, null.
import { describe, expect, it } from "vitest";
import { DURACION_DEDO_Y_LAPIZ_MS, LINEAS_MAXIMAS, leerLineas } from "../curso/dedo";

describe("constantes", () => {
  it("la práctica dura 2 minutos y se aceptan hasta 300 líneas", () => {
    expect(DURACION_DEDO_Y_LAPIZ_MS).toBe(120_000);
    expect(LINEAS_MAXIMAS).toBe(300);
  });
});

describe("leerLineas: lo que vale", () => {
  it.each([
    ["0", 0],
    ["1", 1],
    ["34", 34],
    ["299", 299],
    ["300", 300],
  ])("«%s» es %i", (entrada, n) => {
    expect(leerLineas(entrada)).toBe(n);
  });

  it.each([
    [" 34 ", 34],
    ["34 ", 34],
    [" 34", 34],
    [" 5", 5],
    ["5 ", 5],
    ["  0  ", 0],
    ["  300  ", 300],
  ])("con espacios a los costados: «%s» es %i", (entrada, n) => {
    expect(leerLineas(entrada)).toBe(n);
  });

  it("todos los enteros de 0 a 300 valen y dan su número", () => {
    for (let n = 0; n <= LINEAS_MAXIMAS; n++) expect(leerLineas(String(n))).toBe(n);
  });
});

describe("leerLineas: lo que no vale (null)", () => {
  it.each([
    ["vacío", ""],
    ["solo espacios", "   "],
    ["negativo", "-1"],
    ["negativo cero", "-0"],
    ["decimal con punto", "1.5"],
    ["decimal con coma", "1,5"],
    ["entero con punto final", "12."],
    ["301", "301"],
    ["mil", "1000"],
    ["muy grande", "99999999999999999999"],
    ["texto", "abc"],
    ["número y texto", "12abc"],
    ["texto y número", "abc12"],
    ["con signo +", "+5"],
    ["espacio en medio", "1 2"],
    ["espacio en medio (3 4)", "3 4"],
    ["espacio en medio con espacios a los costados", " 3 4 "],
    ["301 con espacios a los costados", " 301 "],
    ["negativo con espacio antes", " -1"],
    ["signo separado del número", "- 1"],
    ["notación científica", "1e2"],
    ["hexadecimal", "0x10"],
    ["Infinity", "Infinity"],
    ["NaN", "NaN"],
    ["dígitos de otro alfabeto", "٣٤"],
    ["dígitos de ancho completo", "３４"],
  ])("%s («%s»)", (_caso, entrada) => {
    expect(leerLineas(entrada)).toBeNull();
  });
});
