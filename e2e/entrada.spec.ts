// @QA Bolt 007: Bienvenida, Crear perfil y Perfil creado en un navegador real (sin guardar nada).
// Bolt 017: al recargar se entra a la ruta (/inicio); el apodo se comprueba en la pestaña Perfil.
// Bolt 018: «¡Perfil creado!» ya no tiene «Continuar»; aquí se usa el enlace «Más tarde», que lleva
// a la ruta como antes («Ir al punto de partida» abre el test).
import { expect, type Page, test } from "@playwright/test";
import { esperarRuta, irAPerfil } from "./ayudas-ruta";

const LEMA = "Lee mejor, jugando.";

// Ajuste Bolt 009: con perfiles guardados, «/» ya no abre la Bienvenida; se entra directo a «Crea tu perfil».
// El camino «Bienvenida -> Empezar» sigue cubierto en las pruebas de la Bienvenida.
async function crear(page: Page, apodo: string, avatar?: string) {
  await page.goto("/crear");
  if (avatar) await page.getByRole("radio", { name: avatar }).check();
  await page.getByLabel("Tu apodo").fill(apodo);
}

test.describe("Bienvenida", () => {
  test("muestra a Safy, el título, el lema, los accesos y la nota de privacidad", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hola, soy Safy" })).toBeVisible();
    await expect(page.getByText(LEMA)).toBeVisible();
    await expect(page.getByTestId("safy")).toBeVisible();
    await expect(page.getByRole("link", { name: "Empezar" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ya tengo un respaldo" })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Ya tengo un perfil en este equipo" }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Tu progreso se guarda solo en este dispositivo. No pedimos correo ni contraseña.",
      ),
    ).toBeVisible();
  });

  test("Empezar abre Crear perfil y Atrás del navegador vuelve a la Bienvenida", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Empezar" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Crea tu perfil" })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1, name: "Hola, soy Safy" })).toBeVisible();
  });

  // Ajuste Bolt 011: «/importar» ya no es «Esto llega pronto»: es la pantalla «Importar respaldo».
  test("«Ya tengo un respaldo» lleva a «Importar respaldo» y se puede volver", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Ya tengo un respaldo" }).click();
    await expect(page).toHaveURL(/\/importar$/);
    await expect(page.getByRole("heading", { name: "Importar respaldo" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Esto llega pronto" })).toHaveCount(0);
    await page.getByRole("link", { name: /Volver/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Hola, soy Safy" })).toBeVisible();
  });

  test("«Ya tengo un perfil en este equipo» lleva a /elegir, que ya no es «Esto llega pronto»", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Ya tengo un perfil en este equipo" }).click();
    await expect(page).toHaveURL(/\/elegir$/);
    await expect(page.getByRole("heading", { name: "Esto llega pronto" })).toHaveCount(0);
  });

  test("ignora los parámetros de la dirección (D-32) y las rutas desconocidas", async ({
    page,
  }) => {
    await page.goto("/?leccion=3");
    await expect(page.getByRole("heading", { level: 1, name: "Hola, soy Safy" })).toBeVisible();
    await page.goto("/xyz");
    await expect(page.getByRole("heading", { level: 1, name: "Hola, soy Safy" })).toBeVisible();
  });
});

test.describe("Crear perfil", () => {
  test("empieza con el zorro elegido, Listo apagado y sin mensajes", async ({ page }) => {
    await page.goto("/crear");
    await expect(page.getByRole("radio", { name: "Zorro" })).toBeChecked();
    await expect(page.getByTestId("vista-previa")).toHaveAttribute("data-avatar", "zorro");
    await expect(page.getByRole("button", { name: "Listo" })).toBeDisabled();
    await expect(page.getByRole("status")).toHaveText("");
    await expect(page.getByText("Usa un apodo, no tu nombre completo.")).toBeVisible();
    await expect(page.getByText("Sin correo, sin contraseña y sin edad.")).toBeVisible();
  });

  test("la validación en vivo sigue la regla de 2 a 16 letras", async ({ page }) => {
    await page.goto("/crear");
    const campo = page.getByLabel("Tu apodo");
    const estado = page.getByRole("status");
    const listo = page.getByRole("button", { name: "Listo" });

    await campo.fill("A");
    await expect(estado).toHaveText("Escribe al menos 2 letras.");
    await expect(listo).toBeDisabled();

    await campo.fill("Al");
    await expect(estado).toHaveText("¡Buen apodo!");
    await expect(listo).toBeEnabled();

    await campo.fill("a".repeat(16));
    await expect(estado).toHaveText("¡Buen apodo!");
    await expect(listo).toBeEnabled();

    await campo.fill("a".repeat(17));
    await expect(estado).toHaveText("Máximo 16 letras (17 ahora).");
    await expect(listo).toBeDisabled();

    await campo.fill("   ");
    await expect(estado).toHaveText("");
    await expect(listo).toBeDisabled();
  });

  test("el campo corta en 20 letras al pegar un texto largo y avisa", async ({ page }) => {
    await page.goto("/crear");
    const campo = page.getByLabel("Tu apodo");
    await campo.fill("x".repeat(40));
    await expect(campo).toHaveValue("x".repeat(20));
    await expect(page.getByRole("status")).toHaveText("Máximo 16 letras (20 ahora).");
  });

  test("los mensajes se anuncian a lectores de pantalla (aria-live educado)", async ({ page }) => {
    await page.goto("/crear");
    const estado = page.getByRole("status");
    await expect(estado).toHaveAttribute("aria-live", "polite");
    const campo = page.getByLabel("Tu apodo");
    await expect(campo).toHaveAccessibleDescription(/Usa un apodo, no tu nombre completo\./);
  });

  test("los avatares se eligen con el toque y con el teclado, y la vista previa cambia", async ({
    page,
  }) => {
    await page.goto("/crear");
    await expect(page.getByRole("radio")).toHaveCount(12);
    await page.getByRole("radio", { name: "Gato" }).check();
    await expect(page.getByTestId("vista-previa")).toHaveAttribute("data-avatar", "gato");

    await page.getByRole("radio", { name: "Zorro" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "Panda" })).toBeChecked();
    await expect(page.getByTestId("vista-previa")).toHaveAttribute("data-avatar", "panda");
  });

  test("el anillo de foco se ve en el apodo, en un avatar y en Listo", async ({ page }) => {
    await page.goto("/crear");
    const anillo = async (selector: string) =>
      page.locator(selector).evaluate((e) => {
        const cs = getComputedStyle(e);
        const outer = e.closest("label") ? getComputedStyle(e.closest("label") as Element) : cs;
        return [cs, outer].some(
          (s) => s.outlineStyle !== "none" && Number.parseFloat(s.outlineWidth) >= 2,
        );
      });
    await page.getByLabel("Tu apodo").focus();
    expect(await anillo("input[type=text]")).toBe(true);
    await page.getByRole("radio", { name: "Zorro" }).focus();
    await page.keyboard.press("Tab"); // sale del grupo de avatares
    await page.keyboard.press("Shift+Tab");
    expect(await anillo("input[type=radio]:checked")).toBe(true);
  });

  test("con un apodo válido, Listo o Enter llevan a «¡Perfil creado!» con el avatar y el apodo", async ({
    page,
  }) => {
    await crear(page, "  Mateo  ", "Gato");
    await page.getByRole("button", { name: "Listo" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "¡Perfil creado!" })).toBeVisible();
    await expect(page.getByText("Mateo", { exact: true })).toBeVisible();
    await expect(page.getByTestId("avatar-creado")).toHaveAttribute("data-avatar", "gato");
    // Ajuste Bolt 009: el perfil ya se guarda; hay «Continuar» y desaparece el aviso de «no se guarda».
    await expect(page.getByText(/Por ahora tu perfil no se guarda/)).toHaveCount(0);
    // Bolt 018: «Continuar» pasó a ser «Ir al punto de partida» y el enlace «Más tarde».
    await expect(
      page
        .getByRole("button", { name: "Ir al punto de partida" })
        .or(page.getByRole("link", { name: "Ir al punto de partida" })),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Más tarde" })).toBeVisible();

    await crear(page, "Luna");
    await page.getByLabel("Tu apodo").press("Enter");
    await expect(page.getByRole("heading", { level: 2, name: "¡Perfil creado!" })).toBeVisible();
    await expect(page.getByTestId("avatar-creado")).toHaveAttribute("data-avatar", "zorro");
  });

  test("Enter no hace nada si el apodo no es válido", async ({ page }) => {
    await page.goto("/crear");
    await page.getByLabel("Tu apodo").fill("A");
    await page.getByLabel("Tu apodo").press("Enter");
    await expect(page.getByRole("heading", { level: 2, name: "Crea tu perfil" })).toBeVisible();
  });

  test("cambiar de avatar después de escribir el apodo conserva el apodo", async ({ page }) => {
    await crear(page, "Sofi");
    await page.getByRole("radio", { name: "León" }).check();
    await expect(page.getByLabel("Tu apodo")).toHaveValue("Sofi");
    await page.getByRole("button", { name: "Listo" }).click();
    await expect(page.getByTestId("avatar-creado")).toHaveAttribute("data-avatar", "leon");
  });
});

test.describe("Perfil creado", () => {
  test("muestra el apodo como texto, nunca como HTML", async ({ page }) => {
    await crear(page, "<b>Hola</b>");
    await page.getByRole("button", { name: "Listo" }).click();
    await expect(page.getByText("<b>Hola</b>", { exact: true })).toBeVisible();
    await expect(page.locator("main b", { hasText: /^Hola$/ })).toHaveCount(0);
  });

  test("el avatar cabe en su tarjeta, alineado a la izquierda del apodo", async ({ page }) => {
    await crear(page, "Edson", "Conejo");
    await page.getByRole("button", { name: "Listo" }).click();
    const av = await page.getByTestId("avatar-creado").boundingBox();
    const tarjeta = await page
      .getByTestId("avatar-creado")
      .locator("xpath=ancestor::div[2]")
      .boundingBox();
    const apodo = await page.getByText("Edson", { exact: true }).boundingBox();
    expect(av && tarjeta && apodo).toBeTruthy();
    if (!av || !tarjeta || !apodo) return;
    expect(av.width).toBeLessThanOrEqual(64);
    expect(av.height).toBeLessThanOrEqual(64);
    expect(av.y).toBeGreaterThanOrEqual(tarjeta.y);
    expect(av.y + av.height).toBeLessThanOrEqual(tarjeta.y + tarjeta.height);
    expect(av.x + av.width).toBeLessThanOrEqual(apodo.x);
  });

  test("acepta tildes, ñ y emojis", async ({ page }) => {
    await crear(page, "Ñandú 😀");
    await page.getByRole("button", { name: "Listo" }).click();
    await expect(page.getByText("Ñandú 😀", { exact: true })).toBeVisible();
  });

  // Ajuste Bolt 009: antes «al recargar no queda nada guardado y vuelve a la Bienvenida». Ahora el perfil se
  // guarda: recargar entra directo a inicio (la prueba completa vive en perfiles.spec.ts). Lo que sigue
  // valiendo: nada del perfil va a localStorage ni sessionStorage.
  test("al recargar el perfil se conserva y no se usa localStorage ni sessionStorage", async ({
    page,
  }) => {
    await crear(page, "Mateo");
    await page.getByRole("button", { name: "Listo" }).click();
    await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toBeVisible();
    await page.goto("/");
    await esperarRuta(page);
    await irAPerfil(page, "Mateo");
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  });

  test("volver atrás desde «Perfil creado» regresa a Crear perfil sin errores", async ({
    page,
  }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await crear(page, "Mateo");
    await page.getByRole("button", { name: "Listo" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "¡Perfil creado!" })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("heading", { level: 2, name: "Crea tu perfil" })).toBeVisible();
    expect(errores).toEqual([]);
  });
});

test.describe("Diseño responsivo y accesibilidad", () => {
  const rutas = ["/", "/crear", "/importar", "/elegir"];
  for (const ancho of [360, 768, 1280]) {
    test(`a ${ancho} px: sin scroll horizontal, todo dentro de la pantalla y controles de 44 px o más`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: 800 });
      for (const ruta of rutas) {
        await page.goto(ruta);
        await expect(page.getByRole("heading").first()).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        const m = await page.evaluate(() => {
          const W = innerWidth;
          const chicos: string[] = [];
          const fuera: string[] = [];
          for (const e of document.querySelectorAll("a, button, input[type=text], label")) {
            const r = e.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (r.height < 43.5 || r.width < 43.5)
              chicos.push(`${e.tagName} ${Math.round(r.width)}x${Math.round(r.height)}`);
            if (r.right > W + 1 || r.left < -1) fuera.push(e.tagName);
          }
          const main = document.querySelector("main")?.getBoundingClientRect();
          return {
            sx: document.documentElement.scrollWidth > W + 1,
            chicos,
            fuera,
            ancho: main?.width ?? 0,
          };
        });
        expect(m, `${ruta} a ${ancho}px`).toMatchObject({ sx: false, chicos: [], fuera: [] });
        expect(m.ancho).toBeLessThanOrEqual(480);
      }
    });
  }

  test("Tab recorre cada pantalla en orden natural y al navegar el foco queda en el título", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hola, soy Safy" })).toBeVisible();
    const orden = async () => {
      const nombres: string[] = [];
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press("Tab");
        nombres.push(
          await page.evaluate(
            () => (document.activeElement as HTMLElement | null)?.textContent?.trim() ?? "",
          ),
        );
      }
      // En un navegador sin ventana activa el primer Tab "entra" a la página sobre el título enfocado.
      return nombres.filter((n) => n !== "Hola, soy Safy");
    };
    const bienvenida = await orden();
    expect(bienvenida.slice(0, 3)).toEqual([
      "Empezar",
      "Ya tengo un respaldo",
      "Ya tengo un perfil en este equipo",
    ]);

    await page.getByRole("link", { name: "Empezar" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Crea tu perfil" })).toBeFocused();
    await page.keyboard.press("Tab");
    const primero = await page.evaluate(
      () => document.activeElement?.getAttribute("type") ?? document.activeElement?.tagName,
    );
    expect(primero).toBe("radio");
  });

  test("sigue el modo oscuro y el modo claro del dispositivo", async ({ page }) => {
    const fondo = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hola, soy Safy" })).toBeVisible();
    expect(await fondo()).toBe("rgb(17, 24, 39)");
    await page.emulateMedia({ colorScheme: "light" });
    expect(await fondo()).toBe("rgb(250, 247, 255)");
  });

  test("con movimiento reducido, Safy no rebota y no hay transiciones", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByTestId("safy")).toBeVisible();
    const r = await page.evaluate(() => {
      const s = getComputedStyle(document.querySelector("[data-testid=safy]") as Element);
      const b = getComputedStyle(document.querySelector("a") as Element);
      return { anim: s.animationName, trans: b.transitionDuration };
    });
    expect(r.anim).toBe("none");
    expect(r.trans).toMatch(/^0s(, 0s)*$/);
  });

  test("sin reducir movimiento, Safy rebota", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await expect(page.getByTestId("safy")).toBeVisible();
    const anim = await page.evaluate(
      () => getComputedStyle(document.querySelector("[data-testid=safy]") as Element).animationName,
    );
    expect(anim).not.toBe("none");
  });

  test("Nunito se carga desde la propia app y se usa en el texto", async ({ page }) => {
    const pedidas: string[] = [];
    page.on("request", (r) => pedidas.push(r.url()));
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hola, soy Safy" })).toBeVisible();
    const r = await page.evaluate(async () => {
      await document.fonts.ready;
      const cargadas = [...document.fonts].filter(
        (f) => f.family.includes("Nunito") && f.status === "loaded",
      ).length;
      return { cargadas, familia: getComputedStyle(document.body).fontFamily };
    });
    expect(r.cargadas).toBeGreaterThan(0);
    expect(r.familia).toMatch(/Nunito/);
    expect(pedidas.some((u) => /\/fonts\/.*\.woff2$/.test(u))).toBe(true);
  });

  test("Safy es decorativo: está oculto a los lectores de pantalla", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("safy")).toHaveAttribute("aria-hidden", "true");
  });
});
