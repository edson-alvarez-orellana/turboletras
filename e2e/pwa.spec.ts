// @QA Bolt 008: instalación, uso sin conexión y aviso de versión nueva.
import { expect, type Page, test } from "@playwright/test";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

async function listoElSw(page: Page) {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // La primera recarga ya queda controlada por el Service Worker.
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
}

test("el manifiesto está enlazado y sus íconos se pueden descargar", async ({ page, request }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(href).toBeTruthy();
  const r = await request.get(href as string);
  expect(r.ok()).toBe(true);
  const m = await r.json();
  expect(m).toMatchObject({
    name: "TurboLetras",
    lang: "es",
    display: "standalone",
    start_url: "/",
  });
  for (const i of m.icons) expect((await request.get(i.src)).ok(), i.src).toBe(true);
});

test("registra el Service Worker y la app sigue funcionando si no se puede registrar", async ({
  page,
}) => {
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.route("**/sw.js", (r) => r.abort());
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Hola, soy Safy" })).toBeVisible();
  await page.getByRole("link", { name: "Empezar" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Crea tu perfil" })).toBeVisible();
  expect(errores).toEqual([]);
});

test("sin conexión abre en /, /crear y /importar, con Nunito y sin errores", async ({
  page,
  context,
}) => {
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errores.push(m.text());
  });
  await listoElSw(page);
  await context.setOffline(true);
  for (const [ruta, titulo] of [
    ["/", "Hola, soy Safy"],
    ["/crear", "Crea tu perfil"],
    ["/importar", "Importar respaldo"], // Ajuste Bolt 011: antes «Esto llega pronto»
  ] as const) {
    await page.goto(ruta);
    await expect(page.getByRole("heading", { name: titulo })).toBeVisible();
    const nunito = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].some((f) => f.family.includes("Nunito") && f.status === "loaded");
    });
    expect(nunito, ruta).toBe(true);
  }
  expect(errores).toEqual([]);
});

test("el Service Worker no pide nada fuera de su origen", async ({ page, baseURL, context }) => {
  const ajenas: string[] = [];
  context.on("request", (r) => {
    if (!r.url().startsWith(baseURL ?? "") && !/^(data|blob):/.test(r.url())) ajenas.push(r.url());
  });
  await listoElSw(page);
  await page.waitForLoadState("networkidle");
  expect(ajenas).toEqual([]);
});

test("avisa de una versión nueva, con botón accesible, y no recarga sola", async ({ page }) => {
  const sitio = await servirDistConCabeceras();
  try {
    await page.goto(`${sitio.url}/`);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await page.evaluate(() => {
      (window as unknown as { __marca: string }).__marca = "sin-recargar";
    });
    sitio.publicarVersionNueva();
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg?.update();
    });
    const aviso = page.getByRole("status").filter({ hasText: "Hay una versión nueva" });
    await expect(aviso).toBeVisible({ timeout: 15_000 });
    // No se recargó por su cuenta.
    expect(await page.evaluate(() => (window as unknown as { __marca?: string }).__marca)).toBe(
      "sin-recargar",
    );
    const boton = aviso.getByRole("button", { name: "Actualizar" });
    expect((await boton.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(43.5);
    await boton.focus();
    await expect(boton).toBeFocused();
    // Al actualizar, la página se recarga con la versión nueva.
    await boton.click();
    await expect
      .poll(
        () =>
          page
            .evaluate(() => (window as unknown as { __marca?: string }).__marca)
            // Mientras la página se recarga, el contexto desaparece: cuenta como recargada.
            .catch(() => undefined),
        { timeout: 15_000 },
      )
      .toBeUndefined();
    await expect(page.getByRole("heading", { level: 1, name: "Hola, soy Safy" })).toBeVisible();
  } finally {
    await sitio.cerrar();
  }
});
