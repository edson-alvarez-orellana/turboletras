// @QA Bolt 016, historia 2: preguntas de comprensión y resultados en «Lector de prueba». «Responder
// preguntas» desde el fin, una pregunta por pantalla con el foco en el enunciado, acierto y «Casi»
// con la correcta marcada, sin rojo, aviso para el lector de pantalla, «Continuar», resultados en
// manual (65 s y 4 de 5, con los números de calcularResultado) y en automático, nota de lectura
// superficial, «Leer otra vez» y «Volver» sin guardar nada, CSP y sin conexión. Escritas antes de
// implementar (D-31). Nombres de interfaz fijados en e2e/ayudas-resultados.ts.
// Bolt 017: el enlace al lector está en la pestaña Perfil; «Volver» puede regresar a la ruta o a
// Perfil (el plan no lo fija): se aceptan las dos.
// Bolt 018: «¡Perfil creado!» ya no tiene «Continuar»; aquí se usa el enlace «Más tarde», que lleva
// a la ruta como antes («Ir al punto de partida» abre el test).
// Checkpoint 2 del lote A: más de 1500 PPM no es fiable con cualquier comprensión y lleva su propia
// nota («Fue tan rápido…»); entre 600 y 1500 PPM sigue la regla de lectura superficial.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { formatoTiempo } from "../src/motor/medidas";
import { calcularResultado } from "../src/motor/resultado";
import {
  abrirLector,
  enlaceLector,
  esperarListo,
  grupoSalto,
  irAlLector,
  leer,
  tituloLector,
  vigilar,
} from "./ayudas-lector";
import {
  botonEmpezar,
  botonLeerOtraVez,
  botonVolverFin,
  empezar,
  punto,
  ROJO_CLARO,
  ROJO_OSCURO,
  renglonesLegibles,
  tituloFin,
  volcarDatos,
} from "./ayudas-lectura";
import { accion, sembrarPerfiles } from "./ayudas-perfiles";
import {
  aviso,
  botonContinuar,
  botonResponder,
  conColorEnPantalla,
  congelarReloj,
  correrHastaElFin,
  datosDelTexto,
  elegirAutomatico,
  entero,
  leerManualEn,
  NOTA_DEMASIADO_RAPIDO,
  NOTA_SUPERFICIAL,
  opciones,
  PREGUNTAS_DE_PRUEBA,
  responderTodas,
  tituloResultados,
} from "./ayudas-resultados";
import { esperarRuta, irAPerfil, volvioARutaOPerfil } from "./ayudas-ruta";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

const D = datosDelTexto(2, "normal", 200);
const N = D.grupos.length;
const TOTAL_PREGUNTAS = PREGUNTAS_DE_PRUEBA.length;

/** Frases del cuento que no aparecen en ninguna pregunta ni opción. */
const FRASES_DEL_CUENTO = ["Alguien quiere que lo notemos", "medio escondido entre las hojas"];

/** Manual con reloj simulado detenido: lectura de `ms` exactos hasta «¡Terminaste!». */
async function leerManual(page: Page, ms: number) {
  await page.clock.install();
  await abrirLector(page);
  await congelarReloj(page);
  await empezar(page);
  await leerManualEn(page, N, ms);
}

const main = (page: Page) => page.getByRole("main");

/** La frase del cuento, si se ve en la pantalla (puede quedar oculta en el DOM, pero no a la vista). */
const fraseVisible = (page: Page, f: string) => page.getByText(f).filter({ visible: true });

/** Patrón con espacios flexibles entre las partes (pueden ir en elementos distintos). */
const patron = (...partes: string[]) => new RegExp(partes.join("\\s*"));

test.describe("del fin a las preguntas", () => {
  test("«¡Terminaste!» tiene «Responder preguntas», además de lo del Bolt 015", async ({
    page,
  }) => {
    await leerManual(page, 20_000);
    await expect(tituloFin(page)).toBeVisible();
    await expect(main(page)).toContainText("Leíste el texto en 0:20");
    await expect(botonResponder(page)).toBeVisible();
    await expect(botonLeerOtraVez(page)).toBeVisible();
    await expect(botonVolverFin(page)).toBeVisible();
    // Antes de las preguntas, en manual tampoco se muestra la velocidad.
    await expect(main(page)).not.toContainText(/PPM|palabras por minuto/i);
  });

  test("«Responder preguntas» muestra la pregunta 1 de 5, sus cuatro opciones y el foco en el enunciado; el texto ya no está", async ({
    page,
  }) => {
    await leerManual(page, 20_000);
    await botonResponder(page).click();
    const p = PREGUNTAS_DE_PRUEBA[0];
    if (!p) throw new Error("Falta la pregunta 1");
    await expect(page.getByText("Pregunta 1 de 5", { exact: true })).toBeVisible();
    const enunciado = page.getByRole("heading", { name: p.enunciado, exact: true });
    await expect(enunciado).toBeVisible();
    await expect(enunciado).toBeFocused();
    for (const o of opciones(page, 0)) {
      await expect(o).toBeVisible();
      await expect(o).toBeEnabled();
    }
    // Sin pistas antes de elegir.
    await expect(page.locator('[data-correcta="true"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Continuar", exact: true })).toHaveCount(0);
    await expect(aviso(page, /Muy bien|Casi/)).toHaveCount(0);
    // El texto no se puede volver a mirar.
    for (const f of FRASES_DEL_CUENTO) await expect(fraseVisible(page, f)).toHaveCount(0);
    expect((await leer(page)).renglones).toEqual([]);
    expect(await renglonesLegibles(page)).toEqual([]);
    await expect(punto(page)).toBeHidden();
    await expect(tituloFin(page)).toBeHidden();
  });
});

test.describe("responder una pregunta", () => {
  test("al acertar: «¡Muy bien!» anunciado, opciones fijas, la elegida marcada y «Continuar»", async ({
    page,
  }) => {
    await leerManual(page, 20_000);
    await botonResponder(page).click();
    const p = PREGUNTAS_DE_PRUEBA[0];
    if (!p) throw new Error("Falta la pregunta 1");
    const ops = opciones(page, 0);
    const correcta = ops[p.correcta] as Locator;
    await correcta.click();
    await expect(aviso(page, "¡Muy bien!")).toBeVisible();
    await expect(aviso(page, "Casi")).toHaveCount(0);
    for (const o of ops) await expect(o).toBeDisabled();
    await expect(correcta).toHaveAttribute("aria-pressed", "true");
    await expect(correcta).toHaveAttribute("data-correcta", "true");
    for (const [k, o] of ops.entries()) {
      if (k === p.correcta) continue;
      await expect(o).not.toHaveAttribute("aria-pressed", "true");
      await expect(o).not.toHaveAttribute("data-correcta", "true");
    }
    await expect(page.locator('[data-correcta="true"]')).toHaveCount(1);
    await expect(botonContinuar(page)).toBeVisible();
    // No se puede cambiar la respuesta.
    await (ops[(p.correcta + 1) % 4] as Locator).click({ force: true });
    await expect(correcta).toHaveAttribute("aria-pressed", "true");
    await expect(ops[(p.correcta + 1) % 4] as Locator).not.toHaveAttribute("aria-pressed", "true");
    await expect(aviso(page, "¡Muy bien!")).toBeVisible();
  });

  test("al fallar: «Casi. La respuesta era: …» anunciado, la correcta marcada, sin rojo, y «Continuar» lleva a la siguiente", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await leerManual(page, 20_000);
    await botonResponder(page).click();
    const p = PREGUNTAS_DE_PRUEBA[0];
    if (!p) throw new Error("Falta la pregunta 1");
    const ops = opciones(page, 0);
    const mal = (p.correcta + 2) % 4;
    await (ops[mal] as Locator).click();
    const correctaTexto = p.opciones[p.correcta] as string;
    await expect(aviso(page, `Casi. La respuesta era: ${correctaTexto}`)).toBeVisible();
    await expect(aviso(page, "¡Muy bien!")).toHaveCount(0);
    for (const o of ops) await expect(o).toBeDisabled();
    await expect(ops[mal] as Locator).toHaveAttribute("aria-pressed", "true");
    await expect(ops[mal] as Locator).not.toHaveAttribute("data-correcta", "true");
    await expect(ops[p.correcta] as Locator).toHaveAttribute("data-correcta", "true");
    await expect(ops[p.correcta] as Locator).not.toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-correcta="true"]')).toHaveCount(1);
    await expect(botonContinuar(page)).toBeVisible();
    // Sin los rojos del punto, en claro y en oscuro.
    expect(await conColorEnPantalla(page, ROJO_CLARO)).toEqual([]);
    await page.emulateMedia({ colorScheme: "dark" });
    expect(await conColorEnPantalla(page, ROJO_OSCURO)).toEqual([]);
    await page.emulateMedia({ colorScheme: "light" });

    // «Continuar» lleva a la pregunta 2, limpia y con el foco en su enunciado.
    await botonContinuar(page).click();
    const p2 = PREGUNTAS_DE_PRUEBA[1];
    if (!p2) throw new Error("Falta la pregunta 2");
    await expect(page.getByText("Pregunta 2 de 5", { exact: true })).toBeVisible();
    await expect(page.getByText("Pregunta 1 de 5", { exact: true })).toHaveCount(0);
    const enunciado = page.getByRole("heading", { name: p2.enunciado, exact: true });
    await expect(enunciado).toBeFocused();
    await expect(page.getByRole("heading", { name: p.enunciado, exact: true })).toHaveCount(0);
    for (const o of opciones(page, 1)) await expect(o).toBeEnabled();
    await expect(page.locator('[data-correcta="true"]')).toHaveCount(0);
    await expect(page.locator('[aria-pressed="true"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Continuar", exact: true })).toHaveCount(0);
    await expect(aviso(page, /Muy bien|Casi/)).toHaveCount(0);
  });

  test("al acertar tampoco se usan los rojos del punto (claro y oscuro)", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await leerManual(page, 20_000);
    await botonResponder(page).click();
    const p = PREGUNTAS_DE_PRUEBA[0];
    if (!p) throw new Error("Falta la pregunta 1");
    await (opciones(page, 0)[p.correcta] as Locator).click();
    await expect(aviso(page, "¡Muy bien!")).toBeVisible();
    expect(await conColorEnPantalla(page, ROJO_OSCURO)).toEqual([]);
    await page.emulateMedia({ colorScheme: "light" });
    expect(await conColorEnPantalla(page, ROJO_CLARO)).toEqual([]);
  });

  test("las cinco preguntas van una por pantalla, en orden, cada una con sus opciones exactas", async ({
    page,
  }) => {
    await leerManual(page, 20_000);
    await botonResponder(page).click();
    for (const [i, p] of PREGUNTAS_DE_PRUEBA.entries()) {
      await expect(page.getByText(`Pregunta ${i + 1} de 5`, { exact: true })).toBeVisible();
      const enunciado = page.getByRole("heading", { name: p.enunciado, exact: true });
      await expect(enunciado).toBeFocused();
      const ops = opciones(page, i);
      for (const o of ops) await expect(o).toBeVisible();
      // Solo esta pregunta está en la pantalla.
      for (const [k, otra] of PREGUNTAS_DE_PRUEBA.entries()) {
        if (k === i) continue;
        await expect(page.getByRole("heading", { name: otra.enunciado, exact: true })).toHaveCount(
          0,
        );
      }
      for (const f of FRASES_DEL_CUENTO) await expect(fraseVisible(page, f)).toHaveCount(0);
      // Las acertadas y las falladas se alternan.
      const elegida = i % 2 === 0 ? p.correcta : (p.correcta + 1) % 4;
      await (ops[elegida] as Locator).click();
      await expect(
        aviso(
          page,
          i % 2 === 0 ? "¡Muy bien!" : `Casi. La respuesta era: ${p.opciones[p.correcta]}`,
        ),
      ).toBeVisible();
      // Con el teclado: «Continuar» se alcanza y se usa con Enter.
      await botonContinuar(page).focus();
      await page.keyboard.press("Enter");
    }
    await expect(tituloResultados(page)).toBeVisible();
    await expect(main(page)).toContainText(patron("Comprensión", "3", "de", "5"));
  });

  test("las opciones se eligen con el teclado", async ({ page }) => {
    await leerManual(page, 20_000);
    await botonResponder(page).click();
    const p = PREGUNTAS_DE_PRUEBA[0];
    if (!p) throw new Error("Falta la pregunta 1");
    const correcta = opciones(page, 0)[p.correcta] as Locator;
    await correcta.focus();
    await page.keyboard.press("Enter");
    await expect(aviso(page, "¡Muy bien!")).toBeVisible();
    await expect(correcta).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("resultados", () => {
  test("manual, 65 s y 4 de 5: comprensión, PPM efectiva destacada, velocidad y tiempo con los números de calcularResultado", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await leerManual(page, 65_000);
    await expect(main(page)).toContainText("Leíste el texto en 1:05");
    await responderTodas(page, [true, true, true, true, false]);
    const r = calcularResultado({
      modo: "manual",
      palabras: D.palabras,
      tiempoMs: 65_000,
      aciertos: 4,
      preguntas: TOTAL_PREGUNTAS,
    });
    if (r.ppm === null || r.ppmEfectiva === null) throw new Error("En manual hay PPM");
    const ppm = Math.round(r.ppm);
    const efectiva = Math.round(r.ppmEfectiva);
    const m = main(page);
    await expect(tituloResultados(page)).toBeVisible();
    await expect(m).toContainText(patron("Comprensión", "4", "de", "5"));
    await expect(m).toContainText(patron("PPM efectiva", entero(efectiva)));
    await expect(m).toContainText(patron("Velocidad", entero(ppm), "PPM"));
    await expect(m).toContainText(patron("Tiempo", formatoTiempo(65_000)));
    // Sin la nota de lectura superficial (122 PPM).
    expect(r.fiable).toBe(true);
    await expect(m).not.toContainText(NOTA_SUPERFICIAL);
    await expect(m).not.toContainText("Leíste muy rápido");
    await expect(m).not.toContainText(NOTA_DEMASIADO_RAPIDO);
    // La PPM nunca sin la comprensión al lado: las dos se ven a la vez.
    const comprension = m.getByText(/Comprensión/).first();
    const ppmEfectiva = m.getByText(/PPM efectiva/).first();
    await expect(comprension).toBeInViewport();
    await expect(ppmEfectiva).toBeInViewport();
    // Los números son enteros (sin decimales en ninguna parte de los resultados).
    await expect(m).not.toContainText(/\d[.,]\d+\s*PPM/);
    // Las preguntas ya no están.
    await expect(page.getByText(/Pregunta \d de 5/)).toHaveCount(0);
    await expect(botonLeerOtraVez(page)).toBeVisible();
    await expect(botonVolverFin(page)).toBeVisible();
  });

  test("manual, 65 s y 5 de 5: PPM efectiva igual a la velocidad", async ({ page }) => {
    await leerManual(page, 65_000);
    await responderTodas(page, [true, true, true, true, true]);
    const r = calcularResultado({
      modo: "manual",
      palabras: D.palabras,
      tiempoMs: 65_000,
      aciertos: 5,
      preguntas: TOTAL_PREGUNTAS,
    });
    const ppm = Math.round(r.ppm as number);
    await expect(main(page)).toContainText(patron("Comprensión", "5", "de", "5"));
    await expect(main(page)).toContainText(patron("PPM efectiva", entero(ppm)));
    await expect(main(page)).toContainText(patron("Velocidad", entero(ppm), "PPM"));
  });

  test("automático: comprensión y «Velocidad configurada: 500 PPM (no es una medición)», sin PPM efectiva ni velocidad medida", async ({
    page,
  }) => {
    await page.clock.install();
    await abrirLector(page);
    await congelarReloj(page);
    await elegirAutomatico(page, 500);
    await botonEmpezar(page).click();
    await expect(punto(page)).toBeVisible();
    await correrHastaElFin(page);
    await expect(main(page)).not.toContainText(/PPM|palabras por minuto/i);
    await responderTodas(page, [true, false, true, true, false]);
    const m = main(page);
    await expect(m).toContainText(patron("Comprensión", "3", "de", "5"));
    await expect(m).toContainText("Velocidad configurada: 500 PPM (no es una medición)");
    await expect(m).not.toContainText("PPM efectiva");
    await expect(m).not.toContainText(/Velocidad\s*\d+\s*PPM/);
    await expect(m).not.toContainText(NOTA_SUPERFICIAL);
    await expect(m).not.toContainText(NOTA_DEMASIADO_RAPIDO);
  });

  test("automático a 200 PPM (la velocidad por defecto) y sin aciertos: sin nota superficial", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.clock.install();
    await abrirLector(page);
    await congelarReloj(page);
    await elegirAutomatico(page);
    await botonEmpezar(page).click();
    await correrHastaElFin(page);
    await responderTodas(page, [false, false, false, false, false]);
    const m = main(page);
    await expect(m).toContainText(patron("Comprensión", "0", "de", "5"));
    await expect(m).toContainText("Velocidad configurada: 200 PPM (no es una medición)");
    await expect(m).not.toContainText("PPM efectiva");
    await expect(m).not.toContainText("Leíste muy rápido");
  });
});

test.describe("nota de lectura superficial", () => {
  test("manual muy rápido (10 s, más de 600 PPM) y 2 de 5: aparece la nota", async ({ page }) => {
    await leerManual(page, 10_000);
    await responderTodas(page, [true, false, true, false, false]);
    const r = calcularResultado({
      modo: "manual",
      palabras: D.palabras,
      tiempoMs: 10_000,
      aciertos: 2,
      preguntas: TOTAL_PREGUNTAS,
    });
    expect(r.ppm as number).toBeGreaterThan(600);
    expect(r.ppm as number).toBeLessThanOrEqual(1500);
    expect(r.fiable).toBe(false);
    const m = main(page);
    await expect(m).toContainText(NOTA_SUPERFICIAL);
    await expect(m).not.toContainText(NOTA_DEMASIADO_RAPIDO);
    // La velocidad sigue junto a la comprensión.
    await expect(m).toContainText(patron("Comprensión", "2", "de", "5"));
    await expect(m).toContainText(
      patron("PPM efectiva", entero(Math.round(r.ppmEfectiva as number))),
    );
    await expect(m).toContainText(patron("Velocidad", entero(Math.round(r.ppm as number)), "PPM"));
  });

  test("manual muy rápido (10 s) y 3 de 5 (justo el 60 %): no aparece", async ({ page }) => {
    await leerManual(page, 10_000);
    await responderTodas(page, [true, true, true, false, false]);
    expect(
      calcularResultado({
        modo: "manual",
        palabras: D.palabras,
        tiempoMs: 10_000,
        aciertos: 3,
        preguntas: TOTAL_PREGUNTAS,
      }).fiable,
    ).toBe(true);
    await expect(main(page)).toContainText(patron("Comprensión", "3", "de", "5"));
    await expect(main(page)).not.toContainText("Leíste muy rápido");
    await expect(main(page)).not.toContainText(NOTA_DEMASIADO_RAPIDO);
  });

  test("manual demasiado rápido (5 s, más de 1500 PPM) y 5 de 5: aparece «Fue tan rápido…», no la superficial", async ({
    page,
  }) => {
    await leerManual(page, 5_000);
    await responderTodas(page, [true, true, true, true, true]);
    const r = calcularResultado({
      modo: "manual",
      palabras: D.palabras,
      tiempoMs: 5_000,
      aciertos: 5,
      preguntas: TOTAL_PREGUNTAS,
    });
    expect(r.ppm as number).toBeGreaterThan(1500);
    expect(r.fiable).toBe(false);
    const m = main(page);
    await expect(m).toContainText(NOTA_DEMASIADO_RAPIDO);
    await expect(m).not.toContainText(NOTA_SUPERFICIAL);
    // La velocidad sigue junto a la comprensión.
    await expect(m).toContainText(patron("Comprensión", "5", "de", "5"));
    await expect(m).toContainText(
      patron("PPM efectiva", entero(Math.round(r.ppmEfectiva as number))),
    );
    await expect(m).toContainText(patron("Velocidad", entero(Math.round(r.ppm as number)), "PPM"));
  });

  test("manual demasiado rápido (5 s) y 1 de 5: la nota es «Fue tan rápido…», no la superficial", async ({
    page,
  }) => {
    await leerManual(page, 5_000);
    await responderTodas(page, [true, false, false, false, false]);
    await expect(main(page)).toContainText(patron("Comprensión", "1", "de", "5"));
    await expect(main(page)).toContainText(NOTA_DEMASIADO_RAPIDO);
    await expect(main(page)).not.toContainText(NOTA_SUPERFICIAL);
  });

  test("lectura normal (65 s) con 0 de 5: no aparece", async ({ page }) => {
    await leerManual(page, 65_000);
    await responderTodas(page, [false, false, false, false, false]);
    await expect(main(page)).toContainText(patron("Comprensión", "0", "de", "5"));
    await expect(main(page)).toContainText(patron("PPM efectiva", entero(0)));
    await expect(main(page)).not.toContainText("Leíste muy rápido");
  });
});

test.describe("leer otra vez y volver sin guardar nada", () => {
  test("«Leer otra vez» vuelve a la vista previa; «Volver» a Inicio; nada se guarda en el dispositivo", async ({
    page,
  }) => {
    await page.clock.install();
    await abrirLector(page);
    const antes = await volcarDatos(page);
    await congelarReloj(page);
    await empezar(page);
    await leerManualEn(page, N, 30_000);
    await responderTodas(page, [true, true, false, true, true]);
    expect(await volcarDatos(page)).toBe(antes);

    await botonLeerOtraVez(page).click();
    await expect(tituloLector(page)).toBeVisible();
    await expect(botonEmpezar(page)).toBeVisible();
    await expect(grupoSalto(page)).toBeVisible();
    await expect(tituloResultados(page)).toBeHidden();
    expect(await volcarDatos(page)).toBe(antes);

    // Otra vuelta, ahora con «Volver».
    await empezar(page);
    await leerManualEn(page, N, 10_000);
    await expect(main(page)).toContainText("Leíste el texto en 0:10");
    await responderTodas(page, [false, true, false, true, true]);
    await expect(main(page)).toContainText(patron("Tiempo", "0:10"));
    expect(await volcarDatos(page)).toBe(antes);
    await botonVolverFin(page).click();
    await volvioARutaOPerfil(page);
    expect(await volcarDatos(page)).toBe(antes);
  });

  test("«Leer otra vez» desde «¡Terminaste!» sigue volviendo a la vista previa sin preguntas", async ({
    page,
  }) => {
    await leerManual(page, 5_000);
    await botonLeerOtraVez(page).click();
    await expect(botonEmpezar(page)).toBeVisible();
    await expect(tituloResultados(page)).toHaveCount(0);
    await expect(page.getByText(/Pregunta \d de 5/)).toHaveCount(0);
  });
});

test.describe("CSP y sin conexión con preguntas y resultados", () => {
  test("con las cabeceras reales (CSP), leer, responder y ver los resultados no da violaciones, errores ni pedidos externos", async ({
    page,
  }) => {
    const sitio = await servirDistConCabeceras();
    try {
      const v = await vigilar(page, () => sitio.url);
      await page.clock.install();
      await page.goto(`${sitio.url}/`);
      await page.getByRole("link", { name: "Empezar" }).click();
      await page.getByRole("radio", { name: "Gato" }).check();
      await page.getByLabel("Tu apodo").fill("Mateo");
      await page.getByRole("button", { name: "Listo" }).click();
      await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toBeVisible();
      await accion(page, "Más tarde").click();
      await esperarRuta(page);
      await irAPerfil(page, "Mateo");
      await enlaceLector(page).click();
      await expect(tituloLector(page)).toBeVisible();
      await esperarListo(page);
      await congelarReloj(page);
      // Manual hasta los resultados.
      await empezar(page);
      await leerManualEn(page, N, 65_000);
      await responderTodas(page, [true, true, true, true, false]);
      await expect(main(page)).toContainText(patron("PPM efectiva"));
      // Automático hasta los resultados.
      await botonLeerOtraVez(page).click();
      await elegirAutomatico(page, 500);
      await botonEmpezar(page).click();
      await correrHastaElFin(page);
      await responderTodas(page, [false, true, true, true, false]);
      await expect(main(page)).toContainText("Velocidad configurada: 500 PPM");
      await page.waitForLoadState("networkidle");
      expect(v.errores).toEqual([]);
      expect(v.ajenas).toEqual([]);
    } finally {
      await sitio.cerrar();
    }
  });

  test("sin conexión, después de la primera carga, se responden las preguntas y se ven los resultados sin errores", async ({
    page,
    context,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    await irAlLector(page);
    await empezar(page);
    for (let i = 0; i < N; i++) {
      if (await tituloFin(page).isVisible()) break;
      await page.getByRole("button", { name: "Siguiente", exact: true }).click();
    }
    await expect(tituloFin(page)).toBeVisible();
    await responderTodas(page, [true, true, true, false, true]);
    await expect(main(page)).toContainText(patron("Comprensión", "4", "de", "5"));
    await expect(main(page)).toContainText(patron("PPM efectiva"));
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });
});
