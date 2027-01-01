// @QA Bolt 021: «Encuentra tu renglón» (J-1.2) y «Dedo y lápiz» (J-1.3), en Chromium real con la
// versión compilada. Escritas antes de implementar (D-31). Nombres de interfaz fijados en
// e2e/ayudas-renglon-y-papel.ts. Los tiempos se controlan con el reloj simulado (page.clock): con el
// reloj detenido, los toques no gastan tiempo y solo cuenta lo que se deja correr con runFor.
//
// Interpretaciones fijadas:
// - El texto de «Encuentra tu renglón» se compone con salto 2 (como Luciérnaga) y la letra del
//   perfil; es textos[intentos mod 3] y las rondas usan la semilla intentos + 1.
// - En cada ronda el punto empieza en el primer grupo del renglón en cuanto aparece la ronda (al tocar
//   «Empezar» o «Siguiente ronda»), y la pregunta aparece justo al cumplirse el tiempo del último
//   grupo (± 3 ms).
// - Las 3 palabras salen en el orden de `opciones` y su nombre accesible es la palabra.
// - Después de una pausa, el punto sigue donde estaba o rehace el grupo (no se fija cuál); nunca
//   tarda más que el renglón entero. Al cancelar «Salir» («Seguir jugando» o «Seguir practicando»)
//   puede quedar en pausa: la prueba toca «Seguir» si está a la vista.
// - Con la pestaña oculta y vuelta a la vista, sigue en pausa hasta «Seguir».
// - La cuenta de «Dedo y lápiz» se refresca al menos una vez por segundo; el tiempo del resultado
//   con «Terminé antes» es el tiempo activo (sin pausas) en m:ss.
// - Completar estas lecciones no cambia el perfil (salvo, como mucho, la actividad del día).
import { expect, type Page, test } from "@playwright/test";
import type { Renglon } from "../src/motor/tipos";
import { leer, vigilar } from "./ayudas-lector";
import {
  esperarPuntoBajoElGrupo,
  esperarQuieto,
  movimientoDelPunto,
  otrosConColor,
  punto,
  ROJO_CLARO,
  ROJO_OSCURO,
  renglonesLegibles,
  segundoPlano,
  textoLector,
  tocarSiSeVe,
  volcarDatos,
} from "./ayudas-lectura";
import { main, mateoConUnidad0, tablas } from "./ayudas-luciernaga";
import { focoEnTitulo, medir } from "./ayudas-perfiles";
import { cuotaLlena, simularCuotaLlena } from "./ayudas-recuperacion";
import {
  alertaAvance,
  alertaLineas,
  anotarLineas,
  anotarVibraciones,
  avisoPausa,
  barraTiempo,
  botonContinuar,
  botonContinuarLineas,
  botonEmpezar,
  botonMas,
  botonMenos,
  botonPausa,
  botonSalir,
  botonSeguir,
  botonSiguienteRonda,
  botonSinCuenta,
  botonTermineAntes,
  botonTrasElegir,
  botonVerResultado,
  CLAVES_PROGRESO,
  campoLineas,
  confirmarSalir,
  contraste,
  correctaDe,
  cuadroSalir,
  cuentaCompleta,
  datosRenglon,
  duracionRonda,
  ERROR_LINEAS,
  empezarDedo,
  empezarRenglon,
  esperarExplicacionDedo,
  esperarExplicacionRenglon,
  etiquetaLineas,
  filaDe,
  ID_DEDO,
  ID_RENGLON,
  indiceActual,
  type Jugada,
  jugarRenglon,
  MISMA_IDEA,
  mateoConLuciernaga,
  mensajeEsperado,
  mensajeRonda,
  opcion,
  opcionesEnPantalla,
  prepararDedo,
  prepararRenglon,
  primeraOpcion,
  recorrerRonda,
  responderRonda,
  ronda,
  rotuloRonda,
  seguirJugando,
  seguirPracticando,
  sinNadaMas,
  sinVibracion,
  TECNICO,
  TEXTO_EXPLICACION_DEDO,
  TEXTO_EXPLICACION_RENGLON,
  TITULO_DEDO,
  TITULO_RENGLON,
  textoDe,
  tituloCompletada,
  tituloDedo,
  tituloLineas,
  tituloPregunta,
  tituloRenglon,
  verQuedan,
  verRespuesta,
  verResultadoRenglon,
  vibraciones,
  visibilidadDelTexto,
} from "./ayudas-renglon-y-papel";
import { conColorEnPantalla, congelarReloj, MARGEN } from "./ayudas-resultados";
import {
  AVISO_BLOQUEADA,
  avisoBloqueada,
  esperarRuta,
  nodo,
  nodosEnOrden,
  sembrarProgreso,
} from "./ayudas-ruta";
import { esperarTestListo, navegarDentro } from "./ayudas-test-lectura";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

const U0_HECHA = ["Test de lectura, hecha", "Detective de hábitos, hecha", "Mi meta, hecha"];
/** Luciérnaga hecha: «Encuentra tu renglón» es la actual. */
const LUCIERNAGA_HECHA = [
  ...U0_HECHA,
  "Luciérnaga, hecha",
  "Encuentra tu renglón, actual",
  "Dedo y lápiz, bloqueada",
  "Capítulo guiado, bloqueada",
];
/** «Encuentra tu renglón» hecha: «Dedo y lápiz» es la actual. */
const RENGLON_HECHA = [
  ...U0_HECHA,
  "Luciérnaga, hecha",
  "Encuentra tu renglón, hecha",
  "Dedo y lápiz, actual",
  "Capítulo guiado, bloqueada",
];
/** «Dedo y lápiz» hecha: «Capítulo guiado» es la actual. */
const DEDO_HECHA = [
  ...U0_HECHA,
  "Luciérnaga, hecha",
  "Encuentra tu renglón, hecha",
  "Dedo y lápiz, hecha",
  "Capítulo guiado, actual",
];

/** Jugadas del flujo completo: 6 de 8 y un promedio de 1812,5 ms («1,8 s»). */
const JUGADAS: Jugada[] = [
  { acierta: true, ms: 1_000 },
  { acierta: true, ms: 1_500 },
  { acierta: false, ms: 2_000 },
  { acierta: true, ms: 2_500 },
  { acierta: true, ms: 1_000 },
  { acierta: true, ms: 1_500 },
  { acierta: false, ms: 2_000 },
  { acierta: true, ms: 3_000 },
];
/** Jugadas rápidas (todas correctas, 0,5 s). */
const RAPIDAS: Jugada[] = Array.from({ length: 8 }, () => ({ acierta: true, ms: 500 }));

async function esperarNodos(page: Page, esperado: string[]) {
  await expect.poll(() => nodosEnOrden(page)).toEqual(esperado);
}

/** No aparece ninguna velocidad en la pantalla (estas lecciones no miden PPM). */
async function sinVelocidad(page: Page, etiqueta: string) {
  expect(await textoDe(page), etiqueta).not.toMatch(/PPM|palabras por minuto/i);
}

/** Los grupos del renglón de la ronda n. */
const gruposDe = (d: ReturnType<typeof datosRenglon>, n: number) =>
  (d.renglones[ronda(d, n).renglon] as Renglon).grupos;

/**
 * Tras una pausa (o el cuadro de «Salir») en la ronda n, con `corrido` ms ya corridos del renglón:
 * la pregunta no aparece antes de lo que faltaba y aparece, a más tardar, con el renglón entero.
 */
async function terminaElRenglon(
  page: Page,
  d: ReturnType<typeof datosRenglon>,
  n: number,
  corrido: number,
) {
  const total = duracionRonda(d, n);
  const margen = MARGEN * (gruposDe(d, n).length + 1);
  const minimo = Math.max(0, Math.floor(total - corrido - margen));
  if (minimo > 0) await page.clock.runFor(minimo);
  expect(await tituloPregunta(page).isVisible(), "preguntó antes de terminar el renglón").toBe(
    false,
  );
  let extra = minimo;
  while (extra < total + margen && !(await tituloPregunta(page).isVisible())) {
    await page.clock.runFor(5);
    extra += 5;
  }
  await expect(tituloPregunta(page)).toBeVisible();
}

/** Lleva el foco con Tab hasta una de las palabras de la ronda y devuelve cuál. */
async function tabularHastaUnaPalabra(page: Page, opciones: string[]): Promise<string> {
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    const enFoco = await page.evaluate(() => {
      const a = document.activeElement;
      if (!(a instanceof HTMLButtonElement)) return "";
      return (a.getAttribute("aria-label") ?? a.textContent ?? "").replace(/\s+/g, " ").trim();
    });
    if (opciones.includes(enFoco)) return enFoco;
  }
  throw new Error("Con Tab no se llega a ninguna palabra");
}

// ====================================================================================
// La ruta
// ====================================================================================

test.describe("la ruta: las lecciones se abren en orden", () => {
  test("con Luciérnaga hecha, «Encuentra tu renglón» es la actual y «Dedo y lápiz» sigue bloqueada (también por su dirección)", async ({
    page,
  }) => {
    await mateoConLuciernaga(page);
    await esperarNodos(page, LUCIERNAGA_HECHA);
    await nodo(page, TITULO_DEDO, "bloqueada").click();
    await expect(avisoBloqueada(page)).toContainText(AVISO_BLOQUEADA);
    await expect(page).toHaveURL(/\/inicio$/);
    await navegarDentro(page, "/leccion/u1-l3");
    await esperarRuta(page);
    await expect(tituloDedo(page)).toHaveCount(0);
    await page.goto("/leccion/u1-l3");
    await esperarRuta(page);
    expect(await filaDe(page, ID_DEDO)).toBeUndefined();
  });

  test("sin Luciérnaga, «Encuentra tu renglón» está bloqueada y su dirección vuelve a la ruta, sin guardar nada", async ({
    page,
  }) => {
    await mateoConUnidad0(page);
    await nodo(page, TITULO_RENGLON, "bloqueada").click();
    await expect(avisoBloqueada(page)).toBeVisible();
    await navegarDentro(page, "/leccion/u1-l2");
    await esperarRuta(page);
    await expect(tituloRenglon(page)).toHaveCount(0);
    await page.goto("/leccion/u1-l2");
    await esperarRuta(page);
    const t = await tablas(page);
    expect(t.sesiones).toEqual([]);
    expect(t.progreso.find((p) => p.leccion_id === ID_RENGLON)).toBeUndefined();
  });

  // Bolt 022: «Capítulo guiado» ya no está «En preparación»: abre su explicación.
  test("con la interfaz: «Encuentra tu renglón» abre «Dedo y lápiz», que abre «Capítulo guiado»", async ({
    page,
  }) => {
    await prepararRenglon(page);
    const d = datosRenglon(0);
    await empezarRenglon(page);
    await jugarRenglon(page, d, RAPIDAS);
    await botonContinuar(page).click();
    await esperarRuta(page);
    await esperarNodos(page, RENGLON_HECHA);
    await nodo(page, TITULO_DEDO, "actual").click();
    await esperarExplicacionDedo(page);
    await empezarDedo(page);
    await page.clock.runFor(30_000);
    await botonTermineAntes(page).click();
    await expect(tituloLineas(page)).toBeVisible();
    await botonSinCuenta(page).click();
    await expect(tituloCompletada(page)).toBeVisible();
    await botonContinuar(page).click();
    await esperarRuta(page);
    await esperarNodos(page, DEDO_HECHA);
    await nodo(page, "Capítulo guiado", "actual").click();
    await expect(page).toHaveURL(/\/leccion\/u1-l4$/);
    await expect(
      page.getByRole("heading", { level: 2, name: "Capítulo guiado", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("En preparación")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Empezar a leer", exact: true })).toBeVisible();
    await botonSalir(page).click();
    await confirmarSalir(page).click();
    await esperarRuta(page);
  });
});

// ====================================================================================
// Encuentra tu renglón
// ====================================================================================

test.describe("Encuentra tu renglón: la explicación", () => {
  test("título con el foco, «Sigue el punto hasta el final del renglón», «Empezar» y «Salir»; sin velocidades", async ({
    page,
  }) => {
    await prepararRenglon(page);
    await focoEnTitulo(page);
    await expect(tituloRenglon(page)).toBeFocused();
    await expect(main(page)).toContainText(TEXTO_EXPLICACION_RENGLON);
    await expect(botonEmpezar(page)).toBeVisible();
    await expect(botonSalir(page)).toBeVisible();
    await sinVelocidad(page, "explicación");
    // Todavía no hay rondas ni texto.
    await expect(rotuloRonda(page, 1)).toHaveCount(0);
    await expect(textoLector(page)).toHaveCount(0);
  });

  test("«Salir» pide confirmación: «Seguir jugando» se queda; «Salir» vuelve a la ruta sin guardar nada", async ({
    page,
  }) => {
    await prepararRenglon(page);
    await botonSalir(page).click();
    await expect(cuadroSalir(page)).toBeVisible();
    await expect(cuadroSalir(page)).toContainText("¿Salir?");
    await seguirJugando(page).click();
    await expect(cuadroSalir(page)).toHaveCount(0);
    await expect(tituloRenglon(page)).toBeVisible();
    await botonSalir(page).click();
    await confirmarSalir(page).click();
    await esperarRuta(page);
    await esperarNodos(page, LUCIERNAGA_HECHA);
    expect(await filaDe(page, ID_RENGLON)).toBeUndefined();
  });
});

test.describe("Encuentra tu renglón: las rondas", () => {
  test("ronda 1: el texto completo en renglones, el punto recorre solo su renglón a 200 PPM y al final se tapa el texto y aparecen las 3 palabras", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await prepararRenglon(page);
    const d = datosRenglon(0);
    await empezarRenglon(page);
    await esperarTestListo(page);
    // El texto completo, en los renglones del motor (salto 2, letra normal).
    const l = await leer(page);
    expect(l.renglones).toEqual(d.renglones.map((r) => r.texto));
    expect(l.desbordados).toEqual([]);
    expect(l.partidos).toEqual([]);
    // El punto, bajo el primer grupo del renglón de la ronda, y oculto al lector de pantalla.
    const gs = gruposDe(d, 0);
    expect(await indiceActual(page)).toBe(gs[0]);
    await expect(punto(page)).toHaveAttribute("aria-hidden", "true");
    await esperarQuieto(page);
    await esperarPuntoBajoElGrupo(page, "primer grupo de la ronda 1");
    // «Pausa» y «Salir»; todavía no hay pregunta ni palabras.
    await expect(botonPausa(page)).toBeVisible();
    await expect(botonSalir(page)).toBeVisible();
    await expect(tituloPregunta(page)).toHaveCount(0);
    for (const o of ronda(d, 0).opciones) await expect(opcion(page, o)).toHaveCount(0);
    await sinVelocidad(page, "ronda");
    // El recorrido, grupo por grupo, con el tiempo de cada uno.
    await recorrerRonda(page, d, 0);
    // El texto, tapado.
    expect(await visibilidadDelTexto(page)).toBe("hidden");
    expect(await renglonesLegibles(page)).toEqual([]);
    // La pregunta (su h3 existe, con tabIndex=-1) y las 3 palabras en su orden, de 44 px o más; el
    // foco va a la primera palabra (criterio 2 de la historia 1), no al título.
    await expect(tituloPregunta(page)).toHaveAttribute("tabindex", "-1");
    await expect(primeraOpcion(page, ronda(d, 0))).toBeFocused();
    await expect(tituloPregunta(page)).not.toBeFocused();
    expect(await opcionesEnPantalla(page, ronda(d, 0))).toEqual(ronda(d, 0).opciones);
    for (const o of ronda(d, 0).opciones) {
      const b = opcion(page, o);
      await expect(b).toBeVisible();
      await expect(b).toBeEnabled();
      const caja = await b.boundingBox();
      expect(caja?.height ?? 0, `alto de «${o}»`).toBeGreaterThanOrEqual(43.5);
      expect(caja?.width ?? 0, `ancho de «${o}»`).toBeGreaterThanOrEqual(43.5);
    }
    await expect(botonSiguienteRonda(page)).toHaveCount(0);
    await expect(mensajeRonda(page)).toHaveCount(0);
    // Esperar no cambia nada: la pregunta espera la respuesta.
    await page.clock.runFor(20_000);
    await expect(tituloPregunta(page)).toBeVisible();
    expect(await visibilidadDelTexto(page)).toBe("hidden");
  });

  for (const letra of ["pequena", "grande"] as const) {
    test(`con la letra del perfil (${letra}): los renglones y las rondas salen de ese tamaño`, async ({
      page,
    }) => {
      await prepararRenglon(page, { cambios: { tamano_letra: letra } });
      const d = datosRenglon(0, letra);
      await empezarRenglon(page);
      await esperarTestListo(page);
      const l = await leer(page);
      expect(l.renglones).toEqual(d.renglones.map((r) => r.texto));
      expect(l.partidos).toEqual([]);
      expect(l.desbordados).toEqual([]);
      await recorrerRonda(page, d, 0);
      expect(await opcionesEnPantalla(page, ronda(d, 0))).toEqual(ronda(d, 0).opciones);
    });
  }

  for (const intentos of [1, 3]) {
    test(`hecha con ${intentos} intento(s): toca el texto ${(intentos % 3) + 1} con la semilla ${intentos + 1}`, async ({
      page,
    }) => {
      await prepararRenglon(page, {
        extra: [{ leccion_id: ID_RENGLON, mejor_comprension: null, intentos }],
        estado: "hecha",
      });
      const d = datosRenglon(intentos);
      await empezarRenglon(page);
      await esperarTestListo(page);
      expect((await leer(page)).renglones).toEqual(d.renglones.map((r) => r.texto));
      await recorrerRonda(page, d, 0);
      expect(await opcionesEnPantalla(page, ronda(d, 0))).toEqual(ronda(d, 0).opciones);
    });
  }

  test("al elegir: botones deshabilitados, la elegida marcada, «¡Bien! Empezaba con «X».» o «Empezaba con «X».», y «Siguiente ronda» con el foco; la ronda 2 destapa el texto", async ({
    page,
  }) => {
    await prepararRenglon(page);
    const d = datosRenglon(0);
    await empezarRenglon(page);
    // Ronda 1: acierta.
    await recorrerRonda(page, d, 0);
    await responderRonda(page, d, 0, true, 1_000);
    await expect(mensajeRonda(page)).toContainText(mensajeEsperado(ronda(d, 0), true));
    // Tocar otra palabra ya no cambia nada.
    const otra = ronda(d, 0).opciones.find((o) => o !== correctaDe(ronda(d, 0))) as string;
    await opcion(page, otra)
      .click({ force: true })
      .catch(() => undefined);
    await expect(opcion(page, otra)).not.toHaveAttribute("aria-pressed", "true");
    await expect(mensajeRonda(page)).toContainText("¡Bien!");
    await botonSiguienteRonda(page).click();
    // Ronda 2: el texto otra vez a la vista, el punto en su renglón y el foco en «Pausa».
    await expect(rotuloRonda(page, 2)).toBeVisible();
    await expect(botonPausa(page)).toBeFocused();
    await expect(tituloPregunta(page)).toHaveCount(0);
    expect(await visibilidadDelTexto(page)).toBe("visible");
    await recorrerRonda(page, d, 1);
    // Falla: la correcta queda dicha con texto.
    await responderRonda(page, d, 1, false, 1_000);
    const t = await mensajeRonda(page).innerText();
    expect(t).toContain(`Empezaba con «${correctaDe(ronda(d, 1))}».`);
    expect(t).not.toContain("¡Bien!");
    expect(t).not.toMatch(TECNICO);
  });

  test("con el teclado: el foco empieza en la primera palabra, Tab pasa a las otras, Enter o Espacio eligen y Enter en «Siguiente ronda» sigue", async ({
    page,
  }) => {
    await prepararRenglon(page);
    const d = datosRenglon(0);
    await empezarRenglon(page);
    for (const [n, tecla] of [
      [0, "Enter"],
      [1, "Space"],
    ] as const) {
      await recorrerRonda(page, d, n);
      const r = ronda(d, n);
      await expect(primeraOpcion(page, r)).toBeFocused();
      await page.clock.runFor(800);
      // Ronda 1: Enter sobre la primera palabra, sin tabular. Ronda 2: Tab a la segunda y Espacio.
      const palabra =
        n === 0 ? (r.opciones[0] as string) : await tabularHastaUnaPalabra(page, r.opciones);
      if (n === 1)
        expect(palabra, "Tab desde la primera palabra va a la segunda").toBe(r.opciones[1]);
      await page.keyboard.press(tecla);
      await verRespuesta(page, d, n, palabra === correctaDe(r));
      await expect(opcion(page, palabra)).toHaveAttribute("aria-pressed", "true");
      await expect(botonSiguienteRonda(page)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(rotuloRonda(page, n + 2)).toBeVisible();
      await expect(botonPausa(page)).toBeFocused();
    }
  });

  test("flujo completo: 8 rondas, «Acertaste 6 de 8» y «Respondiste en 1,8 s en promedio»; completa u1-l2 sin guardar sesiones y abre «Dedo y lápiz»", async ({
    page,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    const perfilId = await prepararRenglon(page);
    const antes = await tablas(page);
    const d = datosRenglon(0);
    await empezarRenglon(page);
    for (let n = 0; n < 8; n++) {
      await expect(rotuloRonda(page, n + 1)).toBeVisible();
      if (n === 7) await expect(botonSiguienteRonda(page)).toHaveCount(0);
      await recorrerRonda(page, d, n);
      await responderRonda(page, d, n, (JUGADAS[n] as Jugada).acierta, (JUGADAS[n] as Jugada).ms);
      await expect(botonTrasElegir(page, n)).toBeFocused();
      if (n === 7) await expect(botonVerResultado(page)).toBeVisible();
      await botonTrasElegir(page, n).click();
    }
    await expect(tituloCompletada(page)).toBeVisible();
    await verResultadoRenglon(page, JUGADAS);
    await sinVelocidad(page, "resultado");
    await expect(alertaAvance(page)).toHaveCount(0);
    await expect(botonContinuar(page)).toBeVisible();
    // Se completa al mostrarse el resultado, con comprensión null.
    await expect.poll(() => filaDe(page, ID_RENGLON)).toBeTruthy();
    const fila = await filaDe(page, ID_RENGLON);
    expect(fila).toMatchObject({
      perfil_id: perfilId,
      estado: "completada",
      mejor_comprension: null,
      intentos: 1,
    });
    expect(typeof fila?.completada_en).toBe("string");
    expect(Object.keys(fila ?? {}).sort()).toEqual(CLAVES_PROGRESO);
    // No se guardan sesiones ni respuestas, ni nada nuevo en el perfil.
    sinNadaMas(antes, await tablas(page));
    // «Continuar» vuelve a la ruta con «Dedo y lápiz» abierta.
    await botonContinuar(page).click();
    await esperarRuta(page);
    await esperarNodos(page, RENGLON_HECHA);
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });

  test("un doble toque en «Ver resultado» completa la lección una sola vez (intentos 1)", async ({
    page,
  }) => {
    await prepararRenglon(page);
    const d = datosRenglon(0);
    await empezarRenglon(page);
    for (let n = 0; n < 8; n++) {
      await recorrerRonda(page, d, n);
      await responderRonda(page, d, n, true, 500);
      if (n < 7) await botonSiguienteRonda(page).click();
    }
    await botonVerResultado(page).dblclick();
    await expect(tituloCompletada(page)).toBeVisible();
    await expect.poll(async () => (await filaDe(page, ID_RENGLON))?.intentos).toBe(1);
    // Un rato después sigue en 1: el segundo toque no escribió más tarde.
    await page.waitForTimeout(500);
    expect((await filaDe(page, ID_RENGLON))?.intentos).toBe(1);
    expect((await filaDe(page, ID_RENGLON))?.estado).toBe("completada");
    await verResultadoRenglon(page, RAPIDAS);
  });

  test("hecha se repite: suma un intento, sigue hecha y no cambia su primera fecha", async ({
    page,
  }) => {
    await prepararRenglon(page, {
      extra: [{ leccion_id: ID_RENGLON, mejor_comprension: null, intentos: 1 }],
      estado: "hecha",
    });
    const antes = await filaDe(page, ID_RENGLON);
    const d = datosRenglon(1);
    await empezarRenglon(page);
    await jugarRenglon(page, d, RAPIDAS);
    await verResultadoRenglon(page, RAPIDAS);
    await expect.poll(async () => (await filaDe(page, ID_RENGLON))?.intentos).toBe(2);
    const despues = await filaDe(page, ID_RENGLON);
    expect(despues?.estado).toBe("completada");
    expect(despues?.mejor_comprension).toBeNull();
    expect(despues?.completada_en).toBe(antes?.completada_en);
    await botonContinuar(page).click();
    await esperarRuta(page);
    await esperarNodos(page, RENGLON_HECHA);
  });
});

test.describe("Encuentra tu renglón: pausa, pestaña oculta y «Salir»", () => {
  test("«Pausa» mientras corre el punto: «En pausa» con «Seguir», nada avanza y al seguir termina el renglón", async ({
    page,
  }) => {
    await prepararRenglon(page);
    const d = datosRenglon(0);
    await empezarRenglon(page);
    const gs = gruposDe(d, 0);
    const mitad = Math.floor((d.tiempos[gs[0] as number] ?? 0) / 2);
    await page.clock.runFor(mitad);
    await botonPausa(page).click();
    await expect(avisoPausa(page)).toBeVisible();
    await expect(botonSeguir(page)).toBeVisible();
    await page.clock.runFor(60_000);
    expect(await indiceActual(page)).toBe(gs[0]);
    await expect(tituloPregunta(page)).toHaveCount(0);
    await botonSeguir(page).click();
    await expect(avisoPausa(page)).toHaveCount(0);
    // Al seguir con el punto corriendo, el foco vuelve a «Pausa».
    await expect(botonPausa(page)).toBeFocused();
    await terminaElRenglon(page, d, 0, mitad);
  });

  test("la pestaña oculta mientras corre el punto también pausa, y al volver sigue en pausa hasta «Seguir»", async ({
    page,
  }) => {
    await prepararRenglon(page);
    const d = datosRenglon(0);
    await empezarRenglon(page);
    const gs = gruposDe(d, 0);
    const mitad = Math.floor((d.tiempos[gs[0] as number] ?? 0) / 2);
    await page.clock.runFor(mitad);
    await segundoPlano(page, true);
    await page.clock.runFor(60_000);
    await segundoPlano(page, false);
    await expect(avisoPausa(page)).toBeVisible();
    await page.clock.runFor(10_000);
    expect(await indiceActual(page)).toBe(gs[0]);
    await expect(tituloPregunta(page)).toHaveCount(0);
    await botonSeguir(page).click();
    await expect(botonPausa(page)).toBeFocused();
    await terminaElRenglon(page, d, 0, mitad);
  });

  test("durante la pregunta, «Pausa» y la pestaña oculta detienen el tiempo de respuesta: «Respondiste en 1,2 s en promedio»", async ({
    page,
  }) => {
    await prepararRenglon(page);
    const d = datosRenglon(0);
    const jugadas: Jugada[] = Array.from({ length: 8 }, () => ({ acierta: true, ms: 1_200 }));
    await empezarRenglon(page);
    // Ronda 1: 0,6 s, pausa de 30 s, 0,6 s.
    await recorrerRonda(page, d, 0);
    await page.clock.runFor(600);
    await botonPausa(page).click();
    await expect(avisoPausa(page)).toBeVisible();
    await expect(botonSeguir(page)).toBeVisible();
    await page.clock.runFor(30_000);
    await botonSeguir(page).click();
    await expect(avisoPausa(page)).toHaveCount(0);
    await responderRonda(page, d, 0, true, 600);
    await botonSiguienteRonda(page).click();
    // Ronda 2: 0,6 s, pestaña oculta 30 s, «Seguir», 0,6 s.
    await recorrerRonda(page, d, 1);
    await page.clock.runFor(600);
    await segundoPlano(page, true);
    await page.clock.runFor(30_000);
    await segundoPlano(page, false);
    await expect(avisoPausa(page)).toBeVisible();
    await page.clock.runFor(5_000);
    await botonSeguir(page).click();
    await responderRonda(page, d, 1, true, 600);
    await botonSiguienteRonda(page).click();
    // El resto, 1,2 s cada una.
    await jugarRenglon(page, d, jugadas, 2);
    await verResultadoRenglon(page, jugadas);
  });

  test("«Salir» en medio de la ronda: con el cuadro abierto nada avanza; «Seguir jugando» sigue; «Salir» vuelve a la ruta sin guardar y al entrar otra vez empieza por la explicación", async ({
    page,
  }) => {
    await prepararRenglon(page);
    const d = datosRenglon(0);
    await empezarRenglon(page);
    const gs = gruposDe(d, 0);
    const mitad = Math.floor((d.tiempos[gs[0] as number] ?? 0) / 2);
    await page.clock.runFor(mitad);
    await botonSalir(page).click();
    await expect(cuadroSalir(page)).toBeVisible();
    await expect(cuadroSalir(page)).toContainText("¿Salir?");
    await page.clock.runFor(60_000);
    expect(await indiceActual(page)).toBe(gs[0]);
    await expect(tituloPregunta(page)).toHaveCount(0);
    await seguirJugando(page).click();
    await expect(cuadroSalir(page)).toHaveCount(0);
    await tocarSiSeVe(botonSeguir(page));
    await terminaElRenglon(page, d, 0, mitad);
    // Ya en la pregunta: «Salir» y confirmar.
    await botonSalir(page).click();
    await confirmarSalir(page).click();
    await esperarRuta(page);
    await esperarNodos(page, LUCIERNAGA_HECHA);
    const t = await tablas(page);
    expect(t.progreso.find((p) => p.leccion_id === ID_RENGLON)).toBeUndefined();
    expect(t.sesiones).toEqual([]);
    expect(t.respuestas).toEqual([]);
    await nodo(page, TITULO_RENGLON, "actual").click();
    await esperarExplicacionRenglon(page);
    await expect(rotuloRonda(page, 1)).toHaveCount(0);
  });

  test("si completar falla (sin espacio): el resultado igual se ve con el aviso claro y la lección sigue pendiente", async ({
    page,
  }) => {
    await simularCuotaLlena(page);
    await prepararRenglon(page);
    const d = datosRenglon(0);
    await empezarRenglon(page);
    for (let n = 0; n < 8; n++) {
      await recorrerRonda(page, d, n);
      await responderRonda(page, d, n, (JUGADAS[n] as Jugada).acierta, (JUGADAS[n] as Jugada).ms);
      if (n === 7) await cuotaLlena(page, true);
      await botonTrasElegir(page, n).click();
    }
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(alertaAvance(page)).toBeVisible();
    expect(await alertaAvance(page).innerText()).not.toMatch(TECNICO);
    await verResultadoRenglon(page, JUGADAS);
    await cuotaLlena(page, false);
    expect(await filaDe(page, ID_RENGLON)).toBeUndefined();
    await botonContinuar(page).click();
    await esperarRuta(page);
    await esperarNodos(page, LUCIERNAGA_HECHA);
  });
});

// ====================================================================================
// Dedo y lápiz
// ====================================================================================

test.describe("Dedo y lápiz: la explicación", () => {
  test("título con el foco, «busca un libro o una revista en papel», «Empezar» y «Salir» con su confirmación", async ({
    page,
  }) => {
    await prepararDedo(page);
    await focoEnTitulo(page);
    await expect(tituloDedo(page)).toBeFocused();
    await expect(main(page)).toContainText(TEXTO_EXPLICACION_DEDO);
    await expect(barraTiempo(page)).toHaveCount(0);
    await sinVelocidad(page, "explicación");
    await botonSalir(page).click();
    await expect(cuadroSalir(page)).toContainText("¿Salir?");
    await seguirPracticando(page).click();
    await expect(cuadroSalir(page)).toHaveCount(0);
    await expect(tituloDedo(page)).toBeVisible();
    await botonSalir(page).click();
    await confirmarSalir(page).click();
    await esperarRuta(page);
    await esperarNodos(page, RENGLON_HECHA);
    expect(await filaDe(page, ID_DEDO)).toBeUndefined();
  });
});

test.describe("Dedo y lápiz: la cuenta de 2 minutos", () => {
  test("barra y «Quedan m:ss» (redondeado hacia arriba); «Pausa» y la pestaña oculta la detienen; al llegar a 0 vibra y pregunta; 34 líneas; completa u1-l3 sin guardar las líneas en la lección (Bolt 024: van en resultados_juego)", async ({
    page,
  }) => {
    await anotarVibraciones(page);
    const perfilId = await prepararDedo(page);
    const antes = await tablas(page);
    await empezarDedo(page);
    await expect(barraTiempo(page)).toBeVisible();
    await verQuedan(page, "2:00");
    await page.clock.runFor(600);
    await verQuedan(page, "2:00");
    await page.clock.runFor(500); // 1,1 s
    await verQuedan(page, "1:59");
    await page.clock.runFor(39_200); // 40,3 s
    await verQuedan(page, "1:20");
    // «Pausa» pasa a «Seguir» (el mismo botón, que conserva el foco) y la cuenta se detiene.
    await expect(botonPausa(page)).toBeFocused();
    await botonPausa(page).click();
    await expect(botonSeguir(page)).toBeVisible();
    await expect(botonPausa(page)).toHaveCount(0);
    await expect(botonSeguir(page)).toBeFocused();
    await page.clock.runFor(60_000);
    await verQuedan(page, "1:20");
    await page.keyboard.press("Enter"); // «Seguir» con el teclado, sin mover el foco.
    await expect(botonPausa(page)).toBeVisible();
    await expect(botonPausa(page)).toBeFocused();
    await page.clock.runFor(20_000); // 60,3 s
    await verQuedan(page, "1:00");
    // La pestaña oculta también pausa (y sigue en pausa al volver).
    await segundoPlano(page, true);
    await page.clock.runFor(30_000);
    await segundoPlano(page, false);
    await expect(botonSeguir(page)).toBeVisible();
    await page.clock.runFor(5_000);
    await verQuedan(page, "1:00");
    await botonSeguir(page).click();
    await page.clock.runFor(59_000); // 119,3 s
    await verQuedan(page, "0:01");
    await expect(tituloLineas(page)).toHaveCount(0);
    expect(await vibraciones(page)).toEqual([]);
    await sinVelocidad(page, "cuenta");
    // Llega a 0: pasa sola a la pregunta y vibra una vez.
    await page.clock.runFor(1_000);
    await expect(tituloLineas(page)).toBeVisible();
    expect(await vibraciones(page)).toEqual([200]);
    await expect(campoLineas(page)).toHaveAttribute("inputmode", "numeric");
    await expect(campoLineas(page)).toHaveAttribute("type", "text");
    await expect(etiquetaLineas(page)).toBeVisible();
    await anotarLineas(page, "34");
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(main(page)).toContainText("Leíste 34 líneas en 2 minutos con el dedo como guía.");
    await expect(main(page)).toContainText(MISMA_IDEA);
    await expect(alertaAvance(page)).toHaveCount(0);
    await sinVelocidad(page, "resultado");
    // Se completa al mostrarse, con comprensión null y sin campos nuevos (las líneas no van en la
    // lección; el Bolt 024 las guarda como puntaje en resultados_juego: e2e/meta-diaria.spec.ts).
    await expect.poll(() => filaDe(page, ID_DEDO)).toBeTruthy();
    const fila = await filaDe(page, ID_DEDO);
    expect(fila).toMatchObject({
      perfil_id: perfilId,
      estado: "completada",
      mejor_comprension: null,
      intentos: 1,
    });
    expect(Object.keys(fila ?? {}).sort()).toEqual(CLAVES_PROGRESO);
    sinNadaMas(antes, await tablas(page));
    expect(await volcarDatos(page)).not.toMatch(/lineas|líneas/i);
    await botonContinuar(page).click();
    await esperarRuta(page);
    await esperarNodos(page, DEDO_HECHA);
  });

  test("en un equipo sin vibración, al llegar a 0 pasa igual a la pregunta, sin errores", async ({
    page,
  }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await sinVibracion(page);
    await prepararDedo(page);
    expect(await page.evaluate(() => "vibrate" in navigator)).toBe(false);
    await empezarDedo(page);
    await cuentaCompleta(page);
    await anotarLineas(page, "20");
    await expect(main(page)).toContainText("Leíste 20 líneas en 2 minutos con el dedo como guía.");
    expect(errores).toEqual([]);
  });

  test("«Terminé antes» pasa a la pregunta y el resultado dice el tiempo activo, sin pausas («1 línea en 1:35»)", async ({
    page,
  }) => {
    await prepararDedo(page);
    await empezarDedo(page);
    await page.clock.runFor(50_000);
    await botonPausa(page).click();
    await page.clock.runFor(30_000);
    await botonSeguir(page).click();
    await page.clock.runFor(45_000); // 95 s activos
    await botonTermineAntes(page).click();
    await expect(tituloLineas(page)).toBeVisible();
    await anotarLineas(page, "1");
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(main(page)).toContainText("Leíste 1 línea en 1:35 con el dedo como guía.");
    await expect(main(page)).toContainText(MISMA_IDEA);
    await expect.poll(async () => (await filaDe(page, ID_DEDO))?.estado).toBe("completada");
  });

  test("número de líneas: lo inválido avisa «Escribe un número de 0 a 300» y no avanza; − y + mueven de a 1 entre 0 y 300", async ({
    page,
  }) => {
    await prepararDedo(page);
    await empezarDedo(page);
    await cuentaCompleta(page);
    await expect(campoLineas(page)).toBeVisible();
    for (const malo of ["", "-1", "1.5", "1,5", "301", "1000", "abc", "12abc", "3 4", " 3 4 "]) {
      await anotarLineas(page, malo);
      await expect(alertaLineas(page), `«${malo}»`).toBeVisible();
      expect(await alertaLineas(page).innerText()).toContain(ERROR_LINEAS);
      expect(await alertaLineas(page).innerText()).not.toMatch(TECNICO);
      await expect(tituloLineas(page)).toBeVisible();
      await expect(tituloCompletada(page)).toHaveCount(0);
    }
    expect(await filaDe(page, ID_DEDO)).toBeUndefined();
    // − y +: vacío o inválido parten de 0; nunca bajan de 0 ni pasan de 300.
    const casos: [string, "menos" | "mas", string][] = [
      ["", "mas", "1"],
      ["", "menos", "0"],
      ["abc", "mas", "1"],
      ["-5", "menos", "0"],
      ["5", "menos", "4"],
      ["5", "mas", "6"],
      ["0", "menos", "0"],
      ["299", "mas", "300"],
      ["300", "mas", "300"],
      ["300", "menos", "299"],
      [" 5 ", "mas", "6"],
      ["7 ", "menos", "6"],
    ];
    for (const [inicio, boton, fin] of casos) {
      await campoLineas(page).fill(inicio);
      await (boton === "mas" ? botonMas(page) : botonMenos(page)).click();
      await expect(campoLineas(page), `«${inicio}» ${boton}`).toHaveValue(fin);
    }
    // Varios toques seguidos.
    await campoLineas(page).fill("10");
    for (let i = 0; i < 3; i++) await botonMas(page).click();
    await botonMenos(page).click();
    await expect(campoLineas(page)).toHaveValue("12");
    // 0 vale.
    await campoLineas(page).fill("0");
    await botonContinuarLineas(page).click();
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(main(page)).toContainText("Leíste 0 líneas en 2 minutos con el dedo como guía.");
  });

  for (const [entrada, n] of [
    [" 34 ", 34],
    ["34 ", 34],
  ] as const) {
    test(`con espacios a los costados vale: «${entrada}» da ${n} líneas`, async ({ page }) => {
      await prepararDedo(page);
      await empezarDedo(page);
      await cuentaCompleta(page);
      await anotarLineas(page, entrada);
      await expect(alertaLineas(page)).toHaveCount(0);
      await expect(tituloCompletada(page)).toBeVisible();
      await expect(main(page)).toContainText(
        `Leíste ${n} líneas en 2 minutos con el dedo como guía.`,
      );
      await expect.poll(async () => (await filaDe(page, ID_DEDO))?.intentos).toBe(1);
    });
  }

  test("el campo de líneas es el de la app: «Líneas leídas» visible, y − y + debajo, en una fila, de 44 × 44 px o más", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await prepararDedo(page);
    await empezarDedo(page);
    await cuentaCompleta(page);
    await expect(etiquetaLineas(page)).toBeVisible();
    await expect(etiquetaLineas(page)).toHaveAttribute(
      "for",
      (await campoLineas(page).getAttribute("id")) ?? "sin-id",
    );
    await expect(campoLineas(page)).toHaveAttribute("type", "text");
    await expect(campoLineas(page)).toHaveAttribute("inputmode", "numeric");
    const campo = await campoLineas(page).boundingBox();
    const menos = await botonMenos(page).boundingBox();
    const mas = await botonMas(page).boundingBox();
    if (!campo || !menos || !mas) throw new Error("No se ven el campo o los botones − y +");
    for (const [nombre, caja] of [
      ["−", menos],
      ["+", mas],
    ] as const) {
      expect(caja.width, `ancho de ${nombre}`).toBeGreaterThanOrEqual(43.5);
      expect(caja.height, `alto de ${nombre}`).toBeGreaterThanOrEqual(43.5);
      expect(caja.y, `${nombre} va debajo del campo`).toBeGreaterThanOrEqual(
        campo.y + campo.height - 0.5,
      );
    }
    expect(Math.abs(menos.y - mas.y), "− y + en la misma fila").toBeLessThanOrEqual(1);
    expect(menos.x + menos.width, "− a la izquierda de +").toBeLessThanOrEqual(mas.x + 0.5);
  });

  for (const cual of ["Continuar", "No llevé la cuenta"] as const) {
    test(`un doble toque en «${cual}» completa la lección una sola vez (intentos 1)`, async ({
      page,
    }) => {
      await prepararDedo(page);
      await empezarDedo(page);
      await cuentaCompleta(page);
      if (cual === "Continuar") {
        await campoLineas(page).fill("12");
        await botonContinuarLineas(page).dblclick();
      } else await botonSinCuenta(page).dblclick();
      await expect(tituloCompletada(page)).toBeVisible();
      await expect.poll(async () => (await filaDe(page, ID_DEDO))?.intentos).toBe(1);
      // Un rato después sigue en 1: el segundo toque no escribió más tarde.
      await page.waitForTimeout(500);
      expect((await filaDe(page, ID_DEDO))?.intentos).toBe(1);
      expect((await filaDe(page, ID_DEDO))?.estado).toBe("completada");
      await expect(tituloCompletada(page)).toBeVisible();
    });
  }

  test("«No llevé la cuenta» completa sin número: «Practicaste 2 minutos…» y, con «Terminé antes», «Practicaste 1:35…»", async ({
    page,
  }) => {
    await prepararDedo(page);
    await empezarDedo(page);
    await cuentaCompleta(page);
    await botonSinCuenta(page).click();
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(main(page)).toContainText("Practicaste 2 minutos con el dedo como guía.");
    await expect(main(page)).toContainText(MISMA_IDEA);
    await expect(main(page)).not.toContainText("Leíste");
    await expect.poll(async () => (await filaDe(page, ID_DEDO))?.intentos).toBe(1);
    await botonContinuar(page).click();
    await esperarRuta(page);
    await esperarNodos(page, DEDO_HECHA);
    // Otra vez, terminando antes.
    await nodo(page, TITULO_DEDO, "hecha").click();
    await esperarExplicacionDedo(page);
    await empezarDedo(page);
    await page.clock.runFor(95_000);
    await botonTermineAntes(page).click();
    await expect(tituloLineas(page)).toBeVisible();
    await botonSinCuenta(page).click();
    await expect(main(page)).toContainText("Practicaste 1:35 con el dedo como guía.");
    await expect(main(page)).toContainText(MISMA_IDEA);
    await expect.poll(async () => (await filaDe(page, ID_DEDO))?.intentos).toBe(2);
  });

  test("«Salir» durante la cuenta: «Seguir practicando» sigue; «Salir» vuelve a la ruta sin guardar", async ({
    page,
  }) => {
    await prepararDedo(page);
    await empezarDedo(page);
    await page.clock.runFor(10_300);
    await verQuedan(page, "1:50");
    await botonSalir(page).click();
    await expect(cuadroSalir(page)).toContainText("¿Salir?");
    await seguirPracticando(page).click();
    await expect(cuadroSalir(page)).toHaveCount(0);
    await tocarSiSeVe(botonSeguir(page));
    await expect(barraTiempo(page)).toBeVisible();
    await expect(botonTermineAntes(page)).toBeVisible();
    await botonSalir(page).click();
    await confirmarSalir(page).click();
    await esperarRuta(page);
    await esperarNodos(page, RENGLON_HECHA);
    expect(await filaDe(page, ID_DEDO)).toBeUndefined();
    // Al volver a entrar, desde la explicación.
    await nodo(page, TITULO_DEDO, "actual").click();
    await esperarExplicacionDedo(page);
    await expect(barraTiempo(page)).toHaveCount(0);
  });

  test("si completar falla (sin espacio): el resultado igual se ve con el aviso claro y la lección sigue pendiente", async ({
    page,
  }) => {
    await simularCuotaLlena(page);
    await prepararDedo(page);
    await empezarDedo(page);
    await page.clock.runFor(30_000);
    await botonTermineAntes(page).click();
    await expect(tituloLineas(page)).toBeVisible();
    await cuotaLlena(page, true);
    await anotarLineas(page, "12");
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(main(page)).toContainText("Leíste 12 líneas en 0:30 con el dedo como guía.");
    await expect(alertaAvance(page)).toBeVisible();
    expect(await alertaAvance(page).innerText()).not.toMatch(TECNICO);
    await cuotaLlena(page, false);
    expect(await filaDe(page, ID_DEDO)).toBeUndefined();
    await botonContinuar(page).click();
    await esperarRuta(page);
    await esperarNodos(page, RENGLON_HECHA);
  });
});

// ====================================================================================
// Diseño, tema oscuro, movimiento reducido, sin conexión y CSP
// ====================================================================================

test.describe("diseño, tema oscuro, movimiento reducido, sin conexión y CSP", () => {
  for (const ancho of [320, 390]) {
    test(`a ${ancho} px: las dos lecciones sin scroll horizontal, sin desbordes y con zonas táctiles de 44 px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: 640 });
      await prepararRenglon(page);
      const d = datosRenglon(0);
      const sinProblemas = { sx: false, chicos: [], fuera: [] };
      expect(await medir(page), "explicación").toMatchObject(sinProblemas);
      await empezarRenglon(page);
      await esperarTestListo(page);
      const l = await leer(page);
      expect(l.desbordados).toEqual([]);
      expect(l.partidos).toEqual([]);
      expect(l.scrollHorizontal).toBe(false);
      expect(await medir(page), "ronda").toMatchObject(sinProblemas);
      await esperarQuieto(page);
      await esperarPuntoBajoElGrupo(page, `${ancho} px`);
      await botonPausa(page).click();
      expect(await medir(page), "pausa").toMatchObject(sinProblemas);
      await botonSeguir(page).click();
      await terminaElRenglon(page, d, 0, 0);
      expect(await medir(page), "pregunta").toMatchObject(sinProblemas);
      await responderRonda(page, d, 0, false, 500);
      expect(await medir(page), "respuesta").toMatchObject(sinProblemas);
      await botonSiguienteRonda(page).click();
      await jugarRenglon(page, d, RAPIDAS, 1);
      expect(await medir(page), "resultado de la ronda").toMatchObject(sinProblemas);
      await botonContinuar(page).click();
      await esperarRuta(page);
      await nodo(page, TITULO_DEDO, "actual").click();
      await esperarExplicacionDedo(page);
      expect(await medir(page), "explicación de Dedo y lápiz").toMatchObject(sinProblemas);
      await empezarDedo(page);
      expect(await medir(page), "cuenta").toMatchObject(sinProblemas);
      await botonPausa(page).click();
      expect(await medir(page), "cuenta en pausa").toMatchObject(sinProblemas);
      await botonSeguir(page).click();
      await cuentaCompleta(page);
      expect(await medir(page), "pregunta de líneas").toMatchObject(sinProblemas);
      await anotarLineas(page, "abc");
      await expect(alertaLineas(page)).toBeVisible();
      expect(await medir(page), "líneas inválidas").toMatchObject(sinProblemas);
      await anotarLineas(page, "25");
      await expect(tituloCompletada(page)).toBeVisible();
      expect(await medir(page), "resultado de Dedo y lápiz").toMatchObject(sinProblemas);
    });
  }

  test("tema oscuro: el punto con su rojo y nadie más lo usa (tampoco el fallo ni el aviso de líneas); todo legible", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await prepararRenglon(page);
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
      "rgb(17, 24, 39)",
    );
    expect(await contraste(tituloRenglon(page)), "título").toBeGreaterThanOrEqual(4.5);
    const d = datosRenglon(0);
    await empezarRenglon(page);
    await expect
      .poll(() => punto(page).evaluate((p) => getComputedStyle(p).backgroundColor))
      .toBe(ROJO_OSCURO);
    expect(await otrosConColor(page, ROJO_OSCURO), "otros con el rojo del punto").toEqual([]);
    expect(await otrosConColor(page, ROJO_CLARO), "el rojo del otro tema").toEqual([]);
    expect(await contraste(page.getByTestId("renglon").first()), "texto").toBeGreaterThanOrEqual(
      4.5,
    );
    expect(await contraste(rotuloRonda(page, 1)), "«Ronda 1 de 8»").toBeGreaterThanOrEqual(4.5);
    await recorrerRonda(page, d, 0);
    expect(await contraste(tituloPregunta(page)), "pregunta").toBeGreaterThanOrEqual(4.5);
    for (const o of ronda(d, 0).opciones)
      expect(await contraste(opcion(page, o)), `«${o}»`).toBeGreaterThanOrEqual(4.5);
    // Un fallo: ámbar, nunca el rojo del punto, y legible.
    await responderRonda(page, d, 0, false, 500);
    expect(await otrosConColor(page, ROJO_OSCURO), "fallo").toEqual([]);
    expect(await contraste(mensajeRonda(page)), "mensaje del fallo").toBeGreaterThanOrEqual(4.5);
    await botonSiguienteRonda(page).click();
    await recorrerRonda(page, d, 1);
    await responderRonda(page, d, 1, true, 500);
    expect(await otrosConColor(page, ROJO_OSCURO), "acierto").toEqual([]);
    expect(await contraste(mensajeRonda(page)), "mensaje del acierto").toBeGreaterThanOrEqual(4.5);
    await botonSiguienteRonda(page).click();
    await jugarRenglon(page, d, RAPIDAS, 2);
    expect(await contraste(tituloCompletada(page)), "resultado").toBeGreaterThanOrEqual(4.5);
    await botonContinuar(page).click();
    await esperarRuta(page);
    // Dedo y lápiz.
    await nodo(page, TITULO_DEDO, "actual").click();
    await esperarExplicacionDedo(page);
    expect(await contraste(tituloDedo(page)), "título de Dedo y lápiz").toBeGreaterThanOrEqual(4.5);
    await empezarDedo(page);
    expect(
      await contraste(
        main(page)
          .getByText(/Quedan/)
          .first(),
      ),
      "tiempo restante",
    ).toBeGreaterThanOrEqual(4.5);
    // En «Dedo y lápiz» se lee en papel: el encabezado se ve y su logo lleva el punto rojo
    // (permitido fuera del lector, diseno-ui.md 5.6). Se mira la pantalla de la lección (main).
    expect(await conColorEnPantalla(page, ROJO_OSCURO), "cuenta").toEqual([]);
    await cuentaCompleta(page);
    await anotarLineas(page, "abc");
    await expect(alertaLineas(page)).toBeVisible();
    expect(await conColorEnPantalla(page, ROJO_OSCURO), "aviso de líneas").toEqual([]);
    expect(await contraste(alertaLineas(page)), "aviso de líneas").toBeGreaterThanOrEqual(4.5);
    await anotarLineas(page, "15");
    expect(await contraste(main(page).getByText(MISMA_IDEA)), "resultado").toBeGreaterThanOrEqual(
      4.5,
    );
  });

  test("con movimiento reducido, el punto salta de grupo en grupo sin animación", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await prepararRenglon(page);
    const d = datosRenglon(0);
    // Una ronda con al menos dos grupos en su renglón.
    const n = d.rondas.findIndex((_, i) => gruposDe(d, i).length >= 2);
    expect(n, "control: alguna ronda tiene dos grupos o más").toBeGreaterThanOrEqual(0);
    await empezarRenglon(page);
    for (let i = 0; i < n; i++) {
      await recorrerRonda(page, d, i);
      await responderRonda(page, d, i, true, 300);
      await botonSiguienteRonda(page).click();
    }
    const estatico = await movimientoDelPunto(page);
    expect(estatico.transicion, "transición del punto").toBe(0);
    expect(estatico.animacion, "animación del punto").toBe(0);
    const gs = gruposDe(d, n);
    await page.clock.runFor(Math.ceil((d.tiempos[gs[0] as number] ?? 0) + MARGEN));
    expect(await indiceActual(page)).toBe(gs[1]);
    expect((await movimientoDelPunto(page)).enCurso, "animaciones en curso").toBe(0);
    await esperarPuntoBajoElGrupo(page, "tras saltar");
  });

  test("sin conexión, después de la primera carga, se hacen las dos lecciones y se guardan", async ({
    page,
    context,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    await mateoConLuciernaga(page);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    await page.clock.install();
    await page.goto("/").catch(() => undefined);
    await esperarRuta(page);
    await nodo(page, TITULO_RENGLON, "actual").click();
    await esperarExplicacionRenglon(page);
    await congelarReloj(page);
    await empezarRenglon(page);
    await esperarTestListo(page);
    await jugarRenglon(page, datosRenglon(0), RAPIDAS);
    await verResultadoRenglon(page, RAPIDAS);
    await expect.poll(async () => (await filaDe(page, ID_RENGLON))?.estado).toBe("completada");
    await botonContinuar(page).click();
    await esperarRuta(page);
    await nodo(page, TITULO_DEDO, "actual").click();
    await esperarExplicacionDedo(page);
    await empezarDedo(page);
    await cuentaCompleta(page);
    await anotarLineas(page, "30");
    await expect(main(page)).toContainText("Leíste 30 líneas en 2 minutos con el dedo como guía.");
    await expect.poll(async () => (await filaDe(page, ID_DEDO))?.estado).toBe("completada");
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });

  test("con las cabeceras reales (CSP): crear, hacer las dos lecciones, sin violaciones ni pedidos externos", async ({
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
      // La Unidad 0 y Luciérnaga, sembradas (ya se prueban con la interfaz en sus Bolts).
      const id = (await tablas(page)).perfiles[0]?.id as string;
      await sembrarProgreso(page, id, [
        { leccion_id: "u0-l1" },
        { leccion_id: "u0-l2", mejor_comprension: null },
        { leccion_id: "u0-l3", mejor_comprension: null },
        { leccion_id: "u1-l1" },
      ]);
      await page.goto(`${sitio.url}/`);
      await esperarRuta(page);
      await esperarNodos(page, LUCIERNAGA_HECHA);
      await nodo(page, TITULO_RENGLON, "actual").click();
      await esperarExplicacionRenglon(page);
      await congelarReloj(page);
      await empezarRenglon(page);
      await esperarTestListo(page);
      const d = datosRenglon(0);
      await page.clock.runFor(Math.floor((d.tiempos[gruposDe(d, 0)[0] as number] ?? 0) / 2));
      await botonPausa(page).click();
      await botonSeguir(page).click();
      await terminaElRenglon(page, d, 0, 0);
      await responderRonda(page, d, 0, true, 500);
      await botonSiguienteRonda(page).click();
      await jugarRenglon(page, d, RAPIDAS, 1);
      await botonContinuar(page).click();
      await esperarRuta(page);
      await nodo(page, TITULO_DEDO, "actual").click();
      await esperarExplicacionDedo(page);
      await empezarDedo(page);
      await cuentaCompleta(page);
      await anotarLineas(page, "18");
      await expect(tituloCompletada(page)).toBeVisible();
      await botonContinuar(page).click();
      await esperarRuta(page);
      await esperarNodos(page, DEDO_HECHA);
      await page.waitForLoadState("networkidle");
      expect(v.errores).toEqual([]);
      expect(v.ajenas).toEqual([]);
    } finally {
      await sitio.cerrar();
    }
  });
});
