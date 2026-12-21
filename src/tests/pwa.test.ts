// @QA Bolt 008: manifiesto, íconos, cabeceras de seguridad y flujo de CI (se leen como archivos).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MANIFIESTO } from "../../scripts/pwa/manifiesto";

const raiz = process.cwd();
const leer = (ruta: string) => readFileSync(join(raiz, ruta), "utf8");

describe("manifiesto de la PWA", () => {
  it("lleva el nombre, el idioma y el modo de la app instalada", () => {
    expect(MANIFIESTO.name).toBe("TurboLetras");
    expect(MANIFIESTO.short_name).toBe("TurboLetras");
    expect(MANIFIESTO.lang).toBe("es");
    expect(MANIFIESTO.display).toBe("standalone");
  });
  it("abre en la raíz y sin parámetros (D-32)", () => {
    expect(MANIFIESTO.start_url).toBe("/");
    expect(MANIFIESTO.scope).toBe("/");
    expect(MANIFIESTO.start_url).not.toMatch(/[?#]/);
  });
  it("usa los colores de la identidad", () => {
    expect(MANIFIESTO.theme_color.toLowerCase()).toBe("#6d3fd6");
    expect(MANIFIESTO.background_color.toLowerCase()).toBe("#faf7ff");
  });
  it("declara los íconos de 192 y 512 px y uno maskable", () => {
    const por = (tam: string, uso?: string) =>
      MANIFIESTO.icons.find((i) => i.sizes === tam && (i.purpose ?? "any") === (uso ?? "any"));
    expect(por("192x192")).toBeTruthy();
    expect(por("512x512")).toBeTruthy();
    expect(por("512x512", "maskable")).toBeTruthy();
    for (const i of MANIFIESTO.icons) expect(i.type).toBe("image/png");
  });
  it("todos los íconos declarados existen en public/", () => {
    for (const i of MANIFIESTO.icons) {
      expect(existsSync(join(raiz, "public", i.src.replace(/^\//, ""))), i.src).toBe(true);
    }
  });
});

function medidasPng(ruta: string): { ancho: number; alto: number } {
  const b = readFileSync(join(raiz, ruta));
  expect(b.subarray(1, 4).toString("ascii"), `${ruta} no es PNG`).toBe("PNG");
  return { ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20) };
}

describe("íconos", () => {
  it.each([
    ["public/icons/icon-192.png", 192],
    ["public/icons/icon-512.png", 512],
    ["public/icons/icon-maskable-512.png", 512],
    ["public/icons/apple-touch-icon.png", 180],
  ] as const)("%s mide exactamente %i px", (ruta, lado) => {
    expect(medidasPng(ruta)).toEqual({ ancho: lado, alto: lado });
  });
  it("index.html enlaza el ícono de iPhone y declara el color del tema", () => {
    const html = leer("index.html");
    expect(html).toMatch(/rel="apple-touch-icon"[^>]*href="\/icons\/apple-touch-icon\.png"/);
    expect(html).toMatch(/name="theme-color"[^>]*content="#6d3fd6"/i);
  });
});

type Bloques = Record<string, Record<string, string>>;
function leerCabeceras(texto: string): Bloques {
  const bloques: Bloques = {};
  let actual: Record<string, string> | null = null;
  for (const crudo of texto.split(/\r?\n/)) {
    if (!crudo.trim() || crudo.trim().startsWith("#")) continue;
    if (/^\S/.test(crudo)) {
      actual = {};
      bloques[crudo.trim()] = actual;
    } else if (actual) {
      const i = crudo.indexOf(":");
      actual[crudo.slice(0, i).trim().toLowerCase()] = crudo.slice(i + 1).trim();
    }
  }
  return bloques;
}

describe("public/_headers (cabeceras de seguridad)", () => {
  const b = leerCabeceras(leer("public/_headers"));
  const todo = b["/*"] ?? {};
  const csp = (todo["content-security-policy"] ?? "")
    .split(";")
    .map((d) => d.trim())
    .filter(Boolean);
  const directiva = (nombre: string) => csp.find((d) => d.startsWith(`${nombre} `) || d === nombre);

  it("aplica a todo el sitio", () => {
    expect(Object.keys(b)).toContain("/*");
  });
  it.each([
    ["default-src", "'self'"],
    ["script-src", "'self'"],
    ["style-src", "'self'"],
    ["font-src", "'self'"],
    ["connect-src", "'self'"],
    ["img-src", "'self' data:"],
    ["object-src", "'none'"],
    ["base-uri", "'self'"],
    ["form-action", "'self'"],
    ["frame-ancestors", "'none'"],
  ])("CSP: %s %s", (nombre, valor) => {
    expect(directiva(nombre)).toBe(`${nombre} ${valor}`);
  });
  it("la CSP no admite ejecución insegura ni otros sitios", () => {
    const texto = todo["content-security-policy"] ?? "";
    expect(texto).not.toMatch(/unsafe-eval|unsafe-inline|https?:|\*/);
  });
  it("otras cabeceras de seguridad", () => {
    expect(todo["x-content-type-options"]).toBe("nosniff");
    expect(todo["referrer-policy"]).toBe("no-referrer");
    expect(todo["x-robots-tag"]).toMatch(/noindex/);
    const permisos = todo["permissions-policy"] ?? "";
    for (const p of ["camera", "microphone", "geolocation"]) expect(permisos).toContain(`${p}=()`);
  });
  it("el Service Worker y el manifiesto no se guardan en caché del navegador", () => {
    expect(b["/sw.js"]?.["cache-control"]).toMatch(/no-cache|max-age=0/);
    expect(b["/manifest.webmanifest"]?.["cache-control"]).toMatch(/no-cache|max-age=0/);
  });
});

describe(".github/workflows/ci.yml", () => {
  const yml = leer(".github/workflows/ci.yml");
  it("corre en Pull Requests y en main", () => {
    expect(yml).toMatch(/pull_request/);
    expect(yml).toMatch(/push:[\s\S]*main/);
  });
  it("usa Node 22 y las órdenes del arnés en copia limpia", () => {
    expect(yml).toMatch(/node-version:\s*["']?22/);
    expect(yml).toMatch(/npm ci/);
    expect(yml).toMatch(/npx playwright install[^\n]*chromium/);
    expect(yml).toMatch(/npm run check\b/);
    expect(yml).toMatch(/npm audit --audit-level=high/);
  });
  it("permisos mínimos", () => {
    expect(yml).toMatch(/permissions:\s*\n\s+contents:\s*read/);
    expect(yml).not.toMatch(/write/);
  });
  it("solo usa acciones oficiales de GitHub y ningún secreto", () => {
    const usos = [...yml.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((m) => m[1] as string);
    expect(usos.length).toBeGreaterThan(0);
    for (const u of usos) expect(u).toMatch(/^actions\/[\w-]+@v\d+/);
    expect(yml).not.toMatch(/secrets\./);
  });
});

describe("wrangler.jsonc (publicación en Cloudflare)", () => {
  const cfg = leer("wrangler.jsonc")
    .split("\n")
    .filter((l) => !l.trim().startsWith("//"))
    .join("\n");
  const json = JSON.parse(cfg) as {
    name: string;
    assets: { directory: string; not_found_handling: string };
    preview_urls: boolean;
    main?: string;
  };
  it("publica solo la carpeta dist/ como archivos estáticos, sin código de servidor", () => {
    expect(json.assets.directory).toBe("./dist");
    expect(json.main).toBeUndefined();
  });
  it("las rutas de la app devuelven index.html", () => {
    expect(json.assets.not_found_handling).toBe("single-page-application");
  });
  it("no crea direcciones de vista previa por rama (un único sitio)", () => {
    expect(json.preview_urls).toBe(false);
  });
});
