// @QA Bolt 009, historia 3: borrar un perfil (igual para todos; respaldo previo llega en el Bolt 010).
// Bolt 017: «Borrar este perfil» pasó del inicio a la pestaña Perfil (/perfil); /inicio muestra la
// ruta. Tras «Continuar» o tras entrar a un perfil se abre Perfil con la barra antes de borrar, y
// «entra directo a ese perfil» ahora significa: llega a la ruta y en Perfil está su apodo.
// Bolt 018: «¡Perfil creado!» ya no tiene «Continuar»; aquí se usa el enlace «Más tarde», que lleva
// a la ruta como antes («Ir al punto de partida» abre el test).
// Bolt 026: con el perfil abierto, «Borrar este perfil» está en Ajustes (abrirCuadroBorrar entra
// desde Perfil).
import { expect, type Page, test } from "@playwright/test";
import {
  abrirCuadroBorrar,
  accion,
  bienvenida,
  crearConLaInterfaz,
  cuadroBorrar,
  irAAjustesSiEstaEnPerfil,
  leerBase,
  quienEres,
  romperBase,
  sembrarPerfiles,
  tarjeta,
} from "./ayudas-perfiles";
import { esperarRuta, irAPerfil, tituloRuta } from "./ayudas-ruta";

const dialogo = cuadroBorrar;
const borrarEste = (page: Page) => accion(page, "Borrar este perfil");

async function entrarComo(page: Page, apodo: string) {
  await page.goto("/");
  // «/» lee IndexedDB antes de pintar: se espera a «¿Quién eres?» o a la entrada directa a la ruta.
  await expect(quienEres(page).or(tituloRuta(page))).toBeVisible();
  if (await quienEres(page).isVisible()) await tarjeta(page, apodo).click();
  await esperarRuta(page);
  await irAPerfil(page, apodo);
}

async function borrarConfirmando(page: Page, apodo: string) {
  await abrirCuadroBorrar(page);
  await expect(dialogo(page)).toContainText(`¿Borrar el perfil de ${apodo}?`);
  await dialogo(page).getByRole("button", { name: "Borrar" }).click();
}

test.describe("el enlace «Borrar este perfil»", () => {
  // Bolt 026: en el perfil ya abierto, «Borrar este perfil» vive al final de Ajustes (no en Perfil).
  test("está en «¡Perfil creado!» y en Ajustes, como acción secundaria", async ({ page }) => {
    await crearConLaInterfaz(page, "Mateo");
    await expect(borrarEste(page)).toBeVisible();
    // Bolt 018: las acciones de «¡Perfil creado!» son «Ir al punto de partida» y «Más tarde».
    await expect(accion(page, "Ir al punto de partida")).toBeVisible();
    await expect(accion(page, "Más tarde")).toBeVisible();
    await accion(page, "Más tarde").click();
    await esperarRuta(page);
    // La ruta y Perfil no ofrecen borrar: eso vive en Ajustes.
    await expect(borrarEste(page)).toHaveCount(0);
    await irAPerfil(page, "Mateo");
    await expect(borrarEste(page)).toHaveCount(0);
    await page
      .getByRole("main")
      .getByRole("link", { name: /^(⚙\s*)?Ajustes$/ })
      .or(page.getByRole("main").getByRole("button", { name: /^(⚙\s*)?Ajustes$/ }))
      .click();
    await expect(page).toHaveURL(/\/ajustes$/);
    await expect(borrarEste(page)).toBeVisible();
    // No compite con lo principal: no es el primer control de la pantalla.
    const primero = await page.evaluate(() => {
      const e = document.querySelector("main a, main button") as HTMLElement | null;
      return e?.textContent?.trim() ?? "";
    });
    expect(primero).not.toMatch(/Borrar este perfil/);
  });

  test("tocarlo no borra nada todavía: pide confirmación", async ({ page }) => {
    await crearConLaInterfaz(page, "Mateo");
    await borrarEste(page).click();
    await expect(dialogo(page)).toBeVisible();
    expect((await leerBase(page)).perfiles).toHaveLength(1);
  });
});

test.describe("el cuadro de confirmación", () => {
  test("muestra el texto, Cancelar con el foco inicial y Borrar", async ({ page }) => {
    await crearConLaInterfaz(page, "Mateo");
    await borrarEste(page).click();
    const d = dialogo(page);
    await expect(d).toBeVisible();
    await expect(d).toContainText("¿Borrar el perfil de Mateo?");
    await expect(d).toContainText(/Se borra todo su progreso y no se puede deshacer/);
    await expect(d.getByRole("button", { name: "Cancelar" })).toBeFocused();
    await expect(d.getByRole("button", { name: "Borrar", exact: true })).toBeVisible();
  });

  test("el apodo con marcas aparece como texto en el cuadro", async ({ page }) => {
    await crearConLaInterfaz(page, "<b>Hola</b>");
    await abrirCuadroBorrar(page);
    await expect(dialogo(page)).toContainText("¿Borrar el perfil de <b>Hola</b>?");
    await expect(dialogo(page).locator("b", { hasText: /^Hola$/ })).toHaveCount(0);
  });

  test("Cancelar no borra nada, cierra el cuadro y devuelve el foco a quien lo abrió", async ({
    page,
  }) => {
    await crearConLaInterfaz(page, "Mateo");
    await abrirCuadroBorrar(page);
    await dialogo(page).getByRole("button", { name: "Cancelar" }).click();
    await expect(dialogo(page)).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toBeVisible();
    await expect(borrarEste(page)).toBeFocused();
    expect((await leerBase(page)).perfiles).toHaveLength(1);
  });

  test("Escape cierra el cuadro sin borrar y devuelve el foco", async ({ page }) => {
    await crearConLaInterfaz(page, "Mateo");
    await accion(page, "Más tarde").click();
    await esperarRuta(page);
    await irAPerfil(page, "Mateo");
    await abrirCuadroBorrar(page);
    await page.keyboard.press("Escape");
    await expect(dialogo(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/ajustes$/);
    await expect(borrarEste(page)).toBeFocused();
    expect((await leerBase(page)).perfiles).toHaveLength(1);
  });

  test("tocar fuera del cuadro lo cierra sin borrar", async ({ page }) => {
    await crearConLaInterfaz(page, "Mateo");
    await abrirCuadroBorrar(page);
    await page.mouse.click(2, 2);
    await expect(dialogo(page)).toHaveCount(0);
    expect((await leerBase(page)).perfiles).toHaveLength(1);
  });

  test("atrapa el foco: Tab y Mayús+Tab no salen del cuadro", async ({ page }) => {
    await crearConLaInterfaz(page, "Mateo");
    // El cuadro se abre tras consultar si hay datos: primero se espera a que esté listo.
    await abrirCuadroBorrar(page);
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      const dentro = await page.evaluate(
        () => !!document.activeElement?.closest("[role=alertdialog]"),
      );
      expect(dentro, `Tab ${i + 1}`).toBe(true);
    }
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Shift+Tab");
      const dentro = await page.evaluate(
        () => !!document.activeElement?.closest("[role=alertdialog]"),
      );
      expect(dentro, `Mayús+Tab ${i + 1}`).toBe(true);
    }
  });

  // Bolt 010: con datos el cuadro suma «Guardar un respaldo antes»; el resto (texto, Cancelar, Borrar) es igual.
  test("la confirmación es la misma con y sin datos, salvo la oferta de respaldo con datos", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto", conDatos: true }]);
    const textoDe = async (apodo: string) => {
      await entrarComo(page, apodo);
      // innerText no reintenta: se lee solo cuando el cuadro ya está listo (abre completo).
      const d = await abrirCuadroBorrar(page);
      await expect(d).toContainText(/progreso/i);
      const t = (await d.innerText()).replace(new RegExp(apodo, "gi"), "X");
      await page.keyboard.press("Escape");
      await expect(d).toHaveCount(0);
      return t;
    };
    const sinDatos = await textoDe("Ana");
    const conDatos = await textoDe("Beto");
    expect(sinDatos).not.toMatch(/respaldo/i);
    expect(conDatos).toMatch(/guardar un respaldo antes/i);
    const plano = (t: string) =>
      t
        .replace(/guardar un respaldo antes/i, "")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
    expect(plano(conDatos)).toBe(plano(sinDatos));
    expect(conDatos).toMatch(/Cancelar/i);
    expect(conDatos).toMatch(/Borrar/i);
  });
});

test.describe("el borrado", () => {
  test("Borrar elimina el perfil y recargar no lo trae de vuelta", async ({ page }) => {
    await crearConLaInterfaz(page, "Mateo");
    await borrarConfirmando(page, "Mateo");
    await expect(bienvenida(page)).toBeVisible();
    expect((await leerBase(page)).perfiles).toHaveLength(0);
    await page.reload();
    await expect(bienvenida(page)).toBeVisible();
    await page.goto("/");
    await expect(bienvenida(page)).toBeVisible();
  });

  test("borra el perfil con datos sembrados, con todo su progreso, sesiones, respuestas y medallas", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [
      { apodo: "Ana", conDatos: true },
      { apodo: "Beto", conDatos: true },
    ]);
    const antes = await leerBase(page);
    expect(antes).toMatchObject({
      progreso_leccion: 4,
      sesiones: 4,
      respuestas: 4,
      medallas_perfil: 2,
    });
    await entrarComo(page, "Ana");
    await borrarConfirmando(page, "Ana");

    // Queda Beto, con todos sus datos intactos.
    await esperarRuta(page);
    await irAPerfil(page, "Beto");
    const despues = await leerBase(page);
    expect(despues.perfiles.map((p) => p.apodo)).toEqual(["Beto"]);
    expect(despues).toMatchObject({
      progreso_leccion: 2,
      sesiones: 2,
      respuestas: 2,
      medallas_perfil: 1,
    });
  });

  test("con 8 perfiles, borrar uno permite crear otro", async ({ page }) => {
    await sembrarPerfiles(
      page,
      Array.from({ length: 8 }, (_, i) => ({ apodo: `Perfil${i + 1}` })),
    );
    await page.goto("/");
    await tarjeta(page, "Perfil8").click();
    await esperarRuta(page);
    await irAPerfil(page, "Perfil8");
    await borrarConfirmando(page, "Perfil8");
    await expect(quienEres(page)).toBeVisible();
    await crearConLaInterfaz(page, "Nuevo");
    expect((await leerBase(page)).perfiles).toHaveLength(8);
  });

  test("el apodo de un perfil borrado puede usarse de nuevo", async ({ page }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await entrarComo(page, "Ana");
    await borrarConfirmando(page, "Ana");
    // Se espera a que termine el borrado (entra directo a Beto) antes de navegar a otra pantalla.
    await esperarRuta(page);
    await irAPerfil(page, "Beto");
    await crearConLaInterfaz(page, "Ana");
    expect((await leerBase(page)).perfiles.map((p) => p.apodo).sort()).toEqual(["Ana", "Beto"]);
  });
});

test.describe("destino tras borrar", () => {
  test("destino con 1 perfil: queda sin perfiles y vuelve a la Bienvenida", async ({ page }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }]);
    await entrarComo(page, "Ana");
    await borrarConfirmando(page, "Ana");
    await expect(bienvenida(page)).toBeVisible();
    await expect(page.getByTestId("avatar-inicio")).toHaveCount(0);
  });

  test("destino con 2 perfiles: queda uno y entra directo a ese perfil; recargar lo confirma", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto", avatar: "rana" }]);
    await entrarComo(page, "Ana");
    await borrarConfirmando(page, "Ana");
    await esperarRuta(page);
    await irAPerfil(page, "Beto");
    await expect(page.getByTestId("avatar-inicio")).toHaveAttribute("data-avatar", "rana");
    await page.goto("/");
    await esperarRuta(page);
    await irAPerfil(page, "Beto");
    await expect(page.getByText("Ana", { exact: true })).toHaveCount(0);
  });

  test("destino con 3 perfiles: quedan dos y aparece «¿Quién eres?» sin el borrado", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }, { apodo: "Carla" }]);
    await entrarComo(page, "Ana");
    await borrarConfirmando(page, "Ana");
    await expect(quienEres(page)).toBeVisible();
    await expect(page.getByTestId("avatar-tarjeta")).toHaveCount(2);
    await expect(tarjeta(page, "Ana")).toHaveCount(0);
    await page.reload();
    await expect(quienEres(page)).toBeVisible();
    await expect(page.getByTestId("avatar-tarjeta")).toHaveCount(2);
  });

  test("atrás del navegador tras borrar el perfil activo no muestra el perfil borrado", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }, { apodo: "Carla" }]);
    await entrarComo(page, "Ana");
    await borrarConfirmando(page, "Ana");
    await expect(quienEres(page)).toBeVisible();
    await page.goBack();
    await expect(quienEres(page)).toBeVisible();
    await expect(page.getByText("Ana", { exact: true })).toHaveCount(0);
    await expect(page.getByTestId("avatar-inicio")).toHaveCount(0);
  });

  test("atrás del navegador tras borrar el único perfil lleva a la Bienvenida (nunca al perfil borrado)", async ({
    page,
  }) => {
    await crearConLaInterfaz(page, "Mateo");
    await accion(page, "Más tarde").click();
    await esperarRuta(page);
    await irAPerfil(page, "Mateo");
    await borrarConfirmando(page, "Mateo");
    await expect(bienvenida(page)).toBeVisible();
    await page.goBack();
    await expect(page.getByText("Mateo", { exact: true })).toHaveCount(0);
    await expect(page.getByTestId("avatar-inicio")).toHaveCount(0);
  });
});

test.describe("bordes del borrado", () => {
  test("falla el borrado: mensaje con Reintentar, el perfil sigue y la app no se rompe", async ({
    page,
  }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errores.push(m.text());
    });
    await sembrarPerfiles(page, [{ apodo: "Ana", conDatos: true }]);
    await entrarComo(page, "Ana");
    // Se llega a Ajustes antes de romper la base: al navegar con la base rota la app (con razón)
    // pasa a «No pudimos abrir tus datos».
    await irAAjustesSiEstaEnPerfil(page);
    await romperBase(page);
    await borrarConfirmando(page, "Ana");

    await expect(accion(page, "Reintentar")).toBeVisible();
    await expect(page.getByText(/IDBDatabase|DOMException|VersionError/)).toHaveCount(0);
    await accion(page, "Reintentar").click();
    await expect(accion(page, "Reintentar")).toBeVisible();

    const contenido = await leerBase(page);
    expect(contenido.perfiles.map((p) => p.apodo)).toEqual(["Ana"]);
    expect(contenido).toMatchObject({ sesiones: 2, respuestas: 2, medallas_perfil: 1 });
    expect(errores).toEqual([]);
  });

  test("dos pestañas: borrar en una con el perfil abierto en otra no rompe la segunda", async ({
    page,
    context,
  }) => {
    const errores: string[] = [];
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }, { apodo: "Carla" }]);
    await entrarComo(page, "Ana");

    const otra = await context.newPage();
    otra.on("pageerror", (e) => errores.push(e.message));
    await entrarComo(otra, "Ana");

    await borrarConfirmando(page, "Ana");
    await expect(quienEres(page)).toBeVisible();

    // La otra pestaña todavía muestra a Ana; al usarla debe llevarte a «¿Quién eres?», sin romperse.
    await abrirCuadroBorrar(otra);
    await cuadroBorrar(otra).getByRole("button", { name: "Borrar", exact: true }).click();
    await expect(quienEres(otra)).toBeVisible();
    await expect(otra.getByTestId("avatar-tarjeta")).toHaveCount(2);
    expect(errores).toEqual([]);
    expect((await leerBase(page)).perfiles.map((p) => p.apodo)).toEqual(["Beto", "Carla"]);
  });

  test("dos pestañas: al volver a usar el perfil borrado en la otra pestaña, va a «¿Quién eres?»", async ({
    page,
    context,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }, { apodo: "Carla" }]);
    await entrarComo(page, "Ana");
    const otra = await context.newPage();
    await entrarComo(otra, "Ana");
    await borrarConfirmando(page, "Ana");
    await expect(quienEres(page)).toBeVisible();

    await accion(otra, "Cambiar de perfil").click();
    await expect(quienEres(otra)).toBeVisible();
    await expect(tarjeta(otra, "Ana")).toHaveCount(0);
  });
});
