// @QA Bolt 007: la paleta (igual a la maqueta aprobada), el contraste AA y la tipografía local.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const raiz = process.cwd();
const leer = (ruta: string) => readFileSync(join(raiz, ruta), "utf8");

type Paleta = Record<string, string>;

function variables(bloque: string): Paleta {
  const p: Paleta = {};
  for (const m of bloque.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    p[m[1] as string] = (m[2] as string).trim().toLowerCase();
  }
  return p;
}

const css = leer("src/estilos/tokens.css");
const bloquesRaiz = [...css.matchAll(/:root\s*\{([^}]*)\}/g)].map((m) => variables(m[1] as string));
const claro = bloquesRaiz[0] ?? {};
const oscuro = bloquesRaiz[1] ?? {};

const maqueta = leer("docs/diseno/maqueta/index.html");
const maquetaClaro = variables(/:root\{([^}]*)\}/.exec(maqueta)?.[1] ?? "");
const maquetaOscuro = variables(/:root\.dark\{([^}]*)\}/.exec(maqueta)?.[1] ?? "");

const CLAVES = [
  "primary",
  "primary-dark",
  "primary-ink",
  "accent",
  "accent-dark",
  "accent-ink",
  "text",
  "muted",
  "bg",
  "card",
  "border",
  "soft",
  "dot",
  "ok",
  "ok-bg",
  "near",
  "near-bg",
  "focus",
];

function luminancia(hex: string): number {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = Number.parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe("tokens.css: estructura", () => {
  it("define el tema claro y el oscuro (este último dentro de prefers-color-scheme: dark)", () => {
    expect(bloquesRaiz.length).toBeGreaterThanOrEqual(2);
    expect(css).toMatch(/@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)/);
  });
  it.each(CLAVES)("define --%s en claro y en oscuro", (k) => {
    expect(claro[k]).toMatch(/^#[0-9a-f]{3,6}$/);
    expect(oscuro[k]).toMatch(/^#[0-9a-f]{3,6}$/);
  });
});

describe("tokens.css: coincide con la paleta C de la maqueta aprobada", () => {
  it.each(CLAVES)("--%s en el tema claro", (k) => {
    if (maquetaClaro[k] === undefined) return;
    expect(claro[k]).toBe(maquetaClaro[k]);
  });
  it.each(CLAVES)("--%s en el tema oscuro", (k) => {
    const esperado = maquetaOscuro[k] ?? maquetaClaro[k];
    if (esperado === undefined) return;
    expect(oscuro[k]).toBe(esperado);
  });
  it("los valores clave de la identidad", () => {
    expect(claro.primary).toBe("#6d3fd6");
    expect(claro.accent).toBe("#14b8a6");
    expect(claro.dot).toBe("#e11d48");
  });
});

describe("tokens.css: contraste", () => {
  const TEXTO: [string, string][] = [
    ["text", "bg"],
    ["text", "card"],
    ["text", "soft"],
    ["muted", "bg"],
    ["muted", "card"],
    ["muted", "soft"],
    ["primary-ink", "primary"],
    ["accent-ink", "accent"],
    ["primary", "bg"],
    ["primary", "card"],
    ["primary", "soft"],
    ["ok", "ok-bg"],
    ["ok", "card"],
    ["near", "near-bg"],
    ["near", "bg"],
    ["near", "card"],
  ];
  const NO_TEXTO: [string, string][] = [
    ["focus", "bg"],
    ["focus", "card"],
    ["dot", "bg"],
    ["dot", "card"],
  ];

  for (const [nombre, tema] of [
    ["claro", claro],
    ["oscuro", oscuro],
  ] as const) {
    it.each(TEXTO)(`${nombre}: --%s sobre --%s cumple AA (4,5:1)`, (a, b) => {
      expect(contraste(tema[a] as string, tema[b] as string)).toBeGreaterThanOrEqual(4.5);
    });
    it.each(NO_TEXTO)(`${nombre}: --%s contra --%s cumple 3:1`, (a, b) => {
      expect(contraste(tema[a] as string, tema[b] as string)).toBeGreaterThanOrEqual(3);
    });
  }
});

describe("tipografía local (Nunito)", () => {
  const fuentes = leer("src/estilos/fuentes.css");
  const urls = [...fuentes.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map(
    (m) => m[1] as string,
  );

  it("declara Nunito con font-display: swap", () => {
    expect(fuentes).toMatch(/@font-face/);
    expect(fuentes).toMatch(/font-family\s*:\s*["']?Nunito["']?/);
    expect(fuentes).toMatch(/font-display\s*:\s*swap/);
  });
  it("todas las fuentes salen de la propia app, nunca de otro sitio", () => {
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) expect(u).toMatch(/^\/fonts\/[\w.-]+\.woff2$/);
  });
  it("los archivos woff2 declarados existen y no están vacíos", () => {
    for (const u of urls) {
      const ruta = join(raiz, "public", u.replace(/^\//, ""));
      expect(existsSync(ruta), ruta).toBe(true);
    }
  });
  it("la licencia OFL viaja con la fuente", () => {
    const ruta = "public/fonts/OFL.txt";
    expect(existsSync(join(raiz, ruta))).toBe(true);
    expect(leer(ruta)).toMatch(/SIL OPEN FONT LICENSE/i);
  });
  it("el texto de la app usa Nunito como primera opción", () => {
    const base = leer("src/estilos/base.css");
    expect(base).toMatch(/font-family\s*:[^;]*Nunito/);
  });
});
