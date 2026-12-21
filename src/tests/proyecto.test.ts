// @QA: la página de entrada y los archivos de agentes y skills del proyecto.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const raiz = process.cwd();
const leer = (ruta: string) => readFileSync(join(raiz, ruta), "utf8");

/** Lee los campos simples (`clave: valor`) de la cabecera `---` de un archivo Markdown. */
function cabecera(md: string): Record<string, string> {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(md);
  const campos: Record<string, string> = {};
  for (const linea of (m?.[1] ?? "").split(/\r?\n/)) {
    const i = linea.indexOf(":");
    if (i > 0) campos[linea.slice(0, i).trim()] = linea.slice(i + 1).trim();
  }
  return campos;
}

describe("index.html", () => {
  const html = leer("index.html");
  it("declara el idioma español", () => {
    expect(html).toMatch(/<html[^>]*\blang="es"/i);
  });
  it("tiene el título TurboLetras y viewport móvil", () => {
    expect(html).toMatch(/<title>[^<]*TurboLetras[^<]*<\/title>/);
    expect(html).toMatch(/<meta[^>]*name="viewport"/i);
  });
  it("tiene la raíz de React", () => {
    expect(html).toContain('id="raiz"');
  });
});

describe("agentes del proyecto", () => {
  for (const nombre of ["qa", "reviewer"]) {
    it(`.claude/agents/${nombre}.md tiene nombre, descripción y herramientas`, () => {
      const c = cabecera(leer(`.claude/agents/${nombre}.md`));
      expect(c.name).toBe(nombre);
      expect((c.description ?? "").length).toBeGreaterThan(20);
      expect((c.tools ?? "").length).toBeGreaterThan(0);
    });
  }

  it("reviewer es de solo lectura: no tiene Write, Edit ni NotebookEdit", () => {
    const c = cabecera(leer(".claude/agents/reviewer.md"));
    expect(c.tools).not.toMatch(/\b(Write|Edit|NotebookEdit)\b/);
  });

  it("qa nunca toca producción: su definición lo prohíbe y limita lo que escribe", () => {
    const md = leer(".claude/agents/qa.md");
    expect(md).toMatch(/nunca/i);
    expect(md).toContain("**/*.test.ts");
    expect(md).toContain("e2e/");
  });

  it("reviewer separa bloqueantes de sugerencias", () => {
    const md = leer(".claude/agents/reviewer.md");
    expect(md).toMatch(/bloqueantes/i);
    expect(md).toMatch(/sugerencias/i);
  });
});

describe("skills del proyecto", () => {
  for (const nombre of ["puerta-del-bolt", "intencion-a-bolts"]) {
    it(`.claude/skills/${nombre}/SKILL.md tiene nombre y descripción`, () => {
      const c = cabecera(leer(`.claude/skills/${nombre}/SKILL.md`));
      expect(c.name).toBe(nombre);
      expect((c.description ?? "").length).toBeGreaterThan(20);
    });
  }

  it("puerta-del-bolt ejecuta npm run check y pide una tabla de aprobación", () => {
    const md = leer(".claude/skills/puerta-del-bolt/SKILL.md");
    expect(md).toContain("npm run check");
    expect(md).toMatch(/tabla/i);
  });

  it("intencion-a-bolts usa el checklist de ai-dlc.md y la plantilla de Bolts", () => {
    const md = leer(".claude/skills/intencion-a-bolts/SKILL.md");
    expect(md).toContain("docs/ai-dlc.md");
    expect(md).toContain("docs/bolts/_plantilla.md");
  });

  it("las skills diferidas todavía no existen", () => {
    for (const n of ["motor-de-racha", "escribir-capitulo", "validar-contenido"]) {
      expect(existsSync(join(raiz, ".claude", "skills", n))).toBe(false);
    }
  });

  it("esquema-datos-local existe (Bolt 009) con name y description", () => {
    const c = cabecera(leer(".claude/skills/esquema-datos-local/SKILL.md"));
    expect(c.name).toBe("esquema-datos-local");
    expect(c.description?.trim().length ?? 0).toBeGreaterThan(0);
  });
});

describe("CLAUDE.md", () => {
  const md = leer("CLAUDE.md");
  it("explica los modos @Planner y @Builder y los comandos del arnés", () => {
    expect(md).toContain("@Planner");
    expect(md).toContain("@Builder");
    expect(md).toContain("npm run check:rapido");
    expect(md).toContain("npm run check");
  });
});
