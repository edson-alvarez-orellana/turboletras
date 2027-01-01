// @QA Bolt 023: XP y racha (historia 3: verlo en la ruta y en los resultados) en Chromium real, con
// la versión compilada. Escritas antes de implementar (D-31). Nombres de interfaz fijados en
// e2e/ayudas-xp.ts; los de Luciérnaga, en e2e/ayudas-luciernaga.ts.
//
// Interpretaciones fijadas:
// - La zona horaria es la de Bolivia y el reloj se fija con page.clock: «hoy» es el martes 5 de
//   enero de 2027 (semana ISO 2027-W01). Los días que se siembran en el perfil son días locales.
// - Ver la ruta no escribe nada: una racha perdida se MUESTRA en 0 (rachaVisible) pero lo guardado
//   no cambia hasta la próxima actividad.
// - La racha cuenta también con una lectura que no aprueba (decisión 2): en el resultado del fallo
//   aparece «🔥 Racha: 1 día» si fue la primera actividad del día.
// - «Mi meta» vuelve a la ruta sin pantalla de resultado: lo ganado se ve en el contador ⭐.
import { expect, type Page, test } from "@playwright/test";
import {
  abrirDetective,
  abrirMeta,
  botonGuardarMeta,
  botonContinuar as continuarDetective,
  hacerCuestionario,
  mateoCon,
} from "./ayudas-habitos";
import {
  abrirLuciernaga,
  aciertosDe,
  alertaGuardar,
  botonContinuar,
  botonVolverRuta,
  ID_LUCIERNAGA,
  LISTA,
  leerEn,
  main,
  mateoConUnidad0,
  nuncaVelocidadSola,
  responder,
  responderUna,
  textoConIntentos,
  textoDe,
  tituloCompletada,
  tituloNoLlegaste,
} from "./ayudas-luciernaga";
import { accion, medir } from "./ayudas-perfiles";
import { cuotaLlena, simularCuotaLlena } from "./ayudas-recuperacion";
import { congelarReloj } from "./ayudas-resultados";
import { esperarRuta } from "./ayudas-ruta";
import { abrirEnTemporal, almacenReal, crearAqui, simularSinGuardar } from "./ayudas-temporal";
import {
  esperarExplicacion as esperarExplicacionTest,
  irAlPunto,
  leerTestEn,
  responderTest,
} from "./ayudas-test-lectura";
import {
  contadorRachaCualquiera,
  contadorXpCualquiera,
  contraste,
  dentroDelAncho,
  GRACIA,
  lineaRacha,
  perfilGuardado,
  premio,
  relojEn,
  SIN_XP,
  verContadores,
} from "./ayudas-xp";

test.use({ timezoneId: "America/La_Paz" });

/** Martes 5 de enero de 2027, 10:00 en La Paz (2027-W01). */
const HOY = "2027-01-05T10:00:00-04:00";
const DIA_HOY = "2027-01-05";

const P1 = LISTA[0] as string;

/** Cualquier «+N XP» en la pantalla. */
const MAS_XP = /\+\s*\d+\s*XP/;

/** Con el reloj fijado en HOY: Mateo con la Unidad 0 hecha (y `cambios` en el perfil), en la ruta. */
async function mateoHoy(
  page: Page,
  cambios?: Record<string, unknown>,
  extra: Parameters<typeof mateoConUnidad0>[1] = [],
) {
  await relojEn(page, HOY);
  return mateoConUnidad0(page, extra, cambios);
}

/** Desde la ruta: hace Luciérnaga con `aciertos` de 5 en 60 s (reloj detenido) y queda en el resultado. */
async function hacerLuciernaga(
  page: Page,
  aciertos: number,
  estado: "actual" | "hecha" = "actual",
  textoId = P1,
) {
  await abrirLuciernaga(page, estado, textoId);
  await congelarReloj(page);
  await leerEn(page, 60_000);
  await responder(page, textoId, aciertosDe(aciertos));
}

test.describe("Historia 3: la ruta muestra 🔥 y ⭐", () => {
  test("perfil sin actividad: 🔥 0 y ⭐ 0, con sus nombres para lectores de pantalla", async ({
    page,
  }) => {
    await mateoHoy(page);
    await verContadores(page, 0, 0);
  });

  test("con racha y XP guardadas (última actividad hoy): «7 días de racha» y «240 XP»", async ({
    page,
  }) => {
    await mateoHoy(page, {
      xp_total: 240,
      racha_actual: 7,
      racha_maxima: 7,
      ultima_actividad: DIA_HOY,
    });
    await verContadores(page, 7, 240);
    // La velocidad no aparece en la ruta sin la comprensión.
    await nuncaVelocidadSola(page, "ruta");
  });

  test("singular: «1 día de racha»", async ({ page }) => {
    await mateoHoy(page, { racha_actual: 1, racha_maxima: 1, ultima_actividad: DIA_HOY });
    await verContadores(page, 1, 0);
  });

  test("a 1280 px (escritorio) los contadores también se ven", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await mateoHoy(page, { xp_total: 45, racha_actual: 2, ultima_actividad: DIA_HOY });
    await verContadores(page, 2, 45);
  });
});

test.describe("Historia 3: lo ganado en el resultado", () => {
  test("Luciérnaga con 4 de 5: «+15 XP» y «🔥 Racha: 1 día»; en la ruta, ⭐ 15 y 🔥 1", async ({
    page,
  }) => {
    await mateoHoy(page);
    await verContadores(page, 0, 0);
    await hacerLuciernaga(page, 4);
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(premio(page)).toBeVisible();
    await expect(premio(page)).toContainText("+15 XP");
    await expect(premio(page)).toContainText(lineaRacha(1));
    await expect(main(page)).not.toContainText(SIN_XP);
    await expect(main(page)).not.toContainText(GRACIA);
    // La velocidad sigue sin mostrarse sin la comprensión.
    await nuncaVelocidadSola(page, "resultado con premio");
    await expect(main(page)).toContainText(/Comprensión\s*4\s*de\s*5/);

    await expect.poll(async () => (await perfilGuardado(page)).xp_total).toBe(15);
    expect(await perfilGuardado(page)).toMatchObject({
      xp_total: 15,
      racha_actual: 1,
      racha_maxima: 1,
      ultima_actividad: DIA_HOY,
      gracia_usada_semana: null,
    });

    await botonContinuar(page).click();
    await esperarRuta(page);
    await verContadores(page, 1, 15);
  });

  test("sin llegar (2 de 5): «No sumaste XP esta vez: la próxima sí», la XP no baja y la racha cuenta", async ({
    page,
  }) => {
    await mateoHoy(page, { xp_total: 30 });
    await verContadores(page, 0, 30);
    await hacerLuciernaga(page, 2);
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(premio(page)).toContainText(SIN_XP);
    await expect(premio(page)).toContainText(lineaRacha(1));
    expect(await textoDe(page)).not.toMatch(MAS_XP);
    expect(await textoDe(page)).not.toMatch(/-\s*\d+\s*XP/);

    await expect.poll(async () => (await perfilGuardado(page)).racha_actual).toBe(1);
    expect(await perfilGuardado(page)).toMatchObject({ xp_total: 30, racha_actual: 1 });

    await botonVolverRuta(page).click();
    await esperarRuta(page);
    await verContadores(page, 1, 30);
  });

  test("practicar Luciérnaga ya hecha con 5 de 5 vuelve a dar XP: «+20 XP»", async ({ page }) => {
    await mateoHoy(page, { xp_total: 50 }, [
      {
        leccion_id: ID_LUCIERNAGA,
        mejor_comprension: 80,
        intentos: 1,
        completada_en: "2026-12-31T10:00:00.000Z",
      },
    ]);
    await hacerLuciernaga(page, 5, "hecha", textoConIntentos(1).id);
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(premio(page)).toContainText("+20 XP");
    await expect.poll(async () => (await perfilGuardado(page)).xp_total).toBe(70);
    await botonContinuar(page).click();
    await esperarRuta(page);
    await verContadores(page, 1, 70);
  });

  test("«Mi meta» da 10 XP la primera vez y repetirla no suma", async ({ page }) => {
    await relojEn(page, HOY);
    await mateoCon(page, ["u0-l1", "u0-l2"]);
    await verContadores(page, 0, 0);
    await abrirMeta(page);
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    await verContadores(page, 1, 10);

    await abrirMeta(page, "hecha");
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    await verContadores(page, 1, 10);
    expect(await perfilGuardado(page)).toMatchObject({ xp_total: 10, racha_actual: 1 });
  });

  test("si guardar falla: el aviso de siempre y ningún anuncio de XP ni de racha", async ({
    page,
  }) => {
    await simularCuotaLlena(page);
    await mateoHoy(page);
    await abrirLuciernaga(page, "actual", P1);
    await congelarReloj(page);
    await leerEn(page, 60_000);
    for (let i = 0; i < 4; i++) await responderUna(page, P1, i, true);
    await cuotaLlena(page, true);
    await responderUna(page, P1, 4, false);
    await expect(tituloCompletada(page).or(tituloNoLlegaste(page))).toBeVisible();
    await expect(alertaGuardar(page)).toBeVisible();
    await expect(premio(page)).toHaveCount(0);
    const t = await textoDe(page);
    expect(t, "no se anuncia XP").not.toMatch(/\bXP\b/);
    expect(t, "no se anuncia la racha").not.toMatch(/Racha/);
    expect(t).not.toContain(SIN_XP);
    await cuotaLlena(page, false);
    expect(await perfilGuardado(page)).toMatchObject({ xp_total: 0, racha_actual: 0 });
    await botonContinuar(page).or(botonVolverRuta(page)).first().click();
    await esperarRuta(page);
    await verContadores(page, 0, 0);
  });
});

test.describe("Historia 2 y 3: la racha con el reloj fijado", () => {
  test("días seguidos: ayer leyó (🔥 3) y hoy sube a 4; otra lectura hoy suma XP pero no racha", async ({
    page,
  }) => {
    await mateoHoy(page, {
      xp_total: 45,
      racha_actual: 3,
      racha_maxima: 3,
      ultima_actividad: "2027-01-04",
    });
    await verContadores(page, 3, 45);
    await hacerLuciernaga(page, 4);
    await expect(premio(page)).toContainText("+15 XP");
    await expect(premio(page)).toContainText(lineaRacha(4));
    await expect(premio(page)).not.toContainText(GRACIA);
    await expect.poll(async () => (await perfilGuardado(page)).racha_actual).toBe(4);
    expect(await perfilGuardado(page)).toMatchObject({
      xp_total: 60,
      racha_actual: 4,
      racha_maxima: 4,
      ultima_actividad: DIA_HOY,
      gracia_usada_semana: null,
    });
    await botonContinuar(page).click();
    await esperarRuta(page);
    await verContadores(page, 4, 60);

    // El mismo día, otra vez (ya hecha, con el texto siguiente): XP sí, racha no.
    await hacerLuciernaga(page, 3, "hecha", textoConIntentos(1).id);
    await expect(premio(page)).toContainText("+10 XP");
    // Bolt 025: «Nueva medalla: Racha de 3 días» no es la línea de la racha.
    await expect(premio(page)).not.toContainText(/🔥\s*Racha:/);
    await botonContinuar(page).click();
    await esperarRuta(page);
    await verContadores(page, 4, 70);
  });

  test("faltó un día (el lunes) con la gracia libre: 🔥 5 se ve, y al leer «Usaste tu día de gracia de esta semana: tu racha sigue»", async ({
    page,
  }) => {
    await mateoHoy(page, {
      xp_total: 100,
      racha_actual: 5,
      racha_maxima: 5,
      ultima_actividad: "2027-01-03",
      gracia_usada_semana: null,
    });
    // Todavía se salva leyendo hoy: se muestra la racha guardada.
    await verContadores(page, 5, 100);
    await hacerLuciernaga(page, 4);
    await expect(premio(page)).toContainText("+15 XP");
    await expect(premio(page)).toContainText(lineaRacha(6));
    await expect(premio(page)).toContainText(GRACIA);
    await expect.poll(async () => (await perfilGuardado(page)).racha_actual).toBe(6);
    expect(await perfilGuardado(page)).toMatchObject({
      racha_actual: 6,
      racha_maxima: 6,
      gracia_usada_semana: "2027-W01",
      ultima_actividad: DIA_HOY,
    });
    await botonContinuar(page).click();
    await esperarRuta(page);
    await verContadores(page, 6, 115);
  });

  test("racha perdida (faltó el lunes y la gracia de esa semana ya se usó): la ruta muestra 🔥 0 sin borrar nada; al leer vuelve a 1", async ({
    page,
  }) => {
    await mateoHoy(page, {
      xp_total: 100,
      racha_actual: 5,
      racha_maxima: 5,
      ultima_actividad: "2027-01-03",
      gracia_usada_semana: "2027-W01",
    });
    await verContadores(page, 0, 100);
    // Mirar la ruta no escribe: lo guardado sigue igual.
    expect(await perfilGuardado(page)).toMatchObject({
      racha_actual: 5,
      racha_maxima: 5,
      ultima_actividad: "2027-01-03",
    });
    await hacerLuciernaga(page, 4);
    await expect(premio(page)).toContainText(lineaRacha(1));
    await expect(premio(page)).not.toContainText(GRACIA);
    await expect.poll(async () => (await perfilGuardado(page)).racha_actual).toBe(1);
    expect(await perfilGuardado(page)).toMatchObject({ racha_actual: 1, racha_maxima: 5 });
    await botonContinuar(page).click();
    await esperarRuta(page);
    await verContadores(page, 1, 115);
  });

  test("tres días sin leer: la ruta muestra 🔥 0", async ({ page }) => {
    await mateoHoy(page, {
      xp_total: 20,
      racha_actual: 4,
      racha_maxima: 4,
      ultima_actividad: "2027-01-02",
    });
    await verContadores(page, 0, 20);
  });

  test("reloj del dispositivo atrasado (la última actividad es «mañana»): la racha no baja", async ({
    page,
  }) => {
    await mateoHoy(page, {
      xp_total: 20,
      racha_actual: 4,
      racha_maxima: 4,
      ultima_actividad: "2027-01-06",
    });
    await verContadores(page, 4, 20);
    await hacerLuciernaga(page, 4);
    await expect(premio(page)).toContainText("+15 XP");
    // Bolt 025: «Nueva medalla: Racha de 3 días» no es la línea de la racha.
    await expect(premio(page)).not.toContainText(/🔥\s*Racha:/);
    await expect.poll(async () => (await perfilGuardado(page)).xp_total).toBe(35);
    expect(await perfilGuardado(page)).toMatchObject({
      racha_actual: 4,
      ultima_actividad: "2027-01-06",
    });
  });
});

test.describe("diseño, tema oscuro y modo temporal", () => {
  test("a 320 px: los contadores y la franja del resultado (con sus tres líneas) sin desbordes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await mateoHoy(page, {
      xp_total: 12_340,
      racha_actual: 128,
      racha_maxima: 128,
      ultima_actividad: "2027-01-03",
    });
    await verContadores(page, 128, 12_340);
    expect(await medir(page), "ruta").toMatchObject({ sx: false, fuera: [] });
    expect(await dentroDelAncho(contadorRachaCualquiera(page)), "racha").toBe(true);
    expect(await dentroDelAncho(contadorXpCualquiera(page)), "XP").toBe(true);

    await hacerLuciernaga(page, 4);
    await expect(premio(page)).toContainText(GRACIA);
    expect(await medir(page), "resultado").toMatchObject({ sx: false, chicos: [], fuera: [] });
    expect(await dentroDelAncho(premio(page)), "franja del premio").toBe(true);
  });

  test("tema oscuro: los contadores y lo ganado se leen bien (contraste de 4,5 o más)", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await mateoHoy(page, {
      xp_total: 240,
      racha_actual: 7,
      racha_maxima: 7,
      ultima_actividad: "2027-01-03",
    });
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
      "rgb(17, 24, 39)",
    );
    await verContadores(page, 7, 240);
    expect(await contraste(contadorRachaCualquiera(page)), "racha").toBeGreaterThanOrEqual(4.5);
    expect(await contraste(contadorXpCualquiera(page)), "XP").toBeGreaterThanOrEqual(4.5);

    await hacerLuciernaga(page, 4);
    for (const texto of ["+15 XP", GRACIA])
      expect(
        await contraste(premio(page).getByText(texto, { exact: false }).first()),
        texto,
      ).toBeGreaterThanOrEqual(4.5);
    expect(
      await contraste(
        premio(page)
          .getByText(/Racha:/)
          .first(),
      ),
      "línea de racha",
    ).toBeGreaterThanOrEqual(4.5);
  });

  test("modo temporal: el test, los hábitos, la meta y Luciérnaga suman en la memoria, sin guardar nada en el dispositivo", async ({
    page,
    context,
  }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await simularSinGuardar(page, "sin_api");
    await relojEn(page, HOY);
    await abrirEnTemporal(page);
    await accion(page, "Empezar").click();
    await crearAqui(page, "Ana");

    // Test de lectura (lección sin mini test): +10 XP y la racha del día.
    await irAlPunto(page).click();
    await esperarExplicacionTest(page);
    await leerTestEn(page, 74_000);
    await responderTest(page, [true, true, true, false, true]);
    await expect(premio(page)).toContainText("+10 XP");
    await expect(premio(page)).toContainText(lineaRacha(1));
    await nuncaVelocidadSola(page, "resultados del test");
    await accion(page, "Continuar").click();
    await esperarRuta(page);
    await verContadores(page, 1, 10);

    await abrirDetective(page);
    await hacerCuestionario(page, [1, 1, 1, 1, 1, 1, 1, 1, 1]);
    await continuarDetective(page).click();
    await esperarRuta(page);
    await verContadores(page, 1, 20);

    await abrirMeta(page);
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    await verContadores(page, 1, 30);

    await abrirLuciernaga(page, "actual", P1);
    await leerEn(page, 60_000);
    await responder(page, P1, aciertosDe(4));
    await expect(premio(page)).toContainText("+15 XP");
    // Bolt 025: «Nueva medalla: Racha de 3 días» no es la línea de la racha.
    await expect(premio(page)).not.toContainText(/🔥\s*Racha:/);
    await botonContinuar(page).click();
    await esperarRuta(page);
    await verContadores(page, 1, 45);

    const real = await almacenReal(context);
    expect(real.bases).not.toContain("lectura_datos");
    expect(real.local).toBe(0);
    expect(errores).toEqual([]);
  });
});
