// @QA Bolt 009: perfiles guardados en el dispositivo y entrada segun cuantos perfiles hay.
// Selectores fijados para @Builder: ver el informe de @QA (testids avatar-inicio y avatar-tarjeta).
// Bolt 017: «entrar a inicio» ahora es llegar a la ruta (/inicio); el apodo, el avatar
// (avatar-inicio, mismo testid) y «Cambiar de perfil» están en la pestaña Perfil (/perfil). El aviso
// «el curso llega pronto» pasó a la franja «Unidad 1: Guía visual. Llega pronto» de la ruta.
// Bolt 020: la franja pasa a ser la de la Unidad 2 («Unidad 2: Adiós a las regresiones. Llega pronto»).
// Bolt 018: «¡Perfil creado!» ya no tiene «Continuar»; aquí se usa el enlace «Más tarde», que lleva
// a la ruta como antes («Ir al punto de partida» abre el test).
import { expect, type Page, test } from "@playwright/test";
import {
  accion,
  bienvenida,
  crearConLaInterfaz,
  leerBase,
  quienEres,
  romperBase,
  sembrarPerfiles,
  tarjeta,
} from "./ayudas-perfiles";
import { asegurarPerfil, esperarRuta, franjaUnidad2, irAPerfil } from "./ayudas-ruta";

function vigilarErrores(page: Page) {
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errores.push(m.text());
  });
  return errores;
}

/** Llega a la ruta y abre la pestaña Perfil con ese apodo (Bolt 017). */
async function inicioVisible(page: Page, apodo: string) {
  await esperarRuta(page);
  await irAPerfil(page, apodo);
}

async function listoElSw(page: Page) {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
}

test.describe("Historia 1: crear un perfil que se conserva", () => {
  test("crear -> «¡Perfil creado!» -> Continuar -> inicio con avatar y apodo, sin errores", async ({
    page,
  }) => {
    const errores = vigilarErrores(page);
    await page.goto("/");
    await page.getByRole("link", { name: "Empezar" }).click();
    await page.getByRole("radio", { name: "Gato" }).check();
    await page.getByLabel("Tu apodo").fill("  Mateo  ");
    await page.getByRole("button", { name: "Listo" }).click();

    await expect(page.getByRole("heading", { level: 2, name: "¡Perfil creado!" })).toBeVisible();
    await expect(page.getByTestId("avatar-creado")).toHaveAttribute("data-avatar", "gato");
    await expect(page.getByText(/Por ahora tu perfil no se guarda/)).toHaveCount(0);
    await accion(page, "Más tarde").click();

    await expect(page).toHaveURL(/\/inicio$/);
    await expect(franjaUnidad2(page)).toBeVisible();
    await inicioVisible(page, "Mateo");
    await expect(page.getByTestId("avatar-inicio")).toHaveAttribute("data-avatar", "gato");
    await expect(accion(page, "Cambiar de perfil")).toBeVisible();
    expect(errores).toEqual([]);
  });

  test("el perfil se guarda con los valores iniciales y un identificador único", async ({
    page,
  }) => {
    await crearConLaInterfaz(page, "Mateo", "León");
    const datos = await page.evaluate(async () => {
      const db: IDBDatabase = await new Promise((ok, mal) => {
        const r = indexedDB.open("lectura_datos");
        r.onsuccess = () => ok(r.result);
        r.onerror = () => mal(r.error);
      });
      const filas: Record<string, unknown>[] = await new Promise((ok, mal) => {
        const r = db.transaction("perfiles").objectStore("perfiles").getAll();
        r.onsuccess = () => ok(r.result);
        r.onerror = () => mal(r.error);
      });
      db.close();
      return filas;
    });
    expect(datos).toHaveLength(1);
    expect(datos[0]).toMatchObject({
      apodo: "Mateo",
      avatar: "leon",
      meta_diaria_min: 5,
      tamano_letra: "normal",
      tema: "auto",
      genero_preferido: "mezclar",
      recordatorio_respaldo: true,
      racha_actual: 0,
      racha_maxima: 0,
      xp_total: 0,
      ultimo_respaldo: null,
    });
    expect(String(datos[0]?.id)).toMatch(/^[0-9a-f-]{36}$/i);
  });

  test("pide almacenamiento persistente una vez al crear el primer perfil, sin ningún aviso", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __persist: number };
      w.__persist = 0;
      Object.defineProperty(navigator.storage, "persist", {
        configurable: true,
        value: async () => {
          w.__persist++;
          return false; // el navegador lo niega: nada debe cambiar para la persona
        },
      });
    });
    await crearConLaInterfaz(page, "Mateo");
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __persist: number }).__persist))
      .toBe(1);
    await expect(page.getByText(/persistente|almacenamiento/i)).toHaveCount(0);
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toBeVisible();
  });

  test("si el navegador no soporta persist, crear el perfil funciona igual", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator.storage, "persist", { configurable: true, value: undefined });
    });
    const errores = vigilarErrores(page);
    await crearConLaInterfaz(page, "Mateo");
    expect(errores).toEqual([]);
    expect((await leerBase(page)).perfiles).toHaveLength(1);
  });

  test("recargar tras crear entra directo a inicio con el mismo perfil", async ({ page }) => {
    await crearConLaInterfaz(page, "Mateo", "Panda");
    await accion(page, "Más tarde").click();
    await expect(page).toHaveURL(/\/inicio$/);
    await page.goto("/");
    await expect(page).toHaveURL(/\/inicio$/);
    await inicioVisible(page, "Mateo");
    await expect(page.getByTestId("avatar-inicio")).toHaveAttribute("data-avatar", "panda");
    await expect(bienvenida(page)).toHaveCount(0);
  });

  test("también funciona sin conexión tras la primera carga", async ({ page, context }) => {
    const errores = vigilarErrores(page);
    await listoElSw(page);
    await crearConLaInterfaz(page, "Mateo", "Rana");
    await accion(page, "Más tarde").click();
    await context.setOffline(true);
    await page.goto("/");
    await expect(page).toHaveURL(/\/inicio$/);
    await inicioVisible(page, "Mateo");
    await expect(page.getByTestId("avatar-inicio")).toHaveAttribute("data-avatar", "rana");
    await page.reload();
    await inicioVisible(page, "Mateo");
    expect(errores).toEqual([]);
  });

  for (const variante of ["mateo", " Mateo ", "Matéo", "MATEO"]) {
    test(`apodo repetido «${variante}»: avisa, no crea y conserva lo escrito`, async ({ page }) => {
      await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
      await page.goto("/crear");
      await page.getByRole("radio", { name: "Panda" }).check();
      await page.getByLabel("Tu apodo").fill(variante);
      await page.getByRole("button", { name: "Listo" }).click();
      await expect(
        page.getByText("Ya hay un perfil con ese apodo en este dispositivo"),
      ).toBeVisible();
      await expect(page.getByLabel("Tu apodo")).toHaveValue(variante);
      await expect(page.getByRole("radio", { name: "Panda" })).toBeChecked();
      await expect(page.getByRole("heading", { level: 2, name: "Crea tu perfil" })).toBeVisible();
      expect((await leerBase(page)).perfiles).toHaveLength(1);
    });
  }

  test("un apodo parecido pero distinto («Mateo2») sí se crea", async ({ page }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await crearConLaInterfaz(page, "Mateo2");
    expect((await leerBase(page)).perfiles).toHaveLength(2);
  });

  test("con 8 perfiles, «Crea tu perfil» avisa del máximo, cómo liberar espacio y no deja crear otro", async ({
    page,
  }) => {
    await sembrarPerfiles(
      page,
      Array.from({ length: 8 }, (_, i) => ({ apodo: `Perfil${i + 1}` })),
    );
    await page.goto("/crear");
    await expect(page.getByText(/máximo/i).first()).toBeVisible();
    await expect(page.getByRole("main")).toContainText(/borrar/i);
    await page.getByLabel("Tu apodo").fill("Noveno");
    const listo = page.getByRole("button", { name: "Listo" });
    if (await listo.isEnabled()) await listo.click();
    await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toHaveCount(0);
    expect((await leerBase(page)).perfiles).toHaveLength(8);
  });

  test("con 7 perfiles todavía se puede crear el octavo y sin aviso de máximo", async ({
    page,
  }) => {
    await sembrarPerfiles(
      page,
      Array.from({ length: 7 }, (_, i) => ({ apodo: `Perfil${i + 1}` })),
    );
    await page.goto("/crear");
    await expect(page.getByText(/máximo de/i)).toHaveCount(0);
    await crearConLaInterfaz(page, "Octavo");
    expect((await leerBase(page)).perfiles).toHaveLength(8);
  });

  test("falla el guardado: mensaje claro con Reintentar, formulario intacto, sin errores técnicos", async ({
    page,
  }) => {
    const errores = vigilarErrores(page);
    await page.goto("/");
    await page.getByRole("link", { name: "Empezar" }).click();
    await page.getByRole("radio", { name: "Búho" }).check();
    await page.getByLabel("Tu apodo").fill("Mateo");
    await romperBase(page);
    await page.getByRole("button", { name: "Listo" }).click();

    await expect(accion(page, "Reintentar")).toBeVisible();
    await expect(
      page.getByRole("alert").or(page.getByRole("status")).filter({ hasText: /\S/ }).first(),
    ).toBeVisible();
    await expect(page.getByLabel("Tu apodo")).toHaveValue("Mateo");
    await expect(page.getByRole("radio", { name: "Búho" })).toBeChecked();
    await expect(page.getByRole("heading", { level: 2, name: "Crea tu perfil" })).toBeVisible();
    await expect(page.getByText(/VersionError|IDBDatabase|DOMException|undefined/)).toHaveCount(0);

    // Reintentar sigue sin romper la app (la base sigue bloqueada) y no pierde lo escrito.
    await accion(page, "Reintentar").click();
    await expect(accion(page, "Reintentar")).toBeVisible();
    await expect(page.getByLabel("Tu apodo")).toHaveValue("Mateo");
    expect(errores).toEqual([]);
  });

  test("apodo con marcas se muestra como texto en «Perfil creado», en Perfil y en «¿Quién eres?»", async ({
    page,
  }) => {
    await crearConLaInterfaz(page, "<b>Hola</b>");
    await expect(page.getByText("<b>Hola</b>", { exact: true })).toBeVisible();
    await accion(page, "Más tarde").click();
    await inicioVisible(page, "<b>Hola</b>");
    await expect(page.locator("main b", { hasText: /^Hola$/ })).toHaveCount(0);

    await page.goto("/crear");
    await page.getByLabel("Tu apodo").fill("Sol 😀");
    await page.getByRole("button", { name: "Listo" }).click();
    await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toBeVisible();
    await page.goto("/");
    await expect(quienEres(page)).toBeVisible();
    await expect(tarjeta(page, "<b>Hola</b>")).toBeVisible();
    await expect(tarjeta(page, "Sol 😀")).toBeVisible();
    await expect(page.locator("main b", { hasText: /^Hola$/ })).toHaveCount(0);
  });
});

test.describe("Historia 2: entrar con el perfil correcto", () => {
  test("sin perfiles, «/» muestra la Bienvenida", async ({ page }) => {
    await page.goto("/");
    await expect(bienvenida(page)).toBeVisible();
  });

  test("con un perfil, «/» entra directo a inicio sin pasar por la Bienvenida", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana", avatar: "pulpo" }]);
    await page.goto("/");
    await expect(page).toHaveURL(/\/inicio$/);
    await inicioVisible(page, "Ana");
    await expect(page.getByTestId("avatar-inicio")).toHaveAttribute("data-avatar", "pulpo");
    await expect(bienvenida(page)).toHaveCount(0);
  });

  test("con dos perfiles, «/» muestra «¿Quién eres?» con una tarjeta por perfil y «+ Nuevo perfil»", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [
      { apodo: "Ana", avatar: "pulpo" },
      { apodo: "Beto", avatar: "rana" },
    ]);
    await page.goto("/");
    await expect(quienEres(page)).toBeVisible();
    await expect(tarjeta(page, "Ana")).toHaveCount(1);
    await expect(tarjeta(page, "Beto")).toHaveCount(1);
    await expect(page.getByTestId("avatar-tarjeta")).toHaveCount(2);
    await expect(page.getByTestId("avatar-tarjeta").nth(0)).toHaveAttribute("data-avatar", "pulpo");
    await expect(page.getByTestId("avatar-tarjeta").nth(1)).toHaveAttribute("data-avatar", "rana");
    await expect(accion(page, "+ Nuevo perfil")).toBeVisible();
  });

  test("las tarjetas van del perfil más antiguo al más reciente", async ({ page }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }, { apodo: "Carla" }]);
    await page.goto("/");
    await expect(quienEres(page)).toBeVisible();
    const nombres = await page
      .getByTestId("avatar-tarjeta")
      .evaluateAll((els) =>
        els.map((e) => (e.closest("a, button") as HTMLElement).textContent ?? ""),
      );
    expect(nombres.map((t) => /Ana|Beto|Carla/.exec(t)?.[0])).toEqual(["Ana", "Beto", "Carla"]);
  });

  test("tocar una tarjeta entra a inicio con ese perfil", async ({ page }) => {
    await sembrarPerfiles(page, [
      { apodo: "Ana", avatar: "pulpo" },
      { apodo: "Beto", avatar: "rana" },
    ]);
    await page.goto("/");
    await tarjeta(page, "Beto").click();
    await expect(page).toHaveURL(/\/inicio$/);
    await inicioVisible(page, "Beto");
    await expect(page.getByTestId("avatar-inicio")).toHaveAttribute("data-avatar", "rana");
    await expect(page.getByRole("main").getByText("Ana", { exact: true })).toHaveCount(0);
  });

  test("con teclado (Tab y Enter) se elige una tarjeta", async ({ page }) => {
    await sembrarPerfiles(page, [
      { apodo: "Ana", avatar: "pulpo" },
      { apodo: "Beto", avatar: "rana" },
    ]);
    await page.goto("/");
    await expect(quienEres(page)).toBeVisible();
    let enfocado = "";
    for (let i = 0; i < 8 && !/Beto/.test(enfocado); i++) {
      await page.keyboard.press("Tab");
      enfocado = await page.evaluate(() => document.activeElement?.textContent ?? "");
    }
    expect(enfocado).toMatch(/Beto/);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/inicio$/);
    await inicioVisible(page, "Beto");
  });

  test("«Cambiar de perfil» lleva a «¿Quién eres?» si hay varios", async ({ page }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await page.goto("/");
    await tarjeta(page, "Ana").click();
    await asegurarPerfil(page, "Ana");
    await accion(page, "Cambiar de perfil").click();
    await expect(quienEres(page)).toBeVisible();
  });

  test("«Cambiar de perfil» lleva a «Crea tu perfil» si hay uno solo, y crear otro funciona", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }]);
    await page.goto("/");
    await asegurarPerfil(page, "Ana");
    await accion(page, "Cambiar de perfil").click();
    await expect(page.getByRole("heading", { level: 2, name: "Crea tu perfil" })).toBeVisible();
    await page.getByLabel("Tu apodo").fill("Luna");
    await page.getByRole("button", { name: "Listo" }).click();
    await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toBeVisible();
    await page.goto("/");
    await expect(quienEres(page)).toBeVisible();
    await expect(page.getByTestId("avatar-tarjeta")).toHaveCount(2);
  });

  test("«+ Nuevo perfil» lleva a «Crea tu perfil»", async ({ page }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await page.goto("/");
    await accion(page, "+ Nuevo perfil").click();
    await expect(page.getByRole("heading", { level: 2, name: "Crea tu perfil" })).toBeVisible();
  });

  test("«/inicio» sin perfil activo y con varios perfiles lleva a «¿Quién eres?»", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await page.goto("/inicio");
    await expect(quienEres(page)).toBeVisible();
  });

  test("recargar «/inicio» con varios perfiles lleva a «¿Quién eres?», nunca a una pantalla vacía", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await page.goto("/");
    await tarjeta(page, "Ana").click();
    await expect(page).toHaveURL(/\/inicio$/);
    await page.reload();
    await expect(quienEres(page)).toBeVisible();
  });

  test("«/inicio» sin perfiles lleva a la Bienvenida", async ({ page }) => {
    await page.goto("/inicio");
    await expect(bienvenida(page)).toBeVisible();
  });

  test("«/?leccion=3» y «/xyz» ignoran la dirección y siguen las reglas de entrada", async ({
    page,
  }) => {
    await page.goto("/?leccion=3");
    await expect(bienvenida(page)).toBeVisible();
    await page.goto("/xyz");
    await expect(bienvenida(page)).toBeVisible();

    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await page.goto("/?leccion=3");
    await expect(quienEres(page)).toBeVisible();
    await page.goto("/xyz");
    await expect(quienEres(page)).toBeVisible();
  });

  // Ajuste Bolt 011: «/importar» es ahora la pantalla «Importar respaldo».
  test("«Ya tengo un respaldo» lleva a «Importar respaldo»", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Ya tengo un respaldo" }).click();
    await expect(page).toHaveURL(/\/importar$/);
    await expect(page.getByRole("heading", { name: "Importar respaldo" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Esto llega pronto" })).toHaveCount(0);
  });

  test("«Ya tengo un perfil en este equipo» lleva a «¿Quién eres?» cuando hay perfiles", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await page.goto("/elegir");
    await expect(quienEres(page)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Esto llega pronto" })).toHaveCount(0);
  });

  test("«/elegir» sin perfiles ya no muestra «Esto llega pronto»", async ({ page }) => {
    await page.goto("/elegir");
    await expect(page.getByRole("heading", { name: "Esto llega pronto" })).toHaveCount(0);
    await expect(page.getByRole("heading").first()).toBeVisible();
  });

  test("si la lista no se puede leer, muestra un mensaje con Reintentar y no borra nada", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana", conDatos: true }, { apodo: "Beto" }]);
    await romperBase(page);
    const errores = vigilarErrores(page);
    await page.goto("/");
    await expect(accion(page, "Reintentar")).toBeVisible();
    await expect(bienvenida(page)).toHaveCount(0);
    await expect(quienEres(page)).toHaveCount(0);
    await accion(page, "Reintentar").click();
    await expect(accion(page, "Reintentar")).toBeVisible();
    expect(errores).toEqual([]);

    // Nada se borró: la base sigue con todo (se abre sin forzar versión).
    const contenido = await leerBase(page);
    expect(contenido.perfiles.map((p) => p.apodo).sort()).toEqual(["Ana", "Beto"]);
    expect(contenido.sesiones).toBe(2);
    expect(contenido.respuestas).toBe(2);
  });

  test("dos pestañas: la segunda crea un perfil y la primera lo ve al recargar, sin duplicados", async ({
    page,
    context,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }]);
    await page.goto("/");
    await expect(page).toHaveURL(/\/inicio$/);

    const otra = await context.newPage();
    await crearConLaInterfaz(otra, "Luna");
    await otra.close();

    await page.goto("/");
    await expect(quienEres(page)).toBeVisible();
    await expect(page.getByTestId("avatar-tarjeta")).toHaveCount(2);
    await expect(tarjeta(page, "Luna")).toHaveCount(1);
    await expect(tarjeta(page, "Ana")).toHaveCount(1);
  });

  test("la entrada sin parámetros, sin peticiones externas y sin errores con perfiles guardados", async ({
    page,
    baseURL,
  }) => {
    const ajenas: string[] = [];
    page.on("request", (r) => {
      const u = r.url();
      if (!u.startsWith(baseURL ?? "") && !u.startsWith("data:") && !u.startsWith("blob:"))
        ajenas.push(u);
    });
    const errores = vigilarErrores(page);
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await page.goto("/");
    await tarjeta(page, "Ana").click();
    await page.waitForLoadState("networkidle");
    expect(ajenas).toEqual([]);
    expect(errores).toEqual([]);
  });
});
