// @QA Bolt 016: ayudas de las pruebas E2E del modo automático, las preguntas y los resultados en
// «Lector de prueba» (no es una prueba). Reutiliza las del Bolt 015 (e2e/ayudas-lectura.ts).
//
// Nombres de interfaz fijados para @Builder:
// - Vista previa: grupo «Modo» (fieldset con legend «Modo») con los radios «Manual» (marcado por
//   defecto) y «Automático». Con «Automático» aparece un `input type="range"` con nombre accesible
//   exacto «Velocidad», min 100, max 500, step 25, valor inicial 200 y aria-valuetext «200 PPM»
//   (cambia con el valor: «225 PPM»). Con «Manual» no existe en el DOM.
// - Lectura automática: arriba «Salir» y la barra de progreso (sin «Pausa» arriba); abajo «Atrás» y
//   «Pausa». Un solo botón «Pausa» en la pantalla y ningún «Siguiente». El punto empieza a avanzar
//   en cuanto se toca «Empezar a leer» (sin cuenta regresiva).
// - Fin (los dos modos): lo del Bolt 015 más el botón «Responder preguntas».
// - Preguntas: el texto «Pregunta N de 5» y el enunciado como encabezado (heading), con el foco al
//   llegar a cada pregunta. Las 4 opciones son botones cuyo nombre accesible es el texto exacto de la
//   opción (cualquier ícono, como el visto, va con aria-hidden). Antes de elegir, ninguna opción
//   lleva data-correcta="true". Al elegir: las 4 quedan desactivadas, la elegida con
//   aria-pressed="true", la correcta con data-correcta="true", un elemento role="status" dice
//   «¡Muy bien!» o «Casi. La respuesta era: <opción correcta>» y aparece el botón «Continuar».
// - Resultados: encabezado «Tus resultados». Manual: «Comprensión N de 5», «PPM efectiva X»,
//   «Velocidad Y PPM» y «Tiempo m:ss». Automático: «Comprensión N de 5» y «Velocidad configurada:
//   N PPM (no es una medición)», sin «PPM efectiva». Si `fiable` es false, una nota según el caso
//   (checkpoint 2 del lote A): con más de 1500 PPM, «Fue tan rápido que no podemos medirlo bien. Lee
//   a tu ritmo de siempre.»; si no (más de 600 PPM con menos del 60 %), «Leíste muy rápido para lo
//   que recordaste. Prueba un poco más despacio.». Botones «Leer otra vez» y «Volver».
import { expect, type Locator, type Page } from "@playwright/test";
import { PREGUNTAS_DE_PRUEBA } from "../src/features/lector/preguntasDePrueba";
import { agrupar } from "../src/motor/agrupar";
import { componerRenglones } from "../src/motor/renglones";
import { tiemposDelTexto } from "../src/motor/ritmo";
import type { PreferenciaLetra, Salto } from "../src/motor/tipos";
import { grupoControl, parrafosDePrueba } from "./ayudas-lector";
import { boton, botonSiguiente, esperarIndice, grupoActual, tituloFin } from "./ayudas-lectura";

export { PREGUNTAS_DE_PRUEBA };

export const grupoModo = (page: Page) => grupoControl(page, "Modo");
export const opcionManual = (page: Page) =>
  grupoModo(page).getByRole("radio", { name: "Manual", exact: true });
export const opcionAutomatico = (page: Page) =>
  grupoModo(page).getByRole("radio", { name: "Automático", exact: true });
export const deslizadorVelocidad = (page: Page) =>
  page.getByRole("slider", { name: "Velocidad", exact: true });

export const botonResponder = (page: Page) => boton(page, "Responder preguntas");
export const botonContinuar = (page: Page) => boton(page, "Continuar");
export const tituloResultados = (page: Page) =>
  page.getByRole("heading", { name: "Tus resultados", exact: true });

export const NOTA_SUPERFICIAL =
  "Leíste muy rápido para lo que recordaste. Prueba un poco más despacio.";
/** Nota de una lectura de más de 1500 PPM, con cualquier comprensión (checkpoint 2 del lote A). */
export const NOTA_DEMASIADO_RAPIDO =
  "Fue tan rápido que no podemos medirlo bien. Lee a tu ritmo de siempre.";

/** El aviso de la respuesta (role="status") con ese texto. */
export const aviso = (page: Page, texto: string | RegExp) =>
  page.getByRole("status").filter({ hasText: texto });

/** Las cuatro opciones de una pregunta, por su texto exacto. */
export const opciones = (page: Page, i: number): Locator[] =>
  (PREGUNTAS_DE_PRUEBA[i]?.opciones ?? []).map((o) => boton(page, o));

/** Elige «Automático» y, si se pide, otra velocidad con el teclado (de 25 en 25 desde 200). */
export async function elegirAutomatico(page: Page, ppm = 200) {
  await opcionAutomatico(page).check();
  const d = deslizadorVelocidad(page);
  await expect(d).toBeVisible();
  await d.focus();
  const actual = Number(await d.inputValue());
  const pasos = (ppm - actual) / 25;
  for (let i = 0; i < Math.abs(pasos); i++)
    await page.keyboard.press(pasos > 0 ? "ArrowRight" : "ArrowLeft");
  await expect(d).toHaveValue(String(ppm));
}

/** Lo que el motor dice del texto de prueba: grupos, renglones, palabras y tiempos por grupo. */
export function datosDelTexto(salto: Salto, letra: PreferenciaLetra, ppm: number) {
  const parrafos = parrafosDePrueba();
  const grupos = agrupar(parrafos, salto);
  const renglones = componerRenglones(grupos, salto, letra);
  const palabras = grupos.reduce((s, g) => s + g.palabras.length, 0);
  // Las palabras del texto son las de los grupos.
  expect(palabras).toBe(parrafos.join(" ").split(/\s+/u).filter(Boolean).length);
  return {
    grupos: grupos.map((g) => g.texto),
    palabras,
    tiempos: tiemposDelTexto(grupos, renglones, ppm),
    total: (palabras / ppm) * 60_000,
  };
}

/** Deja el reloj simulado detenido (los tiempos solo avanzan con runFor). */
export async function congelarReloj(page: Page) {
  const ahora = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(ahora + 1_000);
}

/** Margen (ms) por redondeo del tiempo de cada grupo y por el paso del reloj simulado. */
export const MARGEN = 3;

/**
 * Con el reloj detenido y el grupo `indice` recién empezado, deja correr `ms - MARGEN` y comprueba
 * que sigue en ese grupo; después avanza de a 1 ms hasta que cambie. Devuelve los milisegundos que
 * corrió el reloj. Falla si cambió antes o si tarda más de `ms + MARGEN`.
 */
export async function cumplirTiempo(
  page: Page,
  indice: number,
  ms: number,
  etiqueta = `grupo ${indice + 1}`,
): Promise<number> {
  const antes = Math.max(0, Math.floor(ms - MARGEN));
  await page.clock.runFor(antes);
  const a = await grupoActual(page);
  expect(a.indice, `${etiqueta}: todavía no debía cambiar (a ${antes} de ${ms} ms)`).toBe(indice);
  expect(await tituloFin(page).isVisible(), `${etiqueta}: terminó antes de tiempo`).toBe(false);
  let corrido = antes;
  const limite = Math.ceil(ms + MARGEN);
  while (corrido < limite) {
    await page.clock.runFor(1);
    corrido++;
    if ((await tituloFin(page).isVisible()) || (await grupoActual(page)).indice !== indice) break;
  }
  const despues = await grupoActual(page);
  const termino = await tituloFin(page).isVisible();
  expect(
    termino || despues.indice !== indice,
    `${etiqueta}: debía cambiar a los ${ms} ms y a los ${corrido} ms sigue igual`,
  ).toBe(true);
  return corrido;
}

/** Con el reloj simulado, deja correr el automático hasta ver «¡Terminaste!». */
export async function correrHastaElFin(page: Page, maximo = 200) {
  for (let i = 0; i < maximo; i++) {
    if (await tituloFin(page).isVisible()) break;
    await page.clock.runFor(1_000);
  }
  await expect(tituloFin(page)).toBeVisible();
}

/**
 * Manual con el reloj detenido: avanza hasta el último grupo sin que corra el tiempo, deja correr
 * `ms` y termina. El tiempo activo de la lectura queda en `ms` exactos.
 */
export async function leerManualEn(page: Page, total: number, ms: number) {
  for (let i = 0; i < total - 1; i++) await botonSiguiente(page).click();
  await esperarIndice(page, total - 1);
  await page.clock.runFor(ms);
  await botonSiguiente(page).click();
  await expect(tituloFin(page)).toBeVisible();
}

/** Desde «¡Terminaste!»: responde las cinco; `aciertos[i]` dice si se elige la correcta. */
export async function responderTodas(page: Page, aciertos: boolean[]) {
  await botonResponder(page).click();
  for (let i = 0; i < PREGUNTAS_DE_PRUEBA.length; i++) {
    const p = PREGUNTAS_DE_PRUEBA[i];
    if (!p) throw new Error("Falta una pregunta");
    await expect(page.getByText(`Pregunta ${i + 1} de 5`, { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: p.enunciado, exact: true })).toBeVisible();
    const elegida = aciertos[i] ? p.correcta : (p.correcta + 1) % p.opciones.length;
    await (opciones(page, i)[elegida] as Locator).click();
    await expect(botonContinuar(page)).toBeVisible();
    await botonContinuar(page).click();
  }
  await expect(tituloResultados(page)).toBeVisible();
}

/**
 * Elementos dentro de `main` (la pantalla, sin el encabezado de la app, cuyo logo lleva el punto
 * de la marca), o dentro de `selector` (por ejemplo "html" para toda la página), que usan ese color en el texto, el fondo, un borde visible o el contorno.
 */
export async function conColorEnPantalla(
  page: Page,
  color: string,
  selector = "main",
): Promise<string[]> {
  return page.evaluate(
    ({ c, selector }) => {
      const salida: string[] = [];
      const raiz = document.querySelector(selector) ?? document.body;
      for (const e of [raiz, ...raiz.querySelectorAll("*")]) {
        if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
        const s = getComputedStyle(e);
        const bordes = [
          [s.borderTopColor, s.borderTopWidth],
          [s.borderRightColor, s.borderRightWidth],
          [s.borderBottomColor, s.borderBottomWidth],
          [s.borderLeftColor, s.borderLeftWidth],
        ].some(([col, ancho]) => col === c && Number.parseFloat(ancho as string) > 0);
        const usa =
          s.color === c ||
          s.backgroundColor === c ||
          s.fill === c ||
          s.stroke === c ||
          bordes ||
          (s.outlineColor === c && s.outlineStyle !== "none");
        if (usa) salida.push(`${e.tagName} ${(e.textContent ?? "").trim().slice(0, 30)}`);
      }
      return salida;
    },
    { c: color, selector },
  );
}

/** Un número entero, sin decimales pegados (para «PPM efectiva 146», no «146,5»). */
export const entero = (n: number) => `${n}(?![\\d.,])`;

/**
 * Registra los temporizadores (setTimeout y setInterval de 100 ms o más) que siguen pendientes. Se
 * instala sobre el reloj simulado, después de cargar la página.
 */
export async function rastrearTemporizadores(page: Page) {
  await page.evaluate(() => {
    type Ventana = typeof window & { __pendientes?: () => number[] };
    const w = window as Ventana;
    const vivos = new Map<unknown, number>();
    const st = w.setTimeout.bind(w);
    const ct = w.clearTimeout.bind(w);
    const si = w.setInterval.bind(w);
    const ci = w.clearInterval.bind(w);
    // biome-ignore lint/suspicious/noExplicitAny: envoltorio genérico de las funciones del navegador
    const nuevoTimeout = (f: any, d?: number, ...a: unknown[]) => {
      const id: unknown = st(
        (...x: unknown[]) => {
          vivos.delete(id);
          if (typeof f === "function") f(...x);
        },
        d,
        ...a,
      );
      if ((d ?? 0) >= 100) vivos.set(id, d ?? 0);
      return id;
    };
    // biome-ignore lint/suspicious/noExplicitAny: envoltorio genérico de las funciones del navegador
    const nuevoInterval = (f: any, d?: number, ...a: unknown[]) => {
      const id: unknown = si(f, d, ...a);
      if ((d ?? 0) >= 100) vivos.set(id, d ?? 0);
      return id;
    };
    const limpiar = (id: unknown) => {
      vivos.delete(id);
      ct(id as number);
      ci(id as number);
    };
    Object.assign(w, {
      setTimeout: nuevoTimeout,
      setInterval: nuevoInterval,
      clearTimeout: limpiar,
      clearInterval: limpiar,
      __pendientes: () => [...vivos.values()],
    });
  });
}

export async function temporizadoresPendientes(page: Page): Promise<number[]> {
  return page.evaluate(
    () => (window as typeof window & { __pendientes?: () => number[] }).__pendientes?.() ?? [],
  );
}
