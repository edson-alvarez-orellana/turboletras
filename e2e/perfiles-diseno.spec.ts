// @QA Bolt 009: accesibilidad y diseno de las pantallas nuevas (¿Quién eres?, inicio, aviso de máximo, borrar).
// Bolt 017: /inicio es la ruta y lo de antes está en la pestaña Perfil; se miden las dos y el cuadro
// de borrar se abre desde Perfil.
// Bolt 018: «¡Perfil creado!» ya no tiene «Continuar»; aquí se usa el enlace «Más tarde», que lleva
// a la ruta como antes («Ir al punto de partida» abre el test).
import { expect, type Page, test } from "@playwright/test";
import {
  abrirCuadroBorrar,
  accion,
  crearConLaInterfaz,
  esperarCuadroBorrar,
  focoEnTitulo,
  medir,
  quienEres,
  sembrarPerfiles,
  tarjeta,
} from "./ayudas-perfiles";
import { asegurarPerfil, esperarRuta, irAPerfil } from "./ayudas-ruta";

const ANCHOS = [360, 768, 1280];

async function pantallas(page: Page): Promise<[string, () => Promise<void>, string?][]> {
  return [
    [
      "¿Quién eres?",
      async () => {
        await page.goto("/");
        await expect(quienEres(page)).toBeVisible();
      },
    ],
    [
      "inicio",
      async () => {
        await page.goto("/");
        await tarjeta(page, "Ana").click();
        await esperarRuta(page);
      },
    ],
    [
      "Perfil",
      async () => {
        await page.goto("/");
        await tarjeta(page, "Ana").click();
        await esperarRuta(page);
        await irAPerfil(page, "Ana");
      },
    ],
    [
      "Crea tu perfil con el máximo alcanzado",
      async () => {
        await page.goto("/crear");
        await expect(page.getByText(/máximo/i).first()).toBeVisible();
      },
    ],
    [
      "confirmación de borrar",
      async () => {
        await page.goto("/");
        await tarjeta(page, "Ana").click();
        await asegurarPerfil(page, "Ana");
        await abrirCuadroBorrar(page);
      },
      "[role=alertdialog]",
    ],
  ];
}

for (const ancho of ANCHOS) {
  test(`a ${ancho} px: sin scroll horizontal, controles de 44 px o más y todo dentro de la pantalla`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: 800 });
    // 8 perfiles: sirven para ¿Quién eres?, inicio, el máximo y el cuadro de borrar.
    await sembrarPerfiles(
      page,
      ["Ana", ...Array.from({ length: 7 }, (_, i) => `Perfil${i + 1}`)].map((apodo) => ({ apodo })),
    );
    for (const [nombre, ir, raiz] of await pantallas(page)) {
      await ir();
      const m = await medir(page, raiz);
      expect(m, `${nombre} a ${ancho}px`).toMatchObject({ sx: false, chicos: [], fuera: [] });
    }
  });
}

test("«¡Perfil creado!» cabe a 360 px, sin scroll horizontal y con controles de 44 px o más", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await crearConLaInterfaz(page, "Abcdefghijklmnop");
  const m = await medir(page);
  expect(m).toMatchObject({ sx: false, chicos: [], fuera: [] });
});

test("cada pantalla nueva recibe el foco en su título al abrirse", async ({ page }) => {
  await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
  await page.goto("/");
  await expect(quienEres(page)).toBeFocused();
  await tarjeta(page, "Ana").click();
  await esperarRuta(page);
  await focoEnTitulo(page);
  await irAPerfil(page, "Ana");
  await focoEnTitulo(page);
  await accion(page, "Cambiar de perfil").click();
  await expect(quienEres(page)).toBeFocused();
  await accion(page, "+ Nuevo perfil").click();
  await expect(page.getByRole("heading", { level: 2, name: "Crea tu perfil" })).toBeFocused();
  await page.getByLabel("Tu apodo").fill("Luna");
  await page.getByRole("button", { name: "Listo" }).click();
  await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toBeFocused();
  await accion(page, "Más tarde").click();
  await focoEnTitulo(page);
});

test("Tab recorre «¿Quién eres?» en orden: tarjetas de la primera a la última y «+ Nuevo perfil»", async ({
  page,
}) => {
  await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }, { apodo: "Carla" }]);
  await page.goto("/");
  await expect(quienEres(page)).toBeFocused();
  const orden: string[] = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    const t = await page.evaluate(() => (document.activeElement?.textContent ?? "").trim());
    const marca = /Ana|Beto|Carla|Nuevo perfil/.exec(t)?.[0];
    if (marca && !orden.includes(marca)) orden.push(marca);
  }
  expect(orden).toEqual(["Ana", "Beto", "Carla", "Nuevo perfil"]);
});

test("las tarjetas y los controles muestran un anillo de foco visible", async ({ page }) => {
  await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
  await page.goto("/");
  await expect(quienEres(page)).toBeFocused();
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Tab");
    const anillo = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement | null;
      if (!e || /^H[1-6]$/.test(e.tagName)) return true;
      const s = getComputedStyle(e);
      return s.outlineStyle !== "none" && Number.parseFloat(s.outlineWidth) >= 2;
    });
    expect(anillo, `Tab ${i + 1}`).toBe(true);
  }
});

test("los mensajes de error se anuncian: el aviso de apodo repetido está en una región viva", async ({
  page,
}) => {
  await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
  await page.goto("/crear");
  await page.getByLabel("Tu apodo").fill("mateo");
  await page.getByRole("button", { name: "Listo" }).click();
  const aviso = page.getByText("Ya hay un perfil con ese apodo en este dispositivo");
  await expect(aviso).toBeVisible();
  const enRegion = await aviso.evaluate(
    (e) => !!e.closest("[role=status], [role=alert], [aria-live]"),
  );
  expect(enRegion).toBe(true);
});

test("el cuadro de borrar devuelve el foco a quien lo abrió y se anuncia como diálogo de alerta", async ({
  page,
}) => {
  await sembrarPerfiles(page, [{ apodo: "Ana" }]);
  await page.goto("/");
  await asegurarPerfil(page, "Ana");
  // Bolt 026: «Borrar este perfil» está en Ajustes.
  await accion(page, /^(⚙\s*)?Ajustes$/).click();
  await expect(page).toHaveURL(/\/ajustes$/);
  const abridor = accion(page, "Borrar este perfil");
  await abridor.focus();
  await page.keyboard.press("Enter");
  const d = await esperarCuadroBorrar(page);
  await expect(d).toHaveAccessibleName(/Borrar el perfil de Ana/);
  await page.keyboard.press("Escape");
  await expect(d).toHaveCount(0);
  await expect(abridor).toBeFocused();
});
