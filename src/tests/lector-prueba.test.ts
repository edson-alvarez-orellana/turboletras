// @QA Bolt 014: el texto de la pantalla «Lector de prueba» es el cuento de docs/contenido.md y la
// letra de lectura (Literata) se sirve desde la propia app, con su licencia OFL.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as modTexto from "../features/lector/textoDePrueba";

const raiz = process.cwd();
const leer = (ruta: string) => readFileSync(join(raiz, ruta), "utf8");
const espacios = (t: string) => t.replace(/\s+/gu, " ").trim();

/** Los párrafos del capítulo de ejemplo, tal como están en docs/contenido.md (sección 3). */
function parrafosDeContenido(): string[] {
  const md = leer("docs/contenido.md").replace(/\r\n/g, "\n");
  const desde = md.indexOf("**«El reloj que no marcaba la hora»**");
  const hasta = md.indexOf("### Preguntas de comprensión", desde);
  expect(desde).toBeGreaterThan(-1);
  expect(hasta).toBeGreaterThan(desde);
  const cita = md
    .slice(desde, hasta)
    .split("\n")
    .filter((l) => l.startsWith(">"))
    .map((l) => l.replace(/^>\s?/, ""));
  const parrafos: string[] = [];
  let actual: string[] = [];
  for (const l of cita) {
    if (l.trim() === "") {
      if (actual.length) parrafos.push(espacios(actual.join(" ")));
      actual = [];
    } else actual.push(l);
  }
  if (actual.length) parrafos.push(espacios(actual.join(" ")));
  return parrafos;
}

/** El contrato no fija el nombre de la exportación: se busca el arreglo de párrafos. */
function parrafosDeLaApp(): string[] {
  const v = Object.values(modTexto as Record<string, unknown>).find(
    (x) => Array.isArray(x) && x.length > 0 && x.every((p) => typeof p === "string"),
  );
  if (!v) throw new Error("textoDePrueba.ts no exporta un arreglo de párrafos (string[])");
  return v as string[];
}

describe("texto de prueba (src/features/lector/textoDePrueba.ts)", () => {
  it("docs/contenido.md tiene el cuento en 4 párrafos", () => {
    const p = parrafosDeContenido();
    expect(p).toHaveLength(4);
    expect(p[0]).toMatch(/^Mateo llegó al colegio/);
    expect(p[3]).toMatch(/como si respirara\.$/);
  });

  it("es el cuento de contenido.md, párrafo por párrafo y con la misma puntuación", () => {
    expect(parrafosDeLaApp().map(espacios)).toEqual(parrafosDeContenido());
  });

  it("conserva el diálogo, las comillas angulares y la hora", () => {
    const todo = parrafosDeLaApp().join("\n");
    expect(todo).toContain("—No es casualidad —susurró Lucía");
    expect(todo).toContain("«Si buscas la respuesta, mira donde el tiempo termina»");
    expect(todo).toContain("3:17");
  });

  it("no vive en src/contenido/ (ese validador llega en la fase 6)", () => {
    expect(existsSync(join(raiz, "src/contenido/textoDePrueba.ts"))).toBe(false);
  });
});

describe("tipografía de lectura local (Literata)", () => {
  /** Todas las hojas de estilo de src/, con su ruta. */
  function hojas(dir = join(raiz, "src")): { ruta: string; texto: string }[] {
    return readdirSync(dir).flatMap((n) => {
      const ruta = join(dir, n);
      if (statSync(ruta).isDirectory()) return hojas(ruta);
      return n.endsWith(".css") ? [{ ruta, texto: readFileSync(ruta, "utf8") }] : [];
    });
  }
  const caras = hojas().flatMap((h) =>
    [...h.texto.matchAll(/@font-face\s*\{[^}]*\}/g)]
      .map((m) => m[0])
      .filter((b) => /font-family\s*:\s*["']?Literata["']?\s*;/.test(b)),
  );

  it("declara Literata con @font-face en las hojas de estilo de la app", () => {
    expect(caras.length).toBeGreaterThan(0);
  });

  it("el archivo de Literata sale de /fonts/ de la propia app, existe y no está vacío", () => {
    const urls = caras.flatMap((b) =>
      [...b.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => m[1] as string),
    );
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) {
      expect(u).toMatch(/^\/fonts\/[\w.-]+\.woff2$/);
      const ruta = join(raiz, "public", u.replace(/^\//, ""));
      expect(existsSync(ruta), ruta).toBe(true);
      expect(statSync(ruta).size).toBeGreaterThan(10_000);
    }
  });

  it("la licencia OFL de Literata viaja con la fuente en public/fonts/", () => {
    const licencias = readdirSync(join(raiz, "public/fonts"))
      .filter((n) => n.endsWith(".txt"))
      .map((n) => readFileSync(join(raiz, "public/fonts", n), "utf8"));
    expect(licencias.some((t) => /Literata/i.test(t) && /SIL OPEN FONT LICENSE/i.test(t))).toBe(
      true,
    );
  });

  it("el paquete de la fuente no quedó como dependencia", () => {
    const pkg = JSON.parse(leer("package.json")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const todas = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    expect(todas.filter((d) => /fontsource|literata/i.test(d))).toEqual([]);
  });
});
