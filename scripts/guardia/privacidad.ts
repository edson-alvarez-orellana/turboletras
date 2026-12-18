/**
 * Guardia de privacidad (D-21, D-25, D-26): la app no pide nada fuera de su propio origen.
 * Es código del arnés, no de la app: nada de `src/` lo importa.
 */
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

export interface Hallazgo {
  archivo: string;
  linea: number;
  regla: string;
  texto: string;
}

/** Cada regla busca un recurso cargable con dirección absoluta (https://, http:// o //). */
const ABS = String.raw`["'\`]?\s*(?:https?:)?\/\/`;
const REGLAS: { nombre: string; patron: RegExp }[] = [
  {
    nombre: "<link href> externo",
    patron: new RegExp(String.raw`<link\b[^>]*\bhref\s*=\s*${ABS}`, "gi"),
  },
  {
    nombre: "src/srcset externo",
    patron: new RegExp(String.raw`\bsrc(?:set)?\s*=\s*${ABS}`, "gi"),
  },
  {
    nombre: "@import externo",
    patron: new RegExp(String.raw`@import\s+(?:url\(\s*)?${ABS}`, "gi"),
  },
  { nombre: "url() externo", patron: new RegExp(String.raw`\burl\(\s*${ABS}`, "gi") },
  { nombre: "fetch externo", patron: new RegExp(String.raw`\bfetch\s*\(\s*${ABS}`, "gi") },
  { nombre: "import() remoto", patron: /\bimport\s*\(\s*["'`]\s*https?:/gi },
  { nombre: "import remoto", patron: /\bfrom\s+["']\s*https?:/gi },
  { nombre: "sendBeacon", patron: /\bsendBeacon\b/g },
  { nombre: "XMLHttpRequest", patron: /\bXMLHttpRequest\b/g },
  { nombre: "WebSocket/EventSource", patron: /\bnew\s+(?:WebSocket|EventSource)\b/g },
];

/** Cambia los comentarios por espacios, conservando los saltos de línea para no mover los números. */
function quitarComentarios(texto: string): string {
  const borrar = (m: string) => m.replace(/[^\n]/g, " ");
  return texto
    .replace(/<!--[\s\S]*?-->/g, borrar)
    .replace(/\/\*[\s\S]*?\*\//g, borrar)
    .replace(/(^|\s)\/\/.*$/gm, borrar);
}

export function buscarRecursosExternos(contenido: string, archivo: string): Hallazgo[] {
  const limpio = quitarComentarios(contenido);
  const lineas = limpio.split("\n");
  const hallazgos: Hallazgo[] = [];
  for (const { nombre, patron } of REGLAS) {
    for (const m of limpio.matchAll(patron)) {
      const linea = limpio.slice(0, m.index).split("\n").length;
      hallazgos.push({
        archivo,
        linea,
        regla: nombre,
        texto: (lineas[linea - 1] ?? "").trim().slice(0, 120),
      });
    }
  }
  return hallazgos.sort((a, b) => a.linea - b.linea);
}

/** Paquetes de analítica, registro de errores de terceros, anuncios y servicios en la nube. */
const PROHIBIDAS =
  /^(?:@sentry\/.+|sentry.*|react-ga.*|ga-4-react|universal-analytics|vue-gtag|gtag.*|@analytics\/.+|analytics|mixpanel.*|amplitude.*|@amplitude\/.+|@segment\/.+|analytics-node|posthog.*|hotjar.*|@hotjar\/.+|logrocket.*|bugsnag.*|@bugsnag\/.+|rollbar.*|@datadog\/.+|dd-trace|newrelic.*|@vercel\/analytics|plausible.*|fullstory.*|@fullstory\/.+|react-adsense|firebase|@firebase\/.+|@supabase\/.+)$/i;

export function buscarDependenciasProhibidas(pkg: {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}): string[] {
  const nombres = [
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
  ];
  return nombres.filter((n) => PROHIBIDAS.test(n));
}

const TEXTO = /\.(?:html|css|ts|tsx|js|mjs|json|svg|webmanifest|txt)$/i;
const ES_PRUEBA = /\.test\.tsx?$/i;

function recorrer(raiz: string, carpeta: string, salida: string[]): void {
  for (const nombre of readdirSync(join(raiz, carpeta))) {
    const rel = `${carpeta}/${nombre}`;
    if (statSync(join(raiz, rel)).isDirectory()) {
      if (rel === "src/tests") continue;
      recorrer(raiz, rel, salida);
    } else if (TEXTO.test(nombre) && !ES_PRUEBA.test(nombre)) {
      salida.push(rel);
    }
  }
}

/** Archivos que viajan dentro de la app: `index.html`, la configuración de Vite, `src/` y `public/`. */
export function listarArchivosDeLaApp(raiz: string): string[] {
  const archivos = ["index.html", "vite.config.ts"];
  for (const carpeta of ["src", "public"]) {
    try {
      recorrer(raiz, carpeta, archivos);
    } catch {
      // `public/` puede no existir todavía.
    }
  }
  return archivos;
}
