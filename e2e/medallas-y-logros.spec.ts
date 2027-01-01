// @QA Bolt 025: medallas y la pestaña Logros en Chromium real, con la versión compilada. Escritas
// antes de implementar (D-31). Nombres de interfaz fijados en e2e/ayudas-medallas.ts.
// Plan: docs/bolts/025-medallas-y-logros.md (aprobado con sus dos recomendaciones).
//
// Interpretaciones fijadas:
// - La zona horaria es la de Bolivia y el reloj se fija con page.clock: «hoy» es el martes 5 de
//   enero de 2027. Las fechas de las medallas se muestran en el día LOCAL: una obtenida el
//   2027-01-03T02:00Z (22:00 del 2 en La Paz) dice «2 ene» y «2 de enero».
// - Un perfil sembrado con la Unidad 0 completa (mateoConUnidad0) recibe «Unidad completada» al
//   abrir la ruta, sin anuncio (decisión 2). «Leí sin ayuda» sigue en gris: el test no cuenta
//   (decisión 1).
// - Luciérnaga con 5 de 5 leída en 2 minutos (menos de 300 PPM): la franja dice «🏅 Nueva medalla:
//   Comprensión perfecta» y «🏅 Nueva medalla: Primera lectura» (una línea por medalla).
import { expect, type Page, test } from "@playwright/test";
import { agregarSesion } from "./ayudas-importar";
import { vigilar } from "./ayudas-lector";
import {
  abrirLuciernaga,
  aciertosDe,
  alertaGuardar,
  botonContinuar,
  esperado,
  LISTA,
  leerEn,
  main,
  mateoConUnidad0,
  responder,
  responderUna,
  textoDe,
  tituloCompletada,
  tituloNoLlegaste,
} from "./ayudas-luciernaga";
import {
  conteo,
  enlaceLogros,
  esperarLogros,
  estadoGanada,
  idsGuardados,
  irALogros,
  lineaNuevaMedalla,
  listaMedallas,
  MEDALLAS_E2E,
  NUEVA_MEDALLA,
  nombreGanada,
  nombreSinGanar,
  nombresEnOrden,
  sembrarMedallas,
  tarjetaMedalla,
  tituloLogros,
  verGanada,
  verSinGanar,
} from "./ayudas-medallas";
import { bienvenida, focoEnTitulo, medir, quienEres, sembrarPerfiles } from "./ayudas-perfiles";
import { cuotaLlena, simularCuotaLlena } from "./ayudas-recuperacion";
import { congelarReloj } from "./ayudas-resultados";
import {
  enlacePerfil,
  enlaceRuta,
  esperarRuta,
  irAPerfil,
  irARuta,
  navPrincipal,
} from "./ayudas-ruta";
import { contraste, dentroDelAncho, premio, relojEn } from "./ayudas-xp";

test.use({ timezoneId: "America/La_Paz" });

/** Martes 5 de enero de 2027, 10:00 en La Paz. */
const HOY = "2027-01-05T10:00:00-04:00";
const DIA_HOY = "2027-01-05";
const P1 = LISTA[0] as string;
/** Leída en 2 minutos: por debajo de 300 PPM, así no gana «Rápido y claro». */
const TIEMPO = 120_000;

/** Tres medallas ya ganadas (sembradas), con fechas que en La Paz caen otro día que en UTC. */
const SEMBRADAS = [
  { medalla_id: "primera-lectura", obtenida_en: "2027-01-01T15:00:00.000Z" }, // 1 ene
  { medalla_id: "racha-3", obtenida_en: "2027-01-03T02:00:00.000Z" }, // 22:00 del 2 ene
  { medalla_id: "unidad-completada", obtenida_en: "2027-01-04T14:00:00.000Z" }, // 4 ene
];

/** Con el reloj en HOY: Mateo con la Unidad 0 hecha (y `cambios` en el perfil), en la ruta. */
async function mateoHoy(page: Page, cambios?: Record<string, unknown>): Promise<string> {
  await relojEn(page, HOY);
  return mateoConUnidad0(page, [], cambios);
}

/** Mateo con la Unidad 0, racha máxima 3 y las medallas SEMBRADAS; abre Logros. */
async function mateoConTres(page: Page): Promise<string> {
  const id = await mateoHoy(page, { racha_actual: 0, racha_maxima: 3, ultima_actividad: null });
  // La ruta ya le dio (sin celebrar) las que cumple: se espera para no pisarse con la siembra.
  await expect.poll(() => idsGuardados(page)).toEqual(["racha-3", "unidad-completada"]);
  // Tiene una sesión, así que «Primera lectura» también la cumple por su historial.
  await agregarSesion(page, {
    id: `${id}-s1`,
    perfil_id: id,
    texto_id: "test-inicial",
    leccion_id: "u0-l1",
    palabras: 372,
    tiempo_ms: 120_000,
    ppm: 186,
    comprension_pct: 60,
    ppm_efectiva: 111.6,
    modo: "libre",
    tamano_salto: null,
    palabras_por_grupo_media: null,
    con_guia: false,
    ppm_configurada: null,
    es_test: true,
    fiable: true,
    creado_en: "2027-01-01T15:00:00.000Z",
  });
  await sembrarMedallas(page, id, SEMBRADAS);
  await irALogros(page);
  return id;
}

/** Desde la ruta: Luciérnaga con `aciertos` de 5 en TIEMPO; queda en el resultado. */
async function hacerLuciernaga(page: Page, aciertos: number) {
  await abrirLuciernaga(page, "actual", P1);
  await congelarReloj(page);
  await leerEn(page, TIEMPO);
  await responder(page, P1, aciertosDe(aciertos));
}

// ====================================================================================

test.describe("Historia 2: la barra Ruta · Logros · Perfil", () => {
  test("a 390 px la barra de abajo tiene Ruta, Logros y Perfil, y marca la pestaña abierta", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mateoHoy(page);
    const enlaces = navPrincipal(page).getByRole("link");
    await expect(enlaces).toHaveCount(3);
    await expect(enlaces).toHaveText([/Ruta/, /Logros/, /Perfil/]);
    await expect(enlaceRuta(page)).toHaveAttribute("aria-current", "page");
    await expect(enlaceLogros(page)).not.toHaveAttribute("aria-current", "page");

    await irALogros(page);
    await expect(enlaceLogros(page)).toHaveAttribute("aria-current", "page");
    await expect(enlaceRuta(page)).not.toHaveAttribute("aria-current", "page");
    await expect(enlacePerfil(page)).not.toHaveAttribute("aria-current", "page");

    // Abajo, fija: su borde inferior toca el de la ventana.
    const caja = await navPrincipal(page).boundingBox();
    expect(caja, "la barra se ve").not.toBeNull();
    if (caja) expect(Math.abs(caja.y + caja.height - 844)).toBeLessThanOrEqual(2);

    await irAPerfil(page, "Mateo");
    await expect(enlacePerfil(page)).toHaveAttribute("aria-current", "page");
    await expect(enlaceLogros(page)).not.toHaveAttribute("aria-current", "page");
    await irALogros(page);
    await irARuta(page);
    await expect(enlaceRuta(page)).toHaveAttribute("aria-current", "page");
  });

  test("a 1280 px es el menú lateral, con las mismas tres pestañas", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await mateoHoy(page);
    await expect(navPrincipal(page).getByRole("link")).toHaveText([/Ruta/, /Logros/, /Perfil/]);
    await irALogros(page);
    await expect(enlaceLogros(page)).toHaveAttribute("aria-current", "page");
    const nav = await navPrincipal(page).boundingBox();
    const titulo = await tituloLogros(page).boundingBox();
    expect(nav && titulo, "menú y título a la vista").toBeTruthy();
    if (nav && titulo) {
      expect(nav.x, "el menú va a la izquierda").toBeLessThan(titulo.x);
      expect(nav.x + nav.width, "sin tapar el contenido").toBeLessThanOrEqual(titulo.x + 1);
    }
  });

  test("con el teclado: Enter sobre «Logros» abre la pestaña con el foco en el título", async ({
    page,
  }) => {
    await mateoHoy(page);
    await enlaceLogros(page).focus();
    await page.keyboard.press("Enter");
    await esperarLogros(page);
    await focoEnTitulo(page);
  });
});

test.describe("Historia 2: la ruta /logros", () => {
  test("sin perfiles, /logros lleva a la Bienvenida en «/»", async ({ page }) => {
    await page.goto("/logros");
    await expect(bienvenida(page)).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await expect(tituloLogros(page)).toHaveCount(0);
  });

  test("sin perfil activo y con varios perfiles, /logros termina en «¿Quién eres?»", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await page.goto("/logros");
    await expect(quienEres(page)).toBeVisible();
    await expect(tituloLogros(page)).toHaveCount(0);
  });
});

// ====================================================================================

test.describe("Historia 2: la colección", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("un perfil nuevo: «0 de 8 medallas», las 8 en gris, en el orden del catálogo", async ({
    page,
  }) => {
    await relojEn(page, HOY);
    await sembrarPerfiles(page, [{ apodo: "Lucía" }]);
    await page.goto("/");
    await esperarRuta(page);
    await irALogros(page);
    await focoEnTitulo(page);
    await expect(main(page).getByText(conteo(0), { exact: true })).toBeVisible();
    await expect(listaMedallas(page).getByRole("listitem")).toHaveCount(8);
    expect(await nombresEnOrden(page)).toEqual(MEDALLAS_E2E.map((m) => nombreSinGanar(m.id)));
    for (const m of MEDALLAS_E2E) await verSinGanar(page, m.id);
    await expect(main(page)).not.toContainText(NUEVA_MEDALLA);
  });

  test("con tres ganadas: «3 de 8 medallas», con color y «✓ Ganada el D mmm» en fecha local; las otras en gris con «Aún no»", async ({
    page,
  }) => {
    await mateoConTres(page);
    await expect(main(page).getByText(conteo(3), { exact: true })).toBeVisible();
    await verGanada(page, "primera-lectura", "2027-01-01");
    await verGanada(page, "racha-3", "2027-01-02"); // 22:00 del 2 en La Paz, aunque en UTC sea el 3
    await verGanada(page, "unidad-completada", "2027-01-04");
    await expect(tarjetaMedalla(page, "racha-3")).toContainText(estadoGanada("2027-01-02"));
    await expect(tarjetaMedalla(page, "racha-3")).not.toContainText(/Ganada el 3 ene/);
    for (const id of [
      "rapido-y-claro",
      "racha-7",
      "lei-sin-ayuda",
      "comprension-perfecta",
      "mejora-20",
    ] as const)
      await verSinGanar(page, id);
    // El orden no cambia por estar ganadas.
    expect(await nombresEnOrden(page)).toEqual([
      nombreGanada("primera-lectura", "2027-01-01"),
      nombreSinGanar("rapido-y-claro"),
      nombreGanada("racha-3", "2027-01-02"),
      nombreSinGanar("racha-7"),
      nombreSinGanar("lei-sin-ayuda"),
      nombreSinGanar("comprension-perfecta"),
      nombreGanada("unidad-completada", "2027-01-04"),
      nombreSinGanar("mejora-20"),
    ]);
  });

  test("nombres accesibles: «Racha de 3 días, ganada el 2 de enero» y «Leí sin ayuda, aún no: Termina una lectura sin el punto rojo.»; los iconos son decorativos", async ({
    page,
  }) => {
    await mateoConTres(page);
    await expect(
      page.getByRole("listitem", { name: "Racha de 3 días, ganada el 2 de enero", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("listitem", {
        name: "Leí sin ayuda, aún no: Termina una lectura sin el punto rojo.",
        exact: true,
      }),
    ).toBeVisible();
    // Ningún icono se anuncia: todos con aria-hidden.
    const iconos = listaMedallas(page).getByTestId("icono-medalla");
    await expect(iconos).toHaveCount(8);
    for (const a of await iconos.evaluateAll((es) => es.map((e) => e.getAttribute("aria-hidden"))))
      expect(a).toBe("true");
    const arbol = await listaMedallas(page).ariaSnapshot();
    for (const m of MEDALLAS_E2E) expect(arbol, m.icono).not.toContain(m.icono);
    // Arreglo del revisor: solo el icono lleva aria-hidden; el nombre, la condición y el estado no
    // (ni ellos ni nada que los envuelva dentro del `li`). El `li` sigue con su aria-label.
    const ocultos = await listaMedallas(page)
      .getByRole("listitem")
      .evaluateAll((lis) =>
        lis.flatMap((li) =>
          [...li.querySelectorAll('[aria-hidden="true"]')]
            .filter((e) => e.getAttribute("data-testid") !== "icono-medalla")
            .map((e) => `${li.getAttribute("aria-label")}: ${e.textContent?.trim()}`),
        ),
      );
    expect(ocultos).toEqual([]);
    for (const li of await listaMedallas(page).getByRole("listitem").all())
      expect(await li.getAttribute("aria-label")).toBeTruthy();
  });

  test("una fila con un id fuera del catálogo (de un respaldo) no cuenta ni se muestra", async ({
    page,
  }) => {
    const id = await mateoHoy(page);
    await expect.poll(() => idsGuardados(page)).toEqual(["unidad-completada"]);
    await sembrarMedallas(page, id, [
      { medalla_id: "m1", obtenida_en: "2026-12-03T10:00:00.000Z" },
      { medalla_id: "racha-3", obtenida_en: "2027-01-03T02:00:00.000Z" },
    ]);
    await irALogros(page);
    // racha-3 sembrada y unidad-completada por el historial (la Unidad 0 está hecha).
    await expect(main(page).getByText(conteo(2), { exact: true })).toBeVisible();
    await expect(listaMedallas(page).getByRole("listitem")).toHaveCount(8);
    await expect(main(page)).not.toContainText("m1");
    // La fila ajena no se borra.
    expect(await idsGuardados(page)).toContain("m1");
  });

  test("«Rápido y claro»: la velocidad aparece junto con la comprensión, nunca sola", async ({
    page,
  }) => {
    await mateoHoy(page);
    await irALogros(page);
    const t = tarjetaMedalla(page, "rapido-y-claro");
    await expect(t).toContainText("300 PPM");
    await expect(t).toContainText("80 % de comprensión");
    // En ninguna tarjeta hay una velocidad sin la comprensión (la PPM efectiva ya la incluye).
    const textos = await listaMedallas(page)
      .getByRole("listitem")
      .evaluateAll((lis) => lis.map((li) => (li.textContent ?? "").replace(/\s+/g, " ")));
    for (const x of textos)
      if (/\bPPM\b(?! efectiva)/.test(x))
        expect(x, "velocidad sin comprensión").toMatch(/comprensión/i);
  });
});

// ====================================================================================

test.describe("Historia 1: ganar medallas", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("un perfil con la Unidad 0 completa recibe «Unidad completada» al abrir la ruta, sin celebración", async ({
    page,
  }) => {
    await mateoHoy(page);
    await expect.poll(() => idsGuardados(page)).toEqual(["unidad-completada"]);
    await expect(page.getByText(NUEVA_MEDALLA)).toHaveCount(0);
    await expect(premio(page)).toHaveCount(0);
    await irALogros(page);
    await expect(main(page).getByText(conteo(1), { exact: true })).toBeVisible();
    await verGanada(page, "unidad-completada", DIA_HOY);
    // Decisión 1: «Leí sin ayuda» sigue en gris (el test no cuenta).
    await verSinGanar(page, "lei-sin-ayuda");
    await expect(page.getByText(NUEVA_MEDALLA)).toHaveCount(0);
    // Volver a abrir la ruta o Logros no repite nada.
    await irARuta(page);
    await irALogros(page);
    expect(await idsGuardados(page)).toEqual(["unidad-completada"]);
  });

  test("lo que el historial ya cumple aparece al abrir Logros, también sin celebración", async ({
    page,
  }) => {
    const id = await mateoHoy(page);
    await expect.poll(() => idsGuardados(page)).toEqual(["unidad-completada"]);
    // Con la ruta ya abierta, aparece una lectura sin guía de antes (como de otra pestaña).
    await agregarSesion(page, {
      id: `${id}-sin-guia`,
      perfil_id: id,
      texto_id: "practica-1",
      leccion_id: null,
      palabras: 250,
      tiempo_ms: 75_000,
      ppm: 200,
      comprension_pct: 60,
      ppm_efectiva: 120,
      modo: "manual",
      tamano_salto: 2,
      palabras_por_grupo_media: 1.8,
      con_guia: false,
      ppm_configurada: null,
      es_test: false,
      fiable: true,
      creado_en: "2027-01-04T15:00:00.000Z",
    });
    await irALogros(page);
    await expect(main(page).getByText(conteo(3), { exact: true })).toBeVisible();
    await verGanada(page, "primera-lectura", DIA_HOY);
    await verGanada(page, "lei-sin-ayuda", DIA_HOY);
    await expect(page.getByText(NUEVA_MEDALLA)).toHaveCount(0);
  });

  test("Luciérnaga con 5 de 5: «🏅 Nueva medalla: Comprensión perfecta» en el resultado, y en Logros a color con la fecha de hoy", async ({
    page,
  }) => {
    const r = esperado(P1, TIEMPO, 5);
    expect(r.ppm ?? 0, "la lectura de prueba no debe llegar a 300 PPM").toBeLessThan(300);
    await mateoHoy(page);
    await expect.poll(() => idsGuardados(page)).toEqual(["unidad-completada"]);
    await hacerLuciernaga(page, 5);
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(premio(page)).toContainText(lineaNuevaMedalla("Comprensión perfecta"));
    await expect(premio(page)).toContainText(lineaNuevaMedalla("Primera lectura"));
    await expect(premio(page).getByText(lineaNuevaMedalla("Comprensión perfecta"))).toHaveCount(1);
    // Ya la tenía (la dio la ruta sin celebrar): no se anuncia otra vez. Ni las que no ganó.
    await expect(premio(page)).not.toContainText("Unidad completada");
    await expect(premio(page)).not.toContainText("Rápido y claro");
    await expect(premio(page)).not.toContainText("Leí sin ayuda");
    await expect
      .poll(() => idsGuardados(page))
      .toEqual(["comprension-perfecta", "primera-lectura", "unidad-completada"]);

    await botonContinuar(page).click();
    await esperarRuta(page);
    await irALogros(page);
    await expect(main(page).getByText(conteo(3), { exact: true })).toBeVisible();
    await verGanada(page, "comprension-perfecta", DIA_HOY);
    await expect(page.getByText(NUEVA_MEDALLA)).toHaveCount(0);
  });

  test("4 de 5 no da «Comprensión perfecta»", async ({ page }) => {
    await mateoHoy(page);
    await expect.poll(() => idsGuardados(page)).toEqual(["unidad-completada"]);
    await hacerLuciernaga(page, 4);
    await expect(premio(page)).toContainText(lineaNuevaMedalla("Primera lectura"));
    await expect(premio(page)).not.toContainText("Comprensión perfecta");
  });

  test("si guardar falla: el aviso de siempre y ninguna medalla anunciada ni guardada", async ({
    page,
  }) => {
    await simularCuotaLlena(page);
    await mateoHoy(page);
    await expect.poll(() => idsGuardados(page)).toEqual(["unidad-completada"]);
    await abrirLuciernaga(page, "actual", P1);
    await congelarReloj(page);
    await leerEn(page, TIEMPO);
    for (let i = 0; i < 4; i++) await responderUna(page, P1, i, true);
    await cuotaLlena(page, true);
    await responderUna(page, P1, 4, true);
    await expect(tituloCompletada(page).or(tituloNoLlegaste(page))).toBeVisible();
    await expect(alertaGuardar(page)).toBeVisible();
    await expect(premio(page)).toHaveCount(0);
    expect(await textoDe(page)).not.toMatch(/Nueva medalla|🏅/);
    await cuotaLlena(page, false);
    expect(await idsGuardados(page)).toEqual(["unidad-completada"]);
  });
});

// ====================================================================================

test.describe("diseño: tamaños, tema oscuro y privacidad", () => {
  for (const [nombre, ancho, alto] of [
    ["320 px", 320, 640],
    ["390 px", 390, 844],
    ["tableta (768 px)", 768, 1024],
    ["escritorio (1280 px)", 1280, 800],
  ] as const)
    test(`a ${nombre}: sin scroll horizontal y ninguna tarjeta se desborda`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await mateoConTres(page);
      await expect(listaMedallas(page).getByRole("listitem")).toHaveCount(8);
      expect(await medir(page), "Logros").toMatchObject({ sx: false, fuera: [] });
      for (const m of MEDALLAS_E2E)
        expect(await dentroDelAncho(tarjetaMedalla(page, m.id)), m.id).toBe(true);
      await expect(navPrincipal(page)).toBeVisible();
    });

  for (const tema of ["light", "dark"] as const)
    test(`tema ${tema === "dark" ? "oscuro" : "claro"}: el texto de las ganadas y de las grises se lee (contraste AA, 4,5 o más)`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: tema });
      await mateoConTres(page);
      if (tema === "dark")
        expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
          "rgb(17, 24, 39)",
        );
      const ganada = tarjetaMedalla(page, "racha-3");
      const gris = tarjetaMedalla(page, "lei-sin-ayuda");
      const muestras = [
        ["nombre de la ganada", ganada.getByText("Racha de 3 días", { exact: true })],
        ["fecha de la ganada", ganada.getByText(estadoGanada("2027-01-02"))],
        ["nombre de la gris", gris.getByText("Leí sin ayuda", { exact: true })],
        ["condición de la gris", gris.getByText("Termina una lectura sin el punto rojo.")],
        ["«Aún no»", gris.getByText("Aún no", { exact: true })],
        ["conteo", main(page).getByText(conteo(3), { exact: true })],
      ] as const;
      for (const [etiqueta, l] of muestras)
        expect(await contraste(l.first()), etiqueta).toBeGreaterThanOrEqual(4.5);
    });

  test("Logros no pide nada a otro sitio ni da errores en la consola", async ({
    page,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    await mateoConTres(page);
    await expect(listaMedallas(page).getByRole("listitem")).toHaveCount(8);
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });
});
