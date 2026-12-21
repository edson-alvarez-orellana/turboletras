// Genera los íconos de la PWA desde el logo aprobado, con el Chromium de Playwright (sin dependencias nuevas).
// Uso: node scripts/generar-iconos.mjs
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const fuente = readFileSync("public/fonts/nunito-latin-wght-normal.woff2").toString("base64");

/** Dibuja el logo: cuadrado violeta, T blanca y punto rojo. `radio` redondea; `margen` reduce el contenido. */
const html = (lado, radio, escala) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:N;font-weight:200 1000;src:url(data:font/woff2;base64,${fuente}) format("woff2")}
html,body{margin:0;background:transparent}
.i{width:${lado}px;height:${lado}px;background:#6d3fd6;border-radius:${radio}px;position:relative;overflow:hidden;
display:grid;place-items:center}
.c{width:${lado * escala}px;height:${lado * escala}px;position:relative;display:grid;place-items:center}
.t{font:900 ${lado * escala * 0.82}px/1 N;color:#fff;margin-top:-${lado * escala * 0.04}px}
.p{position:absolute;right:${lado * escala * 0.12}px;bottom:${lado * escala * 0.12}px;width:${lado * escala * 0.2}px;
height:${lado * escala * 0.2}px;border-radius:50%;background:#e11d48;border:${lado * escala * 0.045}px solid #fff}
</style><div class="i"><div class="c"><span class="t">T</span><i class="p"></i></div></div>`;

const iconos = [
  ["icon-192.png", 192, 0.22, 0.9],
  ["icon-512.png", 512, 0.22, 0.9],
  // Maskable: cuadrado completo y contenido dentro del 80 % central (zona segura).
  ["icon-maskable-512.png", 512, 0, 0.62],
  // iPhone: cuadrado completo (iOS redondea solo).
  ["apple-touch-icon.png", 180, 0, 0.72],
];

mkdirSync("public/icons", { recursive: true });
const carpeta = join(tmpdir(), "turboletras-iconos");
mkdirSync(carpeta, { recursive: true });
const nav = await chromium.launch();
for (const [nombre, lado, radio, escala] of iconos) {
  const pagina = await nav.newPage({ viewport: { width: lado, height: lado } });
  const archivo = join(carpeta, `${nombre}.html`);
  writeFileSync(archivo, html(lado, Math.round(lado * radio), escala));
  await pagina.goto(pathToFileURL(archivo).href);
  await pagina.evaluate(() => document.fonts.ready);
  await pagina.screenshot({ path: join("public/icons", nombre), omitBackground: true });
  await pagina.close();
  console.log("OK", nombre);
}
await nav.close();
rmSync(carpeta, { recursive: true, force: true });
