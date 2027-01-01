// @QA Bolt 027: Safy animada, celebraciones y sonidos en Chromium real, con la versión compilada.
// Escritas antes de implementar (D-31). Nombres de interfaz fijados en e2e/ayudas-celebraciones.ts.
// Plan: docs/bolts/027-safy-celebraciones-y-sonidos.md (aprobado con sus dos recomendaciones).
//
// Interpretaciones fijadas:
// - Zona horaria de Bolivia; «hoy» es el martes 5 de enero de 2027 (como en el Bolt 025).
// - Para una celebración de LECCIÓN pura se siembra una lectura de antes (así «Primera lectura» ya
//   está ganada) y se lee Luciérnaga con 4 de 5 en 2 minutos (sin meta ni medalla nueva).
// - MEDALLA: un perfil sin lecturas hace Luciérnaga con 5 de 5 (gana «Primera lectura» y
//   «Comprensión perfecta»). META: 4 minutos sembrados hoy y Luciérnaga de 2 minutos. UNIDAD:
//   «Capítulo guiado» aprobado por primera vez (termina la Unidad 1).
// - «Sin robar el foco»: el foco queda en el h2 del resultado (como hoy), nada de la celebración es
//   enfocable y «Continuar» nunca queda tapado.
// - «Desaparece solo en 2 s o menos»: la hoja de estilos del confeti termina en 2 s o menos, y tras
//   2 s de reloj (y un margen real corto) ya no está.
// - Sonidos: se cuenta cada `start` de un nodo de Web Audio (no se distingue cuál sonido es; eso
//   lo cubren las pruebas unitarias de `tocar`).
import { expect, type Page, test } from "@playwright/test";
import { alertaNoSePudo, avisoGuardado, irAAjustes, NO_SE_PUDO } from "./ayudas-ajustes";
import { CAPITULO, prepararCapitulo, tituloTerminaste } from "./ayudas-capitulo";
import {
  anilloMeta,
  animacionesCorriendo,
  anuncios,
  celebracion,
  celebracionVisible,
  confeti,
  conRojo,
  continuar,
  cuantosSonidos,
  enfocablesEnCelebracion,
  espiarAudio,
  estaTapado,
  finDeAnimaciones,
  finSegunCss,
  foco,
  grabarAnuncios,
  interruptorSonidos,
  type ModoAudio,
  medallaNueva,
  safy,
  sonidosLeyendo,
  vecesAnunciado,
  verCelebracion,
  verSafyFestejo,
} from "./ayudas-celebraciones";
import { actualizarPerfil, agregarSesion } from "./ayudas-importar";
import { vigilar } from "./ayudas-lector";
import { boton, botonSiguiente } from "./ayudas-lectura";
import {
  abrirLuciernaga,
  aciertosDe,
  alertaGuardar,
  botonContinuar,
  botonTermine,
  elegidaEn,
  empezar,
  irAlUltimo,
  LISTA,
  leerEn,
  mateoConUnidad0,
  responder,
  responderUna,
  texto,
  tituloCompletada,
  tituloNoLlegaste,
} from "./ayudas-luciernaga";
import { idsGuardados, irALogros } from "./ayudas-medallas";
import { sembrarMinutos } from "./ayudas-meta";
import { crearConLaInterfaz, focoEnTitulo, medir, sembrarPerfiles } from "./ayudas-perfiles";
import { cuotaLlena, simularCuotaLlena } from "./ayudas-recuperacion";
import {
  datosRenglon,
  empezarRenglon,
  type Jugada,
  jugarRenglon,
  prepararRenglon,
} from "./ayudas-renglon-y-papel";
import { congelarReloj } from "./ayudas-resultados";
import { esperarRuta, idSembrado, irAPerfil, irARuta } from "./ayudas-ruta";
import {
  abrirTestDesdeLaRuta,
  empezarTest,
  responderTest,
  botonTermine as termineTest,
} from "./ayudas-test-lectura";
import { dentroDelAncho, perfilGuardado, premio, relojEn } from "./ayudas-xp";

test.use({ timezoneId: "America/La_Paz" });

const HOY = "2027-01-05T10:00:00-04:00";
const TEMPRANO = new Date("2027-01-05T08:00:00-04:00").toISOString();
const P1 = LISTA[0] as string;
const TIEMPO = 120_000;
const MIN = 60_000;
const CAP = CAPITULO.misterio; // «mezclar» empieza por misterio
const NUEVA_PERFECTA = "Nueva medalla: Comprensión perfecta";
const NUEVA_PRIMERA = "Nueva medalla: Primera lectura";
const META = "¡Cumpliste tu meta de hoy!";
const UNIDAD = "¡Unidad terminada!";
const RAPIDAS: Jugada[] = Array.from({ length: 8 }, () => ({ acierta: true, ms: 500 }));

// ---------- Llegar ----------

/** Mateo con la Unidad 0 y SIN lecturas, en la ruta (la ruta le da «Unidad completada»). */
async function mateoHoy(page: Page, cambios?: Record<string, unknown>): Promise<string> {
  await relojEn(page, HOY);
  const id = await mateoConUnidad0(page, [], cambios);
  await expect.poll(() => idsGuardados(page)).toEqual(["unidad-completada"]);
  return id;
}

/** Mateo con la Unidad 0 y una lectura de ayer con guía: «Primera lectura» ya ganada. */
async function mateoConHistoria(page: Page, cambios?: Record<string, unknown>): Promise<string> {
  const id = await mateoHoy(page, cambios);
  await agregarSesion(page, {
    id: `${id}-ayer`,
    perfil_id: id,
    texto_id: "practica-2",
    leccion_id: null,
    palabras: 250,
    tiempo_ms: 100_000,
    ppm: 150,
    comprension_pct: 60,
    ppm_efectiva: 90,
    modo: "manual",
    tamano_salto: 2,
    palabras_por_grupo_media: 1.8,
    con_guia: true,
    ppm_configurada: null,
    es_test: false,
    fiable: true,
    creado_en: "2027-01-04T15:00:00.000Z",
  });
  // Logros y la ruta revisan las medallas del historial (sin celebrar).
  await irALogros(page);
  await irARuta(page);
  await expect.poll(() => idsGuardados(page)).toEqual(["primera-lectura", "unidad-completada"]);
  return id;
}

/** Desde la ruta: Luciérnaga con `aciertos` de 5 en TIEMPO; queda en el resultado. */
async function hacerLuciernaga(
  page: Page,
  aciertos: number,
  estado: "actual" | "hecha" = "actual",
) {
  await abrirLuciernaga(page, estado);
  await congelarReloj(page);
  await leerEn(page, TIEMPO);
  const id = await textoEnPantalla(page);
  await responder(page, id, aciertosDe(aciertos));
}

/** El id del texto que se leyó (el de la primera pregunta en pantalla). */
async function textoEnPantalla(page: Page): Promise<string> {
  for (const id of LISTA) {
    const p = texto(id).preguntas[0];
    if (p && (await page.getByRole("heading", { name: p.enunciado, exact: true }).count()) > 0)
      return id;
  }
  throw new Error("no se reconoce el texto de las preguntas");
}

/** Capítulo guiado aprobado por primera vez: «¡Terminaste la Unidad 1!». */
async function terminarUnidad1(page: Page) {
  await prepararCapitulo(page, { textoId: CAP });
  await leerEn(page, TIEMPO);
  await responder(page, CAP, aciertosDe(4));
  await expect(tituloTerminaste(page)).toBeVisible();
}

async function irAAjustesDesdeLaRuta(page: Page) {
  await irAPerfil(page);
  await irAAjustes(page);
}

/** Lo común de toda celebración en el resultado: foco, nada enfocable, «Continuar» libre. */
async function sinRobarElFoco(page: Page) {
  await focoEnTitulo(page);
  expect((await foco(page)).enCelebracion, "el foco no está en la celebración").toBe(false);
  expect(await enfocablesEnCelebracion(page)).toEqual([]);
  expect(await estaTapado(continuar(page)), "«Continuar» no queda tapado").toBe(false);
}

// ====================================================================================

test.describe("Historia 1: Safy viva en la explicación", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("Luciérnaga: Safy con data-animacion «viva» y una animación en su hoja de estilos", async ({
    page,
  }) => {
    await mateoHoy(page);
    await abrirLuciernaga(page, "actual", P1);
    await expect(safy(page).first()).toHaveAttribute("data-animacion", "viva");
    expect(await finSegunCss(safy(page).first())).toBeGreaterThan(0);
  });

  test("Capítulo guiado: también viva", async ({ page }) => {
    await prepararCapitulo(page, { textoId: CAP });
    await expect(safy(page).first()).toHaveAttribute("data-animacion", "viva");
  });

  test("«Encuentra tu renglón»: también viva", async ({ page }) => {
    await prepararRenglon(page);
    await expect(safy(page).first()).toHaveAttribute("data-animacion", "viva");
  });
});

test.describe("Historia 1: las celebraciones, de menos a más", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("lección completada: Safy festeja, «+15 XP» a la vista, sin confeti ni medalla ni anillo", async ({
    page,
  }) => {
    await grabarAnuncios(page);
    await mateoConHistoria(page);
    await hacerLuciernaga(page, 4);
    await expect(tituloCompletada(page)).toBeVisible();
    await verCelebracion(page, "leccion");
    await verSafyFestejo(page);
    expect(await finSegunCss(safy(page).first()), "el festejo se mueve").toBeGreaterThan(0);
    await expect(premio(page)).toContainText("+15 XP");
    await expect(confeti(page)).toHaveCount(0);
    await expect(medallaNueva(page)).toHaveCount(0);
    await expect(anilloMeta(page)).toHaveCount(0);
    await sinRobarElFoco(page);
    // La cuenta de la XP es visual: ningún número intermedio se anuncia.
    for (const t of await anuncios(page))
      for (const m of t.matchAll(/\+(\d+) XP/g)) expect(m[1], `anuncio «${t}»`).toBe("15");
  });

  for (const tema of ["light", "dark"] as const)
    test(`no llegar (tema ${tema === "dark" ? "oscuro" : "claro"}): Safy en pose de ánimo, celebración «animo» y ningún rojo`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: tema });
      await mateoConHistoria(page);
      await hacerLuciernaga(page, 2);
      await expect(tituloNoLlegaste(page)).toBeVisible();
      await verCelebracion(page, "animo");
      await expect(safy(page).first()).toHaveAttribute("data-pose", "animo");
      await expect(safy(page).first()).not.toHaveAttribute("data-animacion", "festejo");
      await expect(confeti(page)).toHaveCount(0);
      await expect(medallaNueva(page)).toHaveCount(0);
      expect(await conRojo(page)).toEqual([]);
    });

  test("medalla nueva: una por medalla, anunciada una sola vez, sin confeti y sin robar el foco", async ({
    page,
  }) => {
    await grabarAnuncios(page);
    await mateoHoy(page);
    await hacerLuciernaga(page, 5);
    await expect(tituloCompletada(page)).toBeVisible();
    await verCelebracion(page, "medalla");
    await verSafyFestejo(page);
    await expect(medallaNueva(page)).toHaveCount(2);
    await expect(confeti(page)).toHaveCount(0); // decisión 2: confeti solo al terminar una unidad
    await expect.poll(() => vecesAnunciado(page, NUEVA_PERFECTA)).toBe(1);
    await expect.poll(() => vecesAnunciado(page, NUEVA_PRIMERA)).toBe(1);
    await sinRobarElFoco(page);
    const css = await finSegunCss(celebracion(page));
    expect(css, "la medalla gira").toBeGreaterThan(0);
    expect(css, "y termina en 2 s o menos").toBeLessThanOrEqual(2);
    expect(await finDeAnimaciones(celebracion(page))).toBeLessThanOrEqual(2_000);

    await page.clock.runFor(2_100);
    await page.waitForTimeout(300);
    await sinRobarElFoco(page);
    // Se anunció una vez y no se repite.
    expect(await vecesAnunciado(page, NUEVA_PERFECTA)).toBe(1);
    await expect(premio(page)).toContainText("🏅 Nueva medalla: Comprensión perfecta");
    await botonContinuar(page).click();
    await esperarRuta(page);
  });

  test("meta del día cumplida: el anillo alrededor de 🎯, anunciado una sola vez, sin confeti", async ({
    page,
  }) => {
    await grabarAnuncios(page);
    const id = await mateoConHistoria(page);
    await sembrarMinutos(page, id, 4 * MIN, TEMPRANO);
    await irALogros(page);
    await irARuta(page);
    await hacerLuciernaga(page, 4);
    await expect(tituloCompletada(page)).toBeVisible();
    await verCelebracion(page, "meta");
    await expect(anilloMeta(page)).toHaveCount(1);
    await expect(medallaNueva(page)).toHaveCount(0);
    await expect(confeti(page)).toHaveCount(0);
    await expect.poll(() => vecesAnunciado(page, META)).toBe(1);
    await sinRobarElFoco(page);
    expect(await finSegunCss(celebracion(page))).toBeLessThanOrEqual(2);
  });

  test("unidad terminada: confeti decorativo que se va solo en 2 s o menos, anunciado una vez, sin tapar «Continuar»", async ({
    page,
  }) => {
    await grabarAnuncios(page);
    await terminarUnidad1(page);
    await verCelebracion(page, "unidad");
    await verSafyFestejo(page);
    await expect(confeti(page)).toHaveCount(1);
    await expect(confeti(page)).toHaveAttribute("aria-hidden", "true");
    const css = await finSegunCss(confeti(page));
    expect(css, "el confeti se mueve").toBeGreaterThan(0);
    expect(css, "y termina en 2 s o menos").toBeLessThanOrEqual(2);
    await expect.poll(() => vecesAnunciado(page, UNIDAD)).toBe(1);
    await sinRobarElFoco(page);

    await page.clock.runFor(2_000);
    await expect(confeti(page)).toHaveCount(0, { timeout: 2_500 });
    await sinRobarElFoco(page);
    expect(await vecesAnunciado(page, UNIDAD)).toBe(1);
    await botonContinuar(page).click();
    await esperarRuta(page);
  });

  test("un juego completado («Encuentra tu renglón») también festeja", async ({ page }) => {
    await prepararRenglon(page);
    await empezarRenglon(page);
    await jugarRenglon(page, datosRenglon(0), RAPIDAS);
    await verSafyFestejo(page);
    await expect(celebracion(page)).toHaveCount(1);
    expect(["leccion", "meta", "medalla"]).toContain(
      await celebracion(page).getAttribute("data-celebracion"),
    );
    await expect(confeti(page)).toHaveCount(0);
  });

  test("si guardar falla: ninguna celebración (no se festeja lo que no quedó guardado)", async ({
    page,
  }) => {
    await simularCuotaLlena(page);
    await mateoHoy(page);
    await abrirLuciernaga(page, "actual", P1);
    await congelarReloj(page);
    await leerEn(page, TIEMPO);
    for (let i = 0; i < 4; i++) await responderUna(page, P1, i, true);
    await cuotaLlena(page, true);
    await responderUna(page, P1, 4, true);
    await expect(alertaGuardar(page)).toBeVisible();
    await expect(celebracionVisible(page)).toHaveCount(0);
    await expect(confeti(page)).toHaveCount(0);
    await expect(medallaNueva(page)).toHaveCount(0);
    await cuotaLlena(page, false);
  });
});

// ====================================================================================

test.describe("Historia 1: con «reducir movimiento»", () => {
  test.use({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });

  test("explicación: Safy sin moverse", async ({ page }) => {
    await mateoHoy(page);
    await abrirLuciernaga(page, "actual", P1);
    await expect(safy(page).first()).toBeVisible();
    expect(await animacionesCorriendo(page)).toEqual([]);
  });

  test("medalla: el mismo contenido, todo quieto", async ({ page }) => {
    await grabarAnuncios(page);
    await mateoHoy(page);
    await hacerLuciernaga(page, 5);
    await verCelebracion(page, "medalla");
    await expect(safy(page).first()).toHaveAttribute("data-pose", "celebrando");
    await expect(medallaNueva(page)).toHaveCount(2);
    // 5 de 5: 10 XP base + 5 por aprobar + 5 por el 100 % de comprensión.
    await expect(premio(page)).toContainText("+20 XP");
    await expect(premio(page)).toContainText("🏅 Nueva medalla: Comprensión perfecta");
    expect(await animacionesCorriendo(page)).toEqual([]);
    await expect.poll(() => vecesAnunciado(page, NUEVA_PERFECTA)).toBe(1);
    await sinRobarElFoco(page);
  });

  test("meta: el anillo está, quieto", async ({ page }) => {
    const id = await mateoConHistoria(page);
    await sembrarMinutos(page, id, 4 * MIN, TEMPRANO);
    await irALogros(page);
    await irARuta(page);
    await hacerLuciernaga(page, 4);
    await verCelebracion(page, "meta");
    await expect(anilloMeta(page)).toHaveCount(1);
    expect(await animacionesCorriendo(page)).toEqual([]);
  });

  test("unidad: sin confeti y sin animaciones, con su celebración y su anuncio", async ({
    page,
  }) => {
    await grabarAnuncios(page);
    await terminarUnidad1(page);
    await verCelebracion(page, "unidad");
    await expect(confeti(page)).toHaveCount(0);
    expect(await animacionesCorriendo(page)).toEqual([]);
    await expect.poll(() => vecesAnunciado(page, UNIDAD)).toBe(1);
    await sinRobarElFoco(page);
  });
});

// ====================================================================================

test.describe("Historia 1: nada se mueve al leer (solo el punto rojo)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  async function quieto(page: Page, etapa: string) {
    await expect(celebracion(page), etapa).toHaveCount(0);
    await expect(page.locator('[data-testid="safy"][data-animacion]'), etapa).toHaveCount(0);
    expect(await animacionesCorriendo(page), etapa).toEqual([]);
  }

  test("Luciérnaga: en la lectura y en las preguntas no hay animaciones ni celebración", async ({
    page,
  }) => {
    await mateoHoy(page);
    await abrirLuciernaga(page, "actual", P1);
    await congelarReloj(page);
    await empezar(page);
    await quieto(page, "al empezar a leer");
    await botonSiguiente(page).click();
    await botonSiguiente(page).click();
    await quieto(page, "leyendo");
    await irAlUltimo(page);
    await page.clock.runFor(TIEMPO);
    await botonTermine(page).click();
    await expect(page.getByText("Pregunta 1 de 5", { exact: true })).toBeVisible();
    await quieto(page, "pregunta 1");
    const p = texto(P1).preguntas[0];
    if (!p) throw new Error("falta la pregunta 1");
    await boton(page, p.opciones[elegidaEn(P1, 0, true)] as string).click();
    await quieto(page, "pregunta 1 elegida");
  });

  test("test de lectura: en la lectura y en las preguntas no hay animaciones ni celebración", async ({
    page,
  }) => {
    await page.clock.install();
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await abrirTestDesdeLaRuta(page);
    await congelarReloj(page);
    await empezarTest(page);
    await quieto(page, "test: leyendo");
    await page.clock.runFor(74_000);
    await termineTest(page).click();
    await expect(page.getByText("Pregunta 1 de 5", { exact: true })).toBeVisible();
    await quieto(page, "test: preguntas");
  });
});

// ====================================================================================

test.describe("Historia 1: 320 px y los dos temas", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const tema of ["light", "dark"] as const) {
    const nombre = tema === "dark" ? "oscuro" : "claro";

    test(`medalla (tema ${nombre}): sin scroll horizontal, dentro del ancho y «Continuar» libre`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: tema });
      await mateoHoy(page);
      await hacerLuciernaga(page, 5);
      await verCelebracion(page, "medalla");
      expect((await medir(page)).sx, "sin scroll horizontal").toBe(false);
      for (const m of await medallaNueva(page).all()) expect(await dentroDelAncho(m)).toBe(true);
      expect(await estaTapado(continuar(page))).toBe(false);
      await page.clock.runFor(2_100);
      expect((await medir(page)).sx).toBe(false);
      expect(await estaTapado(continuar(page))).toBe(false);
    });

    test(`unidad con confeti (tema ${nombre}): sin scroll horizontal, «Continuar» libre y el confeti se va solo`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: tema });
      await page.setViewportSize({ width: 320, height: 640 });
      await terminarUnidad1(page);
      await expect(confeti(page)).toHaveCount(1);
      expect((await medir(page)).sx, "sin scroll horizontal con confeti").toBe(false);
      expect(await estaTapado(continuar(page))).toBe(false);
      await page.clock.runFor(2_000);
      await expect(confeti(page)).toHaveCount(0, { timeout: 2_500 });
      expect((await medir(page)).sx).toBe(false);
    });
  }
});

// ====================================================================================

test.describe("Historia 2: sonidos apagados por defecto", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("un perfil nuevo: sonidos false en la base y el interruptor apagado", async ({ page }) => {
    await espiarAudio(page);
    await crearConLaInterfaz(page, "Lucía");
    expect((await perfilGuardado(page)).sonidos).toBe(false);
    await page.goto("/");
    await esperarRuta(page);
    await irAAjustesDesdeLaRuta(page);
    await expect(interruptorSonidos(page)).not.toBeChecked();
    expect(await cuantosSonidos(page)).toBe(0);
  });

  test("un perfil de antes (sin el campo): apagado y una lección entera no suena", async ({
    page,
  }) => {
    await espiarAudio(page);
    await mateoHoy(page);
    await irAAjustesDesdeLaRuta(page);
    await expect(interruptorSonidos(page)).not.toBeChecked();
    await irARuta(page);
    await hacerLuciernaga(page, 5);
    await verCelebracion(page, "medalla");
    expect(await cuantosSonidos(page)).toBe(0);
    expect((await perfilGuardado(page)).sonidos ?? false).toBe(false);
  });
});

test.describe("Historia 2: encender y apagar los sonidos", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("encender: suena la muestra y se guarda; suenan las respuestas y el final, nunca al leer; apagar: silencio. Sin pedidos externos ni archivos de audio", async ({
    page,
    baseURL,
  }) => {
    await espiarAudio(page);
    const v = await vigilar(page, () => baseURL ?? "");
    const medios: string[] = [];
    page.on("request", (r) => {
      if (
        r.resourceType() === "media" ||
        /\.(mp3|wav|ogg|oga|m4a|aac|flac|webm|opus)(\?|$)/i.test(r.url())
      )
        medios.push(r.url());
    });
    await mateoHoy(page);
    await irAAjustesDesdeLaRuta(page);
    expect(await cuantosSonidos(page)).toBe(0);

    await interruptorSonidos(page).click();
    await expect(interruptorSonidos(page)).toBeChecked();
    await expect(avisoGuardado(page)).toBeVisible();
    await expect.poll(() => cuantosSonidos(page), { message: "la muestra" }).toBeGreaterThan(0);
    await expect.poll(async () => (await perfilGuardado(page)).sonidos).toBe(true);
    await page.reload();
    // El perfil activo vive solo en memoria (D-32): al recargar se entra de nuevo por la ruta.
    await esperarRuta(page);
    await irAAjustesDesdeLaRuta(page);
    await expect(interruptorSonidos(page)).toBeChecked();

    // Una lección con los sonidos encendidos.
    await irARuta(page);
    await abrirLuciernaga(page, "actual", P1);
    await congelarReloj(page);
    await leerEn(page, TIEMPO);
    expect(await sonidosLeyendo(page), "nada suena mientras lees").toEqual([]);
    const preguntas = texto(P1).preguntas;
    for (let i = 0; i < preguntas.length; i++) {
      const p = preguntas[i];
      if (!p) throw new Error(`falta la pregunta ${i + 1}`);
      await expect(page.getByText(`Pregunta ${i + 1} de 5`, { exact: true })).toBeVisible();
      const antes = await cuantosSonidos(page);
      await boton(page, p.opciones[p.correcta] as string).click();
      await expect
        .poll(() => cuantosSonidos(page), { message: `el «tic» de la respuesta ${i + 1}` })
        .toBeGreaterThan(antes);
      const trasElegir = await cuantosSonidos(page);
      await boton(page, "Continuar").click();
      if (i === preguntas.length - 1) {
        await expect(tituloCompletada(page)).toBeVisible();
        await expect
          .poll(() => cuantosSonidos(page), { message: "el acorde del final y el brillo" })
          .toBeGreaterThan(trasElegir);
      }
    }
    expect(await sonidosLeyendo(page)).toEqual([]);

    // Apagar: el interruptor no suena y después nada suena.
    await botonContinuar(page).click();
    await esperarRuta(page);
    await irAAjustesDesdeLaRuta(page);
    const alApagar = await cuantosSonidos(page);
    await interruptorSonidos(page).click();
    await expect(interruptorSonidos(page)).not.toBeChecked();
    await expect(avisoGuardado(page)).toBeVisible();
    await expect.poll(async () => (await perfilGuardado(page)).sonidos).toBe(false);
    await irARuta(page);
    await hacerLuciernaga(page, 4, "hecha");
    expect(await cuantosSonidos(page), "apagados: silencio").toBe(alApagar);

    expect(v.ajenas).toEqual([]);
    expect(v.errores).toEqual([]);
    expect(medios).toEqual([]);
  });

  test("con los sonidos encendidos, el test de lectura no suena mientras lees", async ({
    page,
  }) => {
    await espiarAudio(page);
    await page.clock.install();
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await actualizarPerfil(page, idSembrado("Mateo", 0), { sonidos: true });
    await abrirTestDesdeLaRuta(page);
    await congelarReloj(page);
    await empezarTest(page);
    await page.clock.runFor(74_000);
    await termineTest(page).click();
    await expect(page.getByText("Pregunta 1 de 5", { exact: true })).toBeVisible();
    await responderTest(page, [true, true, true, false, true]);
    expect(await sonidosLeyendo(page)).toEqual([]);
  });

  test("si guardar falla, el interruptor vuelve a apagado y se avisa", async ({ page }) => {
    await simularCuotaLlena(page);
    await mateoHoy(page);
    await irAAjustesDesdeLaRuta(page);
    await cuotaLlena(page, true);
    await interruptorSonidos(page).click();
    await expect(alertaNoSePudo(page)).toBeVisible();
    await expect(alertaNoSePudo(page).first()).toHaveText(NO_SE_PUDO);
    await expect(interruptorSonidos(page)).not.toBeChecked();
    await cuotaLlena(page, false);
    expect((await perfilGuardado(page)).sonidos ?? false).toBe(false);
  });
});

test.describe("Historia 2: sin Web Audio o con el audio bloqueado no pasa nada", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  const MODOS: [ModoAudio, string][] = [
    ["sin-audio", "un navegador sin Web Audio"],
    ["bloqueado", "el audio bloqueado (el contexto no se puede crear)"],
    ["falla-al-sonar", "resume() rechazado y start() que falla"],
  ];
  for (const [modo, caso] of MODOS)
    test(`${caso}: Ajustes y una lección funcionan, sin errores`, async ({ page, baseURL }) => {
      await espiarAudio(page, modo);
      const v = await vigilar(page, () => baseURL ?? "");
      await mateoHoy(page, { sonidos: true });
      await irAAjustesDesdeLaRuta(page);
      await expect(interruptorSonidos(page)).toBeChecked();
      await interruptorSonidos(page).click();
      await expect(interruptorSonidos(page)).not.toBeChecked();
      await interruptorSonidos(page).click(); // la muestra
      await expect(interruptorSonidos(page)).toBeChecked();
      await expect.poll(async () => (await perfilGuardado(page)).sonidos).toBe(true);
      await irARuta(page);
      await hacerLuciernaga(page, 5);
      await verCelebracion(page, "medalla");
      await botonContinuar(page).click();
      await esperarRuta(page);
      expect(v.errores).toEqual([]);
      expect(v.ajenas).toEqual([]);
    });
});
