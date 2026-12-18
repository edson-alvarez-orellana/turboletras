// @QA: la regla "nada sale del dispositivo" convertida en prueba (D-21, D-25, D-26).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buscarDependenciasProhibidas,
  buscarRecursosExternos,
  listarArchivosDeLaApp,
} from "../../scripts/guardia/privacidad";

const hay = (contenido: string, archivo = "ejemplo.html") =>
  buscarRecursosExternos(contenido, archivo);

describe("guardia de privacidad: detecta recursos externos", () => {
  it.each([
    [
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito">',
      "hoja de estilo",
    ],
    ['<script src="https://cdn.example.com/a.js"></script>', "script"],
    ['<img src="http://ejemplo.com/a.png">', "imagen"],
    ['<script src="//cdn.example.com/a.js"></script>', "URL relativa al protocolo"],
    ["@import url(https://fonts.example.com/a.css);", "@import con url"],
    ['@import "https://fonts.example.com/a.css";', "@import con comillas"],
    ["body { background: url('https://x.com/a.png'); }", "url() en CSS"],
    ['fetch("https://api.example.com/datos")', "fetch con comillas dobles"],
    ["fetch(`https://api.example.com/` + id)", "fetch con plantilla"],
    ['import("https://esm.sh/algo")', "import() remoto"],
    ['import x from "https://esm.sh/algo";', "import remoto"],
    ["navigator.sendBeacon(url, datos)", "sendBeacon"],
    ["const x = new XMLHttpRequest();", "XMLHttpRequest"],
    ['const w = new WebSocket("wss://x.com");', "WebSocket"],
    ["const e = new EventSource(url);", "EventSource"],
    ['<link rel="stylesheet" HREF = "HTTPS://fonts.example.com/a.css">', "mayúsculas y espacios"],
  ])("detecta %s (%s)", (texto) => {
    expect(hay(texto).length).toBeGreaterThan(0);
  });

  it("nombra el archivo y la línea del hallazgo", () => {
    const contenido = [
      "<html>",
      "<head>",
      '<script src="https://cdn.example.com/a.js"></script>',
      "</head>",
    ].join("\n");
    const [h] = hay(contenido, "index.html");
    expect(h?.archivo).toBe("index.html");
    expect(h?.linea).toBe(3);
  });

  it("cuenta cada hallazgo por separado", () => {
    const contenido = ['<img src="https://a.com/1.png">', '<img src="https://a.com/2.png">'].join(
      "\n",
    );
    expect(hay(contenido)).toHaveLength(2);
  });
});

describe("guardia de privacidad: no da falsos positivos", () => {
  it.each([
    [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"></svg>',
      "espacio de nombres SVG",
    ],
    ['<!-- <script src="https://cdn.example.com/a.js"></script> -->', "comentario HTML"],
    ["/* @import url(https://fonts.example.com/a.css); */", "comentario de bloque"],
    ["// fetch('https://api.example.com')", "comentario de línea"],
    ["<p>Más información en https://ejemplo.com</p>", "texto visible"],
    ['<a href="https://ejemplo.com">Enlace</a>', "enlace de navegación"],
    ['<link rel="icon" href="/favicon.svg">', "recurso propio"],
    ["fetch('/datos/curso.json')", "fetch al mismo origen"],
    ["body { background: url('/img/a.png'); }", "url() propio"],
    ['<script type="module" src="/src/main.tsx"></script>', "script propio"],
    ["const url = 'data:image/svg+xml;utf8,<svg/>';", "data:"],
  ])("no marca %s (%s)", (texto) => {
    expect(hay(texto)).toEqual([]);
  });
});

describe("guardia de privacidad: dependencias de terceros", () => {
  it("detecta analítica, registro de errores y anuncios", () => {
    const pkg = {
      dependencies: { react: "^18.0.0", "@sentry/react": "^8.0.0", "react-ga4": "^2.0.0" },
      devDependencies: { vite: "^6.0.0", "posthog-js": "^1.0.0" },
    };
    expect(buscarDependenciasProhibidas(pkg).sort()).toEqual([
      "@sentry/react",
      "posthog-js",
      "react-ga4",
    ]);
  });

  it("acepta las dependencias del stack aprobado", () => {
    const pkg = {
      dependencies: { react: "^18", "react-dom": "^18", dexie: "^4", zod: "^3", zustand: "^5" },
      devDependencies: { vite: "^6", vitest: "^4", typescript: "^7", "@biomejs/biome": "^2" },
    };
    expect(buscarDependenciasProhibidas(pkg)).toEqual([]);
  });

  it("el package.json real no tiene dependencias de terceros prohibidas", () => {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
    expect(buscarDependenciasProhibidas(pkg)).toEqual([]);
  });
});

describe("guardia de privacidad: la app real", () => {
  const raiz = process.cwd();
  const archivos = listarArchivosDeLaApp(raiz);

  it("revisa index.html, src/, public/ y la configuración, pero no las pruebas", () => {
    const rel = archivos.map((a) => a.replaceAll("\\", "/"));
    expect(rel).toContain("index.html");
    expect(rel.some((a) => a.startsWith("src/"))).toBe(true);
    expect(rel).toContain("vite.config.ts");
    expect(rel.some((a) => a.endsWith(".test.ts") || a.startsWith("e2e/"))).toBe(false);
    expect(rel.some((a) => a.startsWith("docs/") || a.startsWith("node_modules/"))).toBe(false);
  });

  it("ningún archivo de la app pide recursos a un sitio externo", () => {
    const hallazgos = archivos.flatMap((a) =>
      buscarRecursosExternos(readFileSync(join(raiz, a), "utf8"), a),
    );
    expect(hallazgos.map((h) => `${h.archivo}:${h.linea} ${h.regla}`)).toEqual([]);
  });
});
