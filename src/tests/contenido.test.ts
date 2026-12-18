// @QA: el script de contenido existe y, sin textos todavía, termina bien.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("scripts/validar-contenido.mjs", () => {
  it("termina bien e informa 'Sin contenido todavía' cuando no hay textos", () => {
    const r = spawnSync(process.execPath, ["scripts/validar-contenido.mjs"], {
      cwd: process.cwd(),
      encoding: "utf8",
    });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("Sin contenido todavía");
  });
});
