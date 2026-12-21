// @QA Bolt 008: lo que se publica (`dist/`) no ejecuta texto como código ni apunta a otros sitios.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const r = join(dir, n);
    return statSync(r).isDirectory() ? archivos(r) : [r];
  });
}
const dist = join(process.cwd(), "dist");
const propios = () => archivos(dist).filter((f) => /\.(js|html|css|webmanifest)$/.test(f));

test("dist/ existe y trae el Service Worker y el manifiesto", () => {
  const nombres = archivos(dist).map((f) => f.slice(dist.length + 1).replace(/\\/g, "/"));
  expect(nombres).toContain("sw.js");
  expect(nombres).toContain("manifest.webmanifest");
  expect(nombres).toContain("_headers");
});

test("el código propio no usa eval ni new Function", () => {
  for (const f of propios().filter((f) => f.includes("assets") || f.endsWith("sw.js"))) {
    const t = readFileSync(f, "utf8");
    expect(t, f).not.toMatch(/\beval\s*\(/);
    expect(t, f).not.toMatch(/new\s+Function\s*\(/);
  }
});

test("el HTML y el manifiesto no apuntan a otros sitios", () => {
  for (const f of propios().filter((f) => /\.(html|webmanifest|css)$/.test(f))) {
    const t = readFileSync(f, "utf8");
    expect(t, f).not.toMatch(/(?:src|href|url\()\s*=?\s*["']?https?:\/\//i);
  }
});
