// @QA Bolt 008: la app compilada, servida con las cabeceras de `public/_headers`, funciona sin violar la CSP.
import { expect, test } from "@playwright/test";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

let url = "";
let cerrar: () => Promise<void> = async () => {};
test.beforeAll(async () => {
  ({ url, cerrar } = await servirDistConCabeceras());
});
test.afterAll(async () => {
  await cerrar();
});

test("el servidor de prueba entrega las cabeceras de seguridad", async ({ request }) => {
  const r = await request.get(`${url}/`);
  expect(r.headers()["content-security-policy"]).toContain("default-src 'self'");
  expect(r.headers()["x-content-type-options"]).toBe("nosniff");
  const sw = await request.get(`${url}/sw.js`);
  expect(sw.headers()["cache-control"]).toMatch(/no-cache|max-age=0/);
});

test("recorrido completo y uso sin conexión sin violaciones de CSP ni errores", async ({
  page,
  context,
}) => {
  const problemas: string[] = [];
  page.on("pageerror", (e) => problemas.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") problemas.push(m.text());
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) =>
      console.error(`CSP: ${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  await page.goto(`${url}/`);
  await expect(page.getByRole("heading", { level: 1, name: "Hola, soy Safy" })).toBeVisible();
  await page.getByRole("link", { name: "Empezar" }).click();
  await page.getByRole("radio", { name: "Gato" }).check();
  await page.getByLabel("Tu apodo").fill("Mateo");
  await page.getByRole("button", { name: "Listo" }).click();
  await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.goto(`${url}/crear`);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.goto(`${url}/crear`);
  await expect(page.getByRole("heading", { name: "Crea tu perfil" })).toBeVisible();
  expect(problemas).toEqual([]);
});
