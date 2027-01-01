// @QA Bolt 010, historia 2: «Guardar un respaldo antes» dentro del cuadro de borrar perfil.
// Bolt 017: tras borrar, «entra directo a Beto» se comprueba en la ruta y en su pestaña Perfil.
import { expect, type Page, test } from "@playwright/test";
import {
  abrirCuadroBorrar,
  accion,
  cuadroBorrar,
  irAAjustesSiEstaEnPerfil,
  leerBase,
  romperBase,
  sembrarPerfiles,
} from "./ayudas-perfiles";
import {
  cambiarModoCompartir,
  entrarComo,
  leerDescarga,
  liberarCompartir,
  llamadasCompartir,
  respaldosPorApodo,
  sembrarConDatosReales,
  simularCompartir,
} from "./ayudas-respaldo";
import { esperarRuta, irAPerfil } from "./ayudas-ruta";

const dialogo = cuadroBorrar;
const borrarEste = (page: Page) => accion(page, "Borrar este perfil");
const oferta = (page: Page) =>
  dialogo(page).getByRole("button", { name: "Guardar un respaldo antes" });
const botonBorrar = (page: Page) =>
  dialogo(page).getByRole("button", { name: "Borrar", exact: true });
const guardadoEnCuadro = (page: Page) => dialogo(page).getByText("Respaldo guardado");

async function abrirCuadro(page: Page, apodo: string) {
  await entrarComo(page, apodo);
  await abrirCuadroBorrar(page);
  await expect(dialogo(page)).toContainText(`¿Borrar el perfil de ${apodo}?`);
}

test.describe("oferta de respaldo en el cuadro de borrar", () => {
  test("perfil CON datos: aparece «Guardar un respaldo antes» y el foco inicial sigue en Cancelar", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Ana"]);
    await abrirCuadro(page, "Ana");
    await expect(oferta(page)).toBeVisible();
    await expect(dialogo(page).getByRole("button", { name: "Cancelar" })).toBeFocused();
    await expect(botonBorrar(page)).toBeVisible();
    // Sigue habiendo una sola confirmación: no aparece un segundo paso ni un campo de texto.
    await expect(dialogo(page).getByRole("textbox")).toHaveCount(0);
  });

  test("perfil con solo XP (sin sesiones) también ofrece el respaldo", async ({ page }) => {
    await simularCompartir(page, "sin");
    await sembrarPerfiles(page, [{ apodo: "Ana", xp: 15 }]);
    await abrirCuadro(page, "Ana");
    await expect(oferta(page)).toBeVisible();
  });

  test("perfil SIN datos: el cuadro es el de siempre, sin oferta de respaldo", async ({ page }) => {
    await simularCompartir(page, "sin");
    await sembrarPerfiles(page, [{ apodo: "Ana" }]);
    await abrirCuadro(page, "Ana");
    await expect(oferta(page)).toHaveCount(0);
    await expect(dialogo(page)).not.toContainText(/respaldo/i);
    await expect(dialogo(page).getByRole("button", { name: "Cancelar" })).toBeFocused();
  });

  test("si no se puede saber si hay datos (error al consultar), se ofrece igual (ante la duda, se ofrece)", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await sembrarPerfiles(page, [{ apodo: "Ana" }]);
    await entrarComo(page, "Ana");
    // Se llega a Ajustes antes de romper la base: al navegar con la base rota la app (con razón)
    // pasa a «No pudimos abrir tus datos».
    await irAAjustesSiEstaEnPerfil(page);
    await romperBase(page);
    await abrirCuadroBorrar(page);
    await expect(oferta(page)).toBeVisible();
  });
});

test.describe("guardar el respaldo desde el cuadro", () => {
  test("al terminar bien el cuadro dice «Respaldo guardado», NO borra nada y sigue abierto con el mismo Borrar", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Ana", "Beto"]);
    await abrirCuadro(page, "Ana");
    const [descarga] = await Promise.all([page.waitForEvent("download"), oferta(page).click()]);
    const { archivo } = await leerDescarga(descarga);
    expect(archivo.perfiles.map((p) => p.perfil.apodo)).toEqual(["Ana"]);

    await expect(guardadoEnCuadro(page)).toBeVisible();
    await expect(dialogo(page)).toBeVisible();
    const contenido = await leerBase(page);
    expect(contenido.perfiles.map((p) => p.apodo).sort()).toEqual(["Ana", "Beto"]);
    expect(contenido).toMatchObject({ sesiones: 4, respuestas: 6, medallas_perfil: 4 });
    const marcas = await respaldosPorApodo(page);
    expect(marcas.Ana).not.toBeNull();
    expect(marcas.Beto).toBeNull();

    // El borrado se confirma con el mismo botón de siempre y borra al perfil con sus datos.
    await botonBorrar(page).click();
    await esperarRuta(page);
    await irAPerfil(page, "Beto");
    const despues = await leerBase(page);
    expect(despues.perfiles.map((p) => p.apodo)).toEqual(["Beto"]);
    expect(despues).toMatchObject({ sesiones: 2, respuestas: 3, medallas_perfil: 2 });
  });

  test("con la hoja de compartir: se comparte el archivo del perfil y el cuadro lo dice", async ({
    page,
  }) => {
    await simularCompartir(page, "ok");
    await sembrarConDatosReales(page, ["Ana"]);
    await abrirCuadro(page, "Ana");
    await oferta(page).click();
    await expect(guardadoEnCuadro(page)).toBeVisible();
    const llamadas = await llamadasCompartir(page);
    expect(llamadas).toHaveLength(1);
    expect(llamadas[0]?.nombre).toMatch(/^lectura-respaldo-ana-\d{4}-\d{2}-\d{2}\.json$/);
    expect((await leerBase(page)).perfiles).toHaveLength(1);
  });

  test("cancelar la hoja de compartir: el perfil sigue intacto, el cuadro abierto y se puede reintentar, cancelar o borrar", async ({
    page,
  }) => {
    await simularCompartir(page, "abort");
    await sembrarConDatosReales(page, ["Ana", "Beto"]);
    await abrirCuadro(page, "Ana");
    await oferta(page).click();
    await expect.poll(async () => (await llamadasCompartir(page)).length).toBe(1);
    // La cancelación termina unos instantes después de llamar a share: se espera a que deje de estar ocupado.
    await expect(oferta(page)).not.toHaveAttribute("aria-disabled", "true");
    await page.waitForTimeout(300);
    await expect(dialogo(page)).toBeVisible();
    await expect(guardadoEnCuadro(page)).toHaveCount(0);
    expect((await leerBase(page)).perfiles).toHaveLength(2);
    expect((await respaldosPorApodo(page)).Ana).toBeNull();

    // Reintentar con éxito.
    await cambiarModoCompartir(page, "ok");
    await oferta(page).click();
    await expect(guardadoEnCuadro(page)).toBeVisible();
    expect((await respaldosPorApodo(page)).Ana).not.toBeNull();
  });

  test("cancelar la hoja y luego Cancelar o Escape cierran el cuadro sin borrar", async ({
    page,
  }) => {
    await simularCompartir(page, "abort");
    await sembrarConDatosReales(page, ["Ana"]);
    await abrirCuadro(page, "Ana");
    await oferta(page).click();
    await expect.poll(async () => (await llamadasCompartir(page)).length).toBe(1);
    // Mientras está ocupado Escape no hace nada: se espera a que termine la cancelación.
    await expect(oferta(page)).not.toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");
    await expect(dialogo(page)).toHaveCount(0);
    expect((await leerBase(page)).perfiles).toHaveLength(1);
    await expect(borrarEste(page)).toBeFocused();
  });

  test("si falla la entrega: el perfil sigue, el cuadro sigue abierto, hay un mensaje claro y se puede borrar igual", async ({
    page,
  }) => {
    await simularCompartir(page, "error");
    await sembrarConDatosReales(page, ["Ana", "Beto"]);
    await abrirCuadro(page, "Ana");
    await oferta(page).click();
    await expect(dialogo(page).getByRole("alert")).toBeVisible();
    await expect(dialogo(page).getByText(/NotAllowedError|DOMException/)).toHaveCount(0);
    await expect(guardadoEnCuadro(page)).toHaveCount(0);
    expect((await leerBase(page)).perfiles).toHaveLength(2);
    expect((await respaldosPorApodo(page)).Ana).toBeNull();

    // Borrar igual, sin respaldo.
    await botonBorrar(page).click();
    await esperarRuta(page);
    await irAPerfil(page, "Beto");
    expect((await leerBase(page)).perfiles.map((p) => p.apodo)).toEqual(["Beto"]);
  });

  test("con el respaldo en curso el cuadro está ocupado: no se cierra ni se borra hasta que termine", async ({
    page,
  }) => {
    await simularCompartir(page, "lento");
    await sembrarConDatosReales(page, ["Ana"]);
    await abrirCuadro(page, "Ana");
    await oferta(page).click();
    await expect.poll(async () => (await llamadasCompartir(page)).length).toBe(1);

    // Escape, Cancelar, tocar fuera y Borrar no hacen nada mientras está ocupado.
    await page.keyboard.press("Escape");
    await expect(dialogo(page)).toBeVisible();
    await dialogo(page).getByRole("button", { name: "Cancelar" }).click({ force: true });
    await expect(dialogo(page)).toBeVisible();
    await page.mouse.click(2, 2);
    await expect(dialogo(page)).toBeVisible();
    await botonBorrar(page).click({ force: true });
    await expect(dialogo(page)).toBeVisible();
    expect((await leerBase(page)).perfiles).toHaveLength(1);
    await expect(oferta(page)).toHaveAttribute("aria-disabled", "true");

    // Al terminar, vuelve a funcionar y dice «Respaldo guardado».
    await liberarCompartir(page);
    await expect(guardadoEnCuadro(page)).toBeVisible();
    await expect(dialogo(page)).toBeVisible();
    expect((await leerBase(page)).perfiles).toHaveLength(1);
    await page.keyboard.press("Escape");
    await expect(dialogo(page)).toHaveCount(0);
  });

  test("doble toque en «Guardar un respaldo antes»: un solo archivo", async ({ page }) => {
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Ana"]);
    await abrirCuadro(page, "Ana");
    let descargas = 0;
    page.on("download", () => descargas++);
    await oferta(page).dblclick();
    await expect(guardadoEnCuadro(page)).toBeVisible();
    await page.waitForTimeout(800);
    expect(descargas).toBe(1);
  });

  test("el foco se mantiene dentro del cuadro con la oferta (Tab y Mayús+Tab no salen)", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Ana"]);
    await abrirCuadro(page, "Ana");
    for (const tecla of ["Tab", "Shift+Tab"]) {
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press(tecla);
        const dentro = await page.evaluate(
          () => !!document.activeElement?.closest("[role=alertdialog]"),
        );
        expect(dentro, `${tecla} ${i + 1}`).toBe(true);
      }
    }
  });
});
