// @QA Bolt 007: los avatares de la maqueta (12 animales).
import { describe, expect, it } from "vitest";
import { AVATARES } from "../features/perfiles/avatares";

describe("AVATARES", () => {
  it("hay 12 avatares", () => {
    expect(AVATARES).toHaveLength(12);
  });

  it("tiene los identificadores de la maqueta, con el zorro primero (el de por defecto)", () => {
    expect(AVATARES.map((a) => a.id)).toEqual([
      "zorro",
      "panda",
      "buho",
      "pulpo",
      "unicornio",
      "tortuga",
      "gato",
      "rana",
      "pinguino",
      "leon",
      "conejo",
      "delfin",
    ]);
  });

  it("los identificadores son únicos y no tienen tildes, eñes ni espacios", () => {
    const ids = AVATARES.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z]+$/);
  });

  it("todos tienen un nombre accesible no vacío y distinto", () => {
    const nombres = AVATARES.map((a) => a.nombre);
    for (const n of nombres) expect(n.trim().length).toBeGreaterThan(2);
    expect(new Set(nombres).size).toBe(nombres.length);
  });

  it("los nombres llevan tilde donde corresponde", () => {
    const por = Object.fromEntries(AVATARES.map((a) => [a.id, a.nombre]));
    expect(por.buho).toBe("Búho");
    expect(por.pinguino).toBe("Pingüino");
    expect(por.leon).toBe("León");
    expect(por.delfin).toBe("Delfín");
  });
});
