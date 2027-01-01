// @QA Bolt 024: la meta diaria y los resultados de los juegos en Chromium real, con la versión
// compilada. Escritas antes de implementar (D-31). Nombres de interfaz fijados en e2e/ayudas-meta.ts.
// Plan: docs/bolts/024-meta-diaria-y-juegos.md (D-44: esquema y respaldo pasan a la versión 2).
//
// Interpretaciones fijadas:
// - La zona horaria es la de Bolivia y el reloj se fija con page.clock: «hoy» es el martes 5 de
//   enero de 2027. Los minutos de hoy se siembran como resultados de juego ya guardados (sin XP).
// - Cuentan el tiempo leyendo (tiempo_ms de la sesión, sin pausas) y el de los juegos
//   (duracion_ms); la suma se redondea hacia abajo. Leer Luciérnaga en 60 s suma 1 minuto.
// - El contador no se topa en la meta: con 6 minutos de una meta de 5 dice «6 de 5…».
// - «Dedo y lápiz» guarda puntaje = líneas, total null y duracion_ms = el tiempo activo (120 000 con
//   la cuenta completa). «Encuentra tu renglón» guarda puntaje = aciertos, total = 8 y la duración
//   desde que empieza la primera ronda hasta el resultado (sin pausas en estas pruebas).
// - La franja del premio en los dos juegos es la del Bolt 023 (arreglo del revisor): «+10 XP» la
//   primera vez, la racha si subió; repetidos el mismo día, la franja no aparece.
import { expect, type Page, test } from "@playwright/test";
import {
  abrirImportar,
  armarArchivo,
  botonImportar,
  comoArchivo,
  EXPORTADO,
  elegirYVerResumen,
  listo,
  radio,
} from "./ayudas-importar";
import {
  abrirLuciernaga,
  aciertosDe,
  botonVolverRuta,
  tituloCompletada as completadaLuciernaga,
  botonContinuar as continuarLuciernaga,
  leerEn,
  main,
  responder,
  textoConIntentos,
  tituloNoLlegaste,
} from "./ayudas-luciernaga";
import {
  contadorMeta,
  diaLocalEn,
  lineaMeta,
  nombreMeta,
  resultadosJuego,
  sembrarMinutos,
  verMeta,
} from "./ayudas-meta";
import { accion, esperarBase, medir, sembrarPerfiles } from "./ayudas-perfiles";
import { cuotaLlena, simularCuotaLlena } from "./ayudas-recuperacion";
import {
  alertaAvance,
  anotarLineas,
  avisoPausa as avisoPausaRenglon,
  botonPausa as botonPausaRenglon,
  botonSeguir as botonSeguirRenglon,
  botonTermineAntes,
  botonTrasElegir,
  botonContinuar as continuarJuego,
  cuentaCompleta,
  datosRenglon,
  empezarDedo,
  empezarRenglon,
  esperarExplicacionDedo,
  esperarExplicacionRenglon,
  ID_DEDO,
  ID_RENGLON,
  type Jugada,
  jugarRenglon,
  mateoConLuciernaga,
  recorrerRonda,
  responderRonda,
  TITULO_DEDO,
  TITULO_RENGLON,
  tituloCompletada,
  tituloLineas,
  verResultadoRenglon,
} from "./ayudas-renglon-y-papel";
import {
  guardarYDescargar,
  huellaDe,
  irARespaldo,
  leerDescarga,
  simularCompartir,
} from "./ayudas-respaldo";
import { congelarReloj } from "./ayudas-resultados";
import { esperarRuta, type FilaProgresoSembrada, nodo } from "./ayudas-ruta";
import {
  dentroDelAncho,
  lineaRacha,
  perfilGuardado,
  premio,
  relojEn,
  SIN_XP,
  verContadores,
} from "./ayudas-xp";

test.use({ timezoneId: "America/La_Paz" });

/** Martes 5 de enero de 2027, 10:00 en La Paz. */
const HOY = "2027-01-05T10:00:00-04:00";
const DIA_HOY = "2027-01-05";
/** Más temprano hoy (09:00) y ayer: para sembrar minutos. */
const TEMPRANO = new Date("2027-01-05T09:00:00-04:00").toISOString();
const AYER = new Date("2027-01-04T18:00:00-04:00").toISOString();
const MIN = 60_000;

/** 6 de 8, un segundo por respuesta. */
const JUGADAS: Jugada[] = [true, true, false, true, true, false, true, true].map((acierta) => ({
  acierta,
  ms: 1_000,
}));

/** Con el reloj en HOY: Mateo con la Unidad 0 y Luciérnaga hechas (y `extra`), en la ruta. */
async function mateoHoy(
  page: Page,
  extra: FilaProgresoSembrada[] = [],
  cambios?: Record<string, unknown>,
): Promise<string> {
  await relojEn(page, HOY);
  return mateoConLuciernaga(page, extra, cambios);
}

/** Vuelve a cargar la ruta (el contador se lee fresco al entrar). */
async function recargarRuta(page: Page) {
  await page.goto("/");
  await esperarRuta(page);
}

/** Desde la ruta: Luciérnaga con `aciertos` de 5 leída en 60 s; queda en el resultado. */
async function hacerLuciernaga(
  page: Page,
  aciertos: number,
  estado: "actual" | "hecha" = "hecha",
  textoId = textoConIntentos(1).id,
) {
  await abrirLuciernaga(page, estado, textoId);
  await congelarReloj(page);
  await leerEn(page, 60_000);
  await responder(page, textoId, aciertosDe(aciertos));
}

/** Desde la ruta abre «Dedo y lápiz» y detiene el reloj. */
async function abrirDedo(page: Page, estado: "actual" | "hecha" = "actual") {
  await nodo(page, TITULO_DEDO, estado).click();
  await esperarExplicacionDedo(page);
  await congelarReloj(page);
}
/** Desde la ruta abre «Encuentra tu renglón» y detiene el reloj. */
async function abrirRenglon(page: Page, estado: "actual" | "hecha" = "actual") {
  await nodo(page, TITULO_RENGLON, estado).click();
  await esperarExplicacionRenglon(page);
  await congelarReloj(page);
}
/** «Dedo y lápiz» con la cuenta completa y `lineas` líneas; queda en el resultado. */
async function hacerDedo(page: Page, lineas = "34", estado: "actual" | "hecha" = "actual") {
  await abrirDedo(page, estado);
  await empezarDedo(page);
  await cuentaCompleta(page);
  await anotarLineas(page, lineas);
  await expect(tituloCompletada(page)).toBeVisible();
}
/** «Encuentra tu renglón» con JUGADAS; devuelve la duración (ms) según el reloj de la página. */
async function hacerRenglon(page: Page, intentos = 0, estado: "actual" | "hecha" = "actual") {
  await abrirRenglon(page, estado);
  const inicio = await page.evaluate(() => Date.now());
  await empezarRenglon(page);
  await jugarRenglon(page, datosRenglon(intentos), JUGADAS);
  const fin = await page.evaluate(() => Date.now());
  await verResultadoRenglon(page, JUGADAS);
  return fin - inicio;
}

const RENGLON_HECHA: FilaProgresoSembrada = { leccion_id: ID_RENGLON, mejor_comprension: null };
const DEDO_HECHA: FilaProgresoSembrada = { leccion_id: ID_DEDO, mejor_comprension: null };

// ====================================================================================

test.describe("Historia 1: la ruta muestra 🎯 los minutos de hoy", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("sin actividad: «0/5 min de hoy», con su nombre para lectores de pantalla", async ({
    page,
  }) => {
    await mateoHoy(page);
    await verMeta(page, 0, 5);
    await expect(contadorMeta(page)).toHaveAccessibleName("0 de 5 minutos de tu meta de hoy");
  });

  test("cuenta solo lo de hoy (no lo de ayer), y al día siguiente vuelve a 0", async ({ page }) => {
    const id = await mateoHoy(page);
    await sembrarMinutos(page, id, 3 * MIN, TEMPRANO);
    await sembrarMinutos(page, id, 7 * MIN, AYER);
    await recargarRuta(page);
    await verMeta(page, 3, 5);
    await expect(contadorMeta(page)).toHaveAccessibleName(nombreMeta(3, 5));
    // Al día siguiente (miércoles 6, 10:00).
    await page.clock.setSystemTime(new Date("2027-01-06T10:00:00-04:00"));
    await recargarRuta(page);
    await verMeta(page, 0, 5);
  });

  test("redondea hacia abajo: 4 min 59 s son «4/5»", async ({ page }) => {
    const id = await mateoHoy(page);
    await sembrarMinutos(page, id, 4 * MIN + 59_000, TEMPRANO);
    await recargarRuta(page);
    await verMeta(page, 4, 5);
  });

  test("la meta es la elegida en «Mi meta»: con 15, «0/15 min de hoy»", async ({ page }) => {
    await mateoHoy(page, [], { meta_diaria_min: 15 });
    await verMeta(page, 0, 15);
  });

  test("una lectura suma sus minutos: Luciérnaga en 60 s deja «1/5»", async ({ page }) => {
    await mateoHoy(page);
    await hacerLuciernaga(page, 4);
    await expect(completadaLuciernaga(page)).toBeVisible();
    await continuarLuciernaga(page).click();
    await esperarRuta(page);
    await verMeta(page, 1, 5);
  });

  test("mirar la ruta no escribe nada", async ({ page }) => {
    const id = await mateoHoy(page);
    await sembrarMinutos(page, id, 2 * MIN, TEMPRANO);
    const antes = { perfil: await perfilGuardado(page), juegos: await resultadosJuego(page) };
    await recargarRuta(page);
    await verMeta(page, 2, 5);
    expect({ perfil: await perfilGuardado(page), juegos: await resultadosJuego(page) }).toEqual(
      antes,
    );
  });
});

test.describe("Historia 1: la ruta en escritorio", () => {
  test("a 1280 px el contador de la meta también se ve, con el mismo nombre accesible", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const id = await mateoHoy(page);
    await sembrarMinutos(page, id, 3 * MIN, TEMPRANO);
    await recargarRuta(page);
    await verMeta(page, 3, 5);
  });
});

test.describe("Historia 1: cumplir la meta", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("la lectura que llega a 5 minutos: «🎯 ¡Cumpliste tu meta de hoy! +10 XP» en el premio, una sola vez por día", async ({
    page,
  }) => {
    const id = await mateoHoy(page);
    await sembrarMinutos(page, id, 4 * MIN, TEMPRANO);
    await recargarRuta(page);
    await verContadores(page, 0, 0);
    await verMeta(page, 4, 5);

    await hacerLuciernaga(page, 4);
    await expect(completadaLuciernaga(page)).toBeVisible();
    await expect(premio(page)).toBeVisible();
    await expect(premio(page)).toContainText("+15 XP");
    await expect(premio(page)).toContainText(lineaMeta);
    await expect(premio(page).getByText(lineaMeta)).toHaveCount(1);
    await expect.poll(async () => (await perfilGuardado(page)).xp_total).toBe(25);
    expect(await perfilGuardado(page)).toMatchObject({
      xp_total: 25,
      meta_cumplida_dia: DIA_HOY,
    });
    await continuarLuciernaga(page).click();
    await esperarRuta(page);
    await verContadores(page, 1, 25);
    await verMeta(page, 5, 5);

    // Otra lectura el mismo día: suma su XP, pero la meta ya no se anuncia ni suma.
    await hacerLuciernaga(page, 4, "hecha", textoConIntentos(2).id);
    await expect(premio(page)).toContainText("+15 XP");
    await expect(main(page)).not.toContainText(/Cumpliste tu meta/);
    await expect.poll(async () => (await perfilGuardado(page)).xp_total).toBe(40);
    await continuarLuciernaga(page).click();
    await esperarRuta(page);
    await verMeta(page, 6, 5);
    await verContadores(page, 1, 40);
  });

  test("una lectura no aprobada cuenta sus minutos y cumple la meta: la XP de la meta se gana igual", async ({
    page,
  }) => {
    const id = await mateoHoy(page);
    await sembrarMinutos(page, id, 4 * MIN, TEMPRANO);
    await recargarRuta(page);
    await hacerLuciernaga(page, 2);
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(premio(page)).toContainText(lineaMeta);
    // Arreglo del revisor del Bolt 024: si la actividad cumple la meta, no se dice «No sumaste XP».
    await expect(main(page)).not.toContainText(SIN_XP);
    await expect.poll(async () => (await perfilGuardado(page)).xp_total).toBe(10);
    expect((await perfilGuardado(page)).meta_cumplida_dia).toBe(DIA_HOY);
    await botonVolverRuta(page).click();
    await esperarRuta(page);
    await verMeta(page, 5, 5);
  });

  test("si ya la cumpliste hoy (y después cambiaste la meta a 10), al llegar a 10 no se repite", async ({
    page,
  }) => {
    const id = await mateoHoy(page, [], { meta_diaria_min: 10, meta_cumplida_dia: DIA_HOY });
    await sembrarMinutos(page, id, 9 * MIN, TEMPRANO);
    await recargarRuta(page);
    await verMeta(page, 9, 10);
    await hacerLuciernaga(page, 4);
    await expect(premio(page)).toContainText("+15 XP");
    await expect(main(page)).not.toContainText(/Cumpliste tu meta/);
    await expect.poll(async () => (await perfilGuardado(page)).xp_total).toBe(15);
  });

  test("la cumpliste ayer: hoy se puede volver a cumplir", async ({ page }) => {
    const id = await mateoHoy(page, [], { meta_cumplida_dia: "2027-01-04" });
    await sembrarMinutos(page, id, 4 * MIN, TEMPRANO);
    await recargarRuta(page);
    await hacerLuciernaga(page, 4);
    await expect(premio(page)).toContainText(lineaMeta);
    await expect.poll(async () => (await perfilGuardado(page)).meta_cumplida_dia).toBe(DIA_HOY);
  });

  test("si guardar falla: ni meta, ni XP, ni minutos nuevos", async ({ page }) => {
    await simularCuotaLlena(page);
    const id = await mateoHoy(page, [RENGLON_HECHA]);
    await sembrarMinutos(page, id, 4 * MIN, TEMPRANO);
    await recargarRuta(page);
    await abrirDedo(page);
    await empezarDedo(page);
    await cuentaCompleta(page);
    await cuotaLlena(page, true);
    await anotarLineas(page, "20");
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(alertaAvance(page)).toBeVisible();
    await expect(premio(page)).toHaveCount(0);
    const t = (await main(page).innerText()).replace(/\s+/g, " ");
    expect(t).not.toMatch(/\bXP\b|Racha|Cumpliste tu meta/);
    await cuotaLlena(page, false);
    expect(await perfilGuardado(page)).toMatchObject({ xp_total: 0 });
    expect((await perfilGuardado(page)).meta_cumplida_dia ?? null).toBeNull();
    expect(await resultadosJuego(page)).toHaveLength(1); // solo el sembrado
    await continuarJuego(page).click();
    await esperarRuta(page);
    await verMeta(page, 4, 5);
  });
});

// ====================================================================================

test.describe("Historia 2: «Dedo y lápiz» guarda su resultado", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("cuenta completa con 34 líneas: se guarda el resultado, la franja dice «+10 XP» y la racha, y suma 2 minutos", async ({
    page,
  }) => {
    const id = await mateoHoy(page, [RENGLON_HECHA]);
    await hacerDedo(page, "34");
    await expect(premio(page)).toBeVisible();
    await expect(premio(page)).toContainText("+10 XP");
    await expect(premio(page)).toContainText(lineaRacha(1));
    await expect(premio(page)).not.toContainText(/Cumpliste tu meta/);
    await expect(alertaAvance(page)).toHaveCount(0);

    await expect.poll(async () => (await resultadosJuego(page)).length).toBe(1);
    const [fila] = await resultadosJuego(page);
    expect(fila).toMatchObject({
      perfil_id: id,
      leccion_id: ID_DEDO,
      juego: "dedo_y_lapiz",
      puntaje: 34,
      total: null,
      duracion_ms: 120_000,
    });
    expect(Object.keys(fila ?? {}).sort()).toEqual(
      [
        "creado_en",
        "duracion_ms",
        "id",
        "juego",
        "leccion_id",
        "perfil_id",
        "puntaje",
        "total",
      ].sort(),
    );
    expect(typeof fila?.id).toBe("string");
    expect(await diaLocalEn(page, String(fila?.creado_en))).toBe(DIA_HOY);
    expect(await perfilGuardado(page)).toMatchObject({ xp_total: 10, racha_actual: 1 });

    await continuarJuego(page).click();
    await esperarRuta(page);
    await verContadores(page, 1, 10);
    await verMeta(page, 2, 5);
  });

  test("con «Terminé antes» a los 30 s se guarda el tiempo activo (30 s) y las líneas", async ({
    page,
  }) => {
    await mateoHoy(page, [RENGLON_HECHA]);
    await abrirDedo(page);
    await empezarDedo(page);
    await page.clock.runFor(30_000);
    await botonTermineAntes(page).click();
    await expect(tituloLineas(page)).toBeVisible();
    await anotarLineas(page, "12");
    await expect(tituloCompletada(page)).toBeVisible();
    await expect.poll(async () => (await resultadosJuego(page)).length).toBe(1);
    const [fila] = await resultadosJuego(page);
    expect(fila?.puntaje).toBe(12);
    expect(Math.abs(Number(fila?.duracion_ms) - 30_000)).toBeLessThanOrEqual(1_000);
  });

  test("el que completa la meta (con 3 minutos ya hechos): «🎯 ¡Cumpliste tu meta de hoy! +10 XP»", async ({
    page,
  }) => {
    const id = await mateoHoy(page, [RENGLON_HECHA]);
    await sembrarMinutos(page, id, 3 * MIN, TEMPRANO);
    await recargarRuta(page);
    await hacerDedo(page, "20");
    await expect(premio(page)).toContainText("+10 XP");
    await expect(premio(page)).toContainText(lineaMeta);
    await expect.poll(async () => (await perfilGuardado(page)).xp_total).toBe(20);
    expect((await perfilGuardado(page)).meta_cumplida_dia).toBe(DIA_HOY);
    await continuarJuego(page).click();
    await esperarRuta(page);
    await verContadores(page, 1, 20);
    await verMeta(page, 5, 5);
  });

  test("repetido ya hecho, el mismo día y con la racha ya contada: sin XP ni racha, la franja no aparece, pero el resultado se guarda", async ({
    page,
  }) => {
    await mateoHoy(page, [RENGLON_HECHA, { ...DEDO_HECHA, intentos: 1 }], {
      xp_total: 30,
      racha_actual: 1,
      racha_maxima: 1,
      ultima_actividad: DIA_HOY,
    });
    await hacerDedo(page, "40", "hecha");
    await expect(alertaAvance(page)).toHaveCount(0);
    await expect(premio(page)).toHaveCount(0);
    await expect(main(page)).not.toContainText(/\+\s*\d+\s*XP/);
    await expect.poll(async () => (await resultadosJuego(page)).length).toBe(1);
    expect(await perfilGuardado(page)).toMatchObject({ xp_total: 30, racha_actual: 1 });
  });

  test("repetido ya hecho otro día: la franja solo trae la racha", async ({ page }) => {
    await mateoHoy(page, [RENGLON_HECHA, { ...DEDO_HECHA, intentos: 1 }], {
      xp_total: 30,
      racha_actual: 2,
      racha_maxima: 2,
      ultima_actividad: "2027-01-04",
    });
    await hacerDedo(page, "40", "hecha");
    await expect(premio(page)).toBeVisible();
    await expect(premio(page)).toContainText(lineaRacha(3));
    await expect(premio(page)).not.toContainText(/\+\s*\d+\s*XP/);
  });
});

test.describe("Historia 2: «Encuentra tu renglón» guarda su resultado", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("8 rondas con 6 aciertos: se guarda puntaje 6 de 8 con su duración; la franja dice «+10 XP» y la racha", async ({
    page,
  }) => {
    const id = await mateoHoy(page);
    const duracion = await hacerRenglon(page);
    await expect(premio(page)).toBeVisible();
    await expect(premio(page)).toContainText("+10 XP");
    await expect(premio(page)).toContainText(lineaRacha(1));
    await expect(alertaAvance(page)).toHaveCount(0);

    await expect.poll(async () => (await resultadosJuego(page)).length).toBe(1);
    const [fila] = await resultadosJuego(page);
    expect(fila).toMatchObject({
      perfil_id: id,
      leccion_id: ID_RENGLON,
      juego: "encuentra_renglon",
      puntaje: 6,
      total: 8,
    });
    // Desde la primera ronda hasta el final (sin pausas aquí), con margen por los pasos del reloj.
    expect(Math.abs(Number(fila?.duracion_ms) - duracion)).toBeLessThanOrEqual(1_500);
    expect(await diaLocalEn(page, String(fila?.creado_en))).toBe(DIA_HOY);

    await continuarJuego(page).click();
    await esperarRuta(page);
    await verContadores(page, 1, 10);
    await verMeta(page, Math.floor(Number(fila?.duracion_ms) / MIN), 5);
  });

  test("repetido ya hecho el mismo día (racha ya contada): la franja no aparece y se guarda otro resultado", async ({
    page,
  }) => {
    await mateoHoy(page, [{ ...RENGLON_HECHA, intentos: 1 }], {
      xp_total: 30,
      racha_actual: 1,
      racha_maxima: 1,
      ultima_actividad: DIA_HOY,
    });
    await hacerRenglon(page, 1, "hecha");
    await expect(alertaAvance(page)).toHaveCount(0);
    await expect(premio(page)).toHaveCount(0);
    await expect.poll(async () => (await resultadosJuego(page)).length).toBe(1);
    expect(await perfilGuardado(page)).toMatchObject({ xp_total: 30 });
  });

  test("si guardar falla: el aviso de siempre, sin franja y sin resultado guardado", async ({
    page,
  }) => {
    await simularCuotaLlena(page);
    await mateoHoy(page);
    await abrirRenglon(page);
    await empezarRenglon(page);
    const d = datosRenglon(0);
    for (let n = 0; n < 8; n++) {
      await recorrerRonda(page, d, n);
      await responderRonda(page, d, n, (JUGADAS[n] as Jugada).acierta, 1_000);
      if (n === 7) await cuotaLlena(page, true);
      await botonTrasElegir(page, n).click();
    }
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(alertaAvance(page)).toBeVisible();
    await expect(premio(page)).toHaveCount(0);
    const t = (await main(page).innerText()).replace(/\s+/g, " ");
    expect(t).not.toMatch(/\bXP\b|Racha|Cumpliste tu meta/);
    await cuotaLlena(page, false);
    expect(await resultadosJuego(page)).toEqual([]);
    expect(await perfilGuardado(page)).toMatchObject({ xp_total: 0, racha_actual: 0 });
  });
});

// ====================================================================================

test.describe("Arreglo del revisor del Bolt 024: «Encuentra tu renglón» guarda solo el tiempo activo", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("una pausa de 10 minutos no cuenta: la duración es la del juego activo y no cumple la meta de 5", async ({
    page,
  }) => {
    const id = await mateoHoy(page);
    // Con 4 minutos ya hechos hoy, 10 minutos de pausa contados de más cumplirían la meta.
    await sembrarMinutos(page, id, 4 * MIN, TEMPRANO);
    await recargarRuta(page);
    await verMeta(page, 4, 5);
    await abrirRenglon(page);
    const inicio = await page.evaluate(() => Date.now());
    await empezarRenglon(page);
    // Pausa justo al empezar (el punto no avanzó) y 10 minutos quieto.
    await botonPausaRenglon(page).click();
    await expect(avisoPausaRenglon(page)).toBeVisible();
    const PAUSA = 10 * MIN;
    await page.clock.runFor(PAUSA);
    await botonSeguirRenglon(page).click();
    await expect(avisoPausaRenglon(page)).toHaveCount(0);
    await jugarRenglon(page, datosRenglon(0), JUGADAS);
    const fin = await page.evaluate(() => Date.now());
    await verResultadoRenglon(page, JUGADAS);

    // sembrarMinutos ya dejó su propia fila («sembrado-…»): aquí solo cuenta la del juego nuevo.
    const nuevas = async () =>
      (await resultadosJuego(page)).filter((f) => !String(f.id).startsWith("sembrado-"));
    await expect.poll(async () => (await resultadosJuego(page)).length).toBe(2);
    const [nueva, ...demas] = await nuevas();
    expect(demas, "una sola fila nueva").toEqual([]);
    expect(nueva?.juego).toBe("encuentra_renglon");
    const duracion = Number(nueva?.duracion_ms);
    const activo = fin - inicio - PAUSA;
    expect(duracion, "no incluye la pausa").toBeLessThan(PAUSA);
    expect(Math.abs(duracion - activo), "es el tiempo del juego activo").toBeLessThanOrEqual(1_500);
    expect(4 * MIN + duracion, "con el tiempo activo no llega a 5 minutos").toBeLessThan(5 * MIN);
    await expect(premio(page)).not.toContainText(lineaMeta);
    expect((await perfilGuardado(page)).meta_cumplida_dia ?? null).toBeNull();
    await continuarJuego(page).click();
    await esperarRuta(page);
    await verMeta(page, 4, 5);
  });
});

test.describe("Historia 3: respaldo v2 y respaldos v1", () => {
  test("exportar después de jugar: el archivo es formato 2 y trae el resultado del juego", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await mateoHoy(page, [RENGLON_HECHA]);
    await hacerDedo(page, "34");
    await expect.poll(async () => (await resultadosJuego(page)).length).toBe(1);
    const enLaBase = await resultadosJuego(page);
    await irARespaldo(page, "Mateo");
    const { archivo } = await leerDescarga(await guardarYDescargar(page));
    expect(archivo.version_formato).toBe(2);
    expect(archivo.version_esquema).toBe(2);
    expect(archivo.perfiles[0]?.resultados_juego).toEqual(enLaBase);
    expect(archivo.integridad.huella).toBe(huellaDe(archivo));
  });

  test("importar un respaldo v1 (de la versión publicada) en un equipo vacío: entra y la ruta muestra su XP y su meta", async ({
    page,
  }) => {
    await relojEn(page, HOY);
    await page.goto("/");
    await esperarBase(page);
    await abrirImportar(page);
    const archivo = armarArchivo([{ id: "f-mateo", apodo: "Mateo", xp: 240 }]);
    expect(archivo.version_formato).toBe(1);
    await elegirYVerResumen(page, comoArchivo(archivo), "Mateo");
    await botonImportar(page).click();
    await expect(listo(page)).toBeVisible();
    expect(await resultadosJuego(page)).toEqual([]);
    const p = await perfilGuardado(page);
    expect(p).toMatchObject({ id: "f-mateo", xp_total: 240, ultimo_respaldo: EXPORTADO });
    expect(p.meta_cumplida_dia ?? null).toBeNull();
    await accion(page, /^Continuar$/).click();
    await esperarRuta(page);
    await verMeta(page, 0, 10);
  });

  test("importar un respaldo v1 como copia junto a un perfil con el mismo apodo", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await abrirImportar(page);
    const t = await elegirYVerResumen(
      page,
      comoArchivo(armarArchivo([{ id: "f-otro", apodo: "Mateo" }])),
      "Mateo",
    );
    await expect(radio(t, "Guardar como copia")).toBeChecked();
    await botonImportar(page).click();
    await expect(listo(page)).toBeVisible();
    await expect(
      page
        .getByRole("main")
        .getByText(/Mateo \(copia\)/)
        .first(),
    ).toBeVisible();
  });
});

// ====================================================================================

test.describe("diseño a 320 px", () => {
  test("la ruta con 🔥, ⭐ y 🎯, y el resultado de un juego con la franja completa, sin desbordes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    const id = await mateoHoy(page, [RENGLON_HECHA], {
      xp_total: 12_340,
      racha_actual: 128,
      racha_maxima: 128,
      ultima_actividad: "2027-01-03",
      meta_diaria_min: 20,
    });
    await sembrarMinutos(page, id, 18 * MIN, TEMPRANO);
    await recargarRuta(page);
    await verMeta(page, 18, 20);
    expect(await medir(page), "ruta").toMatchObject({ sx: false, fuera: [] });
    expect(await dentroDelAncho(contadorMeta(page)), "meta").toBe(true);

    // «Dedo y lápiz» cumple la meta de 20 y usa la gracia: la franja con sus cuatro líneas.
    await hacerDedo(page, "300");
    await expect(premio(page)).toContainText("+10 XP");
    await expect(premio(page)).toContainText(lineaMeta);
    expect(await medir(page), "resultado").toMatchObject({ sx: false, chicos: [], fuera: [] });
    expect(await dentroDelAncho(premio(page)), "franja del premio").toBe(true);
    await continuarJuego(page).click();
    await esperarRuta(page);
    await verMeta(page, 20, 20);
    expect(await medir(page), "ruta después").toMatchObject({ sx: false, fuera: [] });
  });
});
