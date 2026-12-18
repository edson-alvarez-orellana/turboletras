// @QA: la página compilada abre en un navegador limpio y no pide nada fuera de su origen.
import { expect, test } from "@playwright/test";

test("la página de inicio muestra TurboLetras, el lema y 'En construcción'", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("heading", { level: 1, name: "TurboLetras" })).toBeVisible();
  await expect(page.getByText("Lee mejor, jugando.")).toBeVisible();
  await expect(page.getByText("En construcción")).toBeVisible();
});

test("no hace ninguna petición fuera de su propio origen", async ({ page, baseURL }) => {
  const ajenas: string[] = [];
  page.on("request", (r) => {
    const url = r.url();
    if (!url.startsWith(baseURL ?? "") && !url.startsWith("data:") && !url.startsWith("blob:")) {
      ajenas.push(url);
    }
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(ajenas).toEqual([]);
});

test("no muestra errores en la consola", async ({ page }) => {
  const errores: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errores.push(m.text());
  });
  page.on("pageerror", (e) => errores.push(e.message));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(errores).toEqual([]);
});
