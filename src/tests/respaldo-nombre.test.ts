// @QA Bolt 010: nombre sugerido del archivo (Historia 1, criterio del nombre).
import { describe, expect, it } from "vitest";
import { nombreArchivo } from "../respaldo/nombre";

// Fecha LOCAL del dispositivo: se construye con componentes locales (no UTC).
const local = (a: number, m: number, d: number, h = 12, min = 0) => new Date(a, m - 1, d, h, min);
const FECHA = local(2026, 12, 7);

describe("nombreArchivo", () => {
  it("apodo simple: lectura-respaldo-<apodo>-AAAA-MM-DD.json", () => {
    expect(nombreArchivo("Mateo", FECHA)).toBe("lectura-respaldo-mateo-2026-12-07.json");
  });

  it("«todos» usa lectura-respaldo-todos-AAAA-MM-DD.json", () => {
    expect(nombreArchivo("todos", FECHA)).toBe("lectura-respaldo-todos-2026-12-07.json");
  });

  it("quita tildes y la enie, pasa a minusculas y pone guiones por espacios", () => {
    expect(nombreArchivo("Ñandú Pérez", FECHA)).toBe(
      "lectura-respaldo-nandu-perez-2026-12-07.json",
    );
  });

  it("simbolos, signos y espacios repetidos no dejan guiones dobles ni sobrantes", () => {
    const n = nombreArchivo("  ¡Hola!   Mundo??  ", FECHA);
    expect(n).toBe("lectura-respaldo-hola-mundo-2026-12-07.json");
    expect(n).not.toContain("--");
  });

  it.each([
    ["<b>Hola</b>"],
    ['a/b\\c:d*e?f"g<h>i|j'],
    ["../../etc/passwd"],
    ["Zorro 🦊🦊"],
    ["🦊"],
    ["   "],
    ["CON"],
    ["Ana.json"],
  ])("el apodo raro %j produce un nombre seguro para cualquier sistema de archivos", (apodo) => {
    const n = nombreArchivo(apodo, FECHA);
    expect(n).toMatch(/^lectura-respaldo-[a-z0-9]+(-[a-z0-9]+)*-2026-12-07\.json$/);
    expect(n).not.toMatch(/[\\/:*?"<>|\s]/);
    expect(n).not.toContain("..");
  });

  it("el emoji no desaparece sin dejar rastro: el nombre sigue siendo valido y reconocible", () => {
    // Un apodo solo de emojis no deja letras: debe haber algun texto de reemplazo, no «--».
    const n = nombreArchivo("🦊", FECHA);
    expect(n.startsWith("lectura-respaldo-")).toBe(true);
    expect(n).not.toContain("--");
    expect(n.endsWith("-2026-12-07.json")).toBe(true);
  });

  it("la fecha es la LOCAL del dispositivo, con ceros a la izquierda", () => {
    expect(nombreArchivo("ana", local(2026, 1, 5, 0, 5))).toBe(
      "lectura-respaldo-ana-2026-01-05.json",
    );
    expect(nombreArchivo("ana", local(2026, 12, 31, 23, 59))).toBe(
      "lectura-respaldo-ana-2026-12-31.json",
    );
  });

  it("cambia con el apodo y con «todos» (los tres nombres son distintos)", () => {
    const a = nombreArchivo("ana", FECHA);
    const b = nombreArchivo("beto", FECHA);
    const t = nombreArchivo("todos", FECHA);
    expect(new Set([a, b, t]).size).toBe(3);
  });
});
