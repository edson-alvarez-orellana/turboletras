// Servidor mínimo de prueba: sirve `dist/` aplicando las reglas de `public/_headers`,
// como lo hace Cloudflare Pages (fusiona las reglas que coinciden y vuelve a index.html en rutas de la app).
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { extname, join, normalize } from "node:path";

const TIPOS: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
};

type Regla = { patron: RegExp; cabeceras: [string, string][] };

function leerReglas(texto: string): Regla[] {
  const reglas: Regla[] = [];
  let actual: Regla | null = null;
  for (const crudo of texto.split(/\r?\n/)) {
    if (!crudo.trim() || crudo.trim().startsWith("#")) continue;
    if (/^\S/.test(crudo)) {
      const ruta = crudo
        .trim()
        .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*");
      actual = { patron: new RegExp(`^${ruta}$`), cabeceras: [] };
      reglas.push(actual);
    } else if (actual) {
      const i = crudo.indexOf(":");
      actual.cabeceras.push([crudo.slice(0, i).trim(), crudo.slice(i + 1).trim()]);
    }
  }
  return reglas;
}

export async function servirDistConCabeceras(
  raiz = process.cwd(),
): Promise<{ url: string; cerrar: () => Promise<void>; publicarVersionNueva: () => void }> {
  const dist = join(raiz, "dist");
  const reglas = leerReglas(readFileSync(join(raiz, "public", "_headers"), "utf8"));
  let version = 0;
  const servidor: Server = createServer((req, res) => {
    const ruta = decodeURIComponent((req.url ?? "/").split("?")[0] ?? "/");
    let archivo = normalize(join(dist, ruta));
    if (!archivo.startsWith(dist)) {
      res.writeHead(403).end();
      return;
    }
    if (!existsSync(archivo) || statSync(archivo).isDirectory()) archivo = join(dist, "index.html");
    const cab: Record<string, string> = {
      "Content-Type": TIPOS[extname(archivo)] ?? "application/octet-stream",
    };
    for (const r of reglas) {
      if (!r.patron.test(ruta)) continue;
      for (const [k, v] of r.cabeceras) cab[k] = cab[k] ? `${cab[k]}, ${v}` : v;
    }
    let cuerpo = readFileSync(archivo);
    // Simula un despliegue nuevo: el mismo Service Worker con otro contenido.
    if (ruta === "/sw.js" && version > 0)
      cuerpo = Buffer.from(`${cuerpo.toString("utf8")}\n// version-${version}`);
    res.writeHead(200, cab).end(cuerpo);
  });
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  const dir = servidor.address();
  if (!dir || typeof dir === "string") throw new Error("Sin puerto");
  return {
    url: `http://127.0.0.1:${dir.port}`,
    // `close()` solo corta las conexiones inactivas con un pedido ya atendido. Un socket que
    // Chromium abrió por adelantado (preconexión) y nunca usó lo deja esperando sin límite,
    // mientras la página sigue abierta: la prueba se colgaba hasta el tiempo máximo (CI).
    // Por eso, después de dejar de aceptar conexiones, se cortan todas las que quedan.
    cerrar: () =>
      new Promise((ok) => {
        servidor.close(() => ok());
        servidor.closeAllConnections();
      }),
    publicarVersionNueva: () => {
      version += 1;
    },
  };
}
