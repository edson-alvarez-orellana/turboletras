// @QA Bolt 026, historia 2: el tema de cada perfil. src/app/tema.ts.
// Escritas antes de implementar (D-31). Contrato (docs/bolts/026-perfil-y-ajustes.md, sección 4):
//   aplicarTema(tema: "auto" | "claro" | "oscuro"): void  // pone data-tema en <html>
//
// Interpretaciones fijadas (para @Builder):
// - Deja `data-tema` en <html> (document.documentElement) con el mismo valor: "auto", "claro" u
//   "oscuro" (también "auto": así el CSS decide con prefers-color-scheme). Vale tanto
//   setAttribute("data-tema", …) como dataset.tema = … .
// - Llamarla otra vez reemplaza el valor (no suma clases ni atributos extra).
// - Un valor que no es de la lista (un perfil raro) cae en "auto": nunca deja el atributo con basura.
// - Vitest corre en el entorno "node": aquí se usa un <html> mínimo de mentira.
//
// El CSS (src/estilos/tokens.css) se prueba en tokens.test.ts: el bloque oscuro se aplica con
// data-tema="oscuro" y, con "auto", sigue a prefers-color-scheme; con "claro", nunca es oscuro.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { aplicarTema } from "../app/tema";

class HtmlDeMentira {
  atributos = new Map<string, string>();
  setAttribute(k: string, v: string) {
    this.atributos.set(k, String(v));
  }
  getAttribute(k: string) {
    return this.atributos.get(k) ?? null;
  }
  removeAttribute(k: string) {
    this.atributos.delete(k);
  }
  hasAttribute(k: string) {
    return this.atributos.has(k);
  }
  dataset = new Proxy({} as Record<string, string>, {
    get: (_t, p: string) =>
      this.atributos.get(`data-${p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`),
    set: (_t, p: string, v) => {
      this.atributos.set(`data-${p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`, String(v));
      return true;
    },
    deleteProperty: (_t, p: string) => {
      this.atributos.delete(`data-${p}`);
      return true;
    },
  });
  classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
  style = {};
}

let html: HtmlDeMentira;
const g = globalThis as unknown as { document?: unknown };
let antes: unknown;
beforeEach(() => {
  antes = g.document;
  html = new HtmlDeMentira();
  g.document = { documentElement: html };
});
afterEach(() => {
  g.document = antes;
});

describe("aplicarTema", () => {
  it.each(["auto", "claro", "oscuro"] as const)("pone data-tema=%s en <html>", (t) => {
    aplicarTema(t);
    expect(html.getAttribute("data-tema")).toBe(t);
  });

  it("cambiar de tema reemplaza el valor anterior", () => {
    aplicarTema("oscuro");
    aplicarTema("claro");
    expect(html.getAttribute("data-tema")).toBe("claro");
    aplicarTema("auto");
    expect(html.getAttribute("data-tema")).toBe("auto");
    expect([...html.atributos.keys()].filter((k) => k.startsWith("data-"))).toEqual(["data-tema"]);
  });

  it("un valor fuera de la lista cae en auto", () => {
    aplicarTema("oscuro");
    aplicarTema("rosa" as "auto");
    expect(html.getAttribute("data-tema")).toBe("auto");
  });
});
