// @QA Bolt 018: ayudas de las pruebas E2E del test de lectura del punto de partida (no es una prueba).
// Reutiliza las de los Bolts 015 a 017. Plan: docs/bolts/018-test-de-lectura.md.
//
// Nombres de interfaz fijados para @Builder (texto exacto; los íconos van con aria-hidden):
// - «¡Perfil creado!»: acción principal «Ir al punto de partida» (lleva a /leccion/u0-l1) y enlace
//   «Más tarde» (lleva a /inicio). Ya no hay «Continuar» en esa pantalla.
// - /leccion/u0-l1 sin el test hecho abre la EXPLICACIÓN: h2 «Test de lectura» (con el foco), Safy,
//   un texto que dice «no hay notas malas», que se lee «como siempre» y que al final hay
//   «5 preguntas»; sin «PPM» ni «palabras por minuto» ni pedir rapidez; botones «Empezar a leer» y
//   «Salir». Cabe en una pantalla (390 × 844 y 1280 × 800) sin desplazarse.
// - LECTURA (tras «Empezar a leer»): el título del texto («El huerto en la azotea») visible y el
//   texto completo en el contenedor data-testid="texto-lector", en renglones fijos
//   (data-testid="renglon", uno por línea, según el tamaño de letra del perfil) con Literata. SIN
//   punto (no existe data-testid="punto"), sin grupo marcado (data-actual), sin barra de progreso y
//   SIN cronómetro a la vista (ningún «m:ss» ni role="timer"). Botones «Terminé», «Pausa» y «Salir».
// - PAUSA (botón «Pausa», tecla Espacio cuando el foco no está en un control, o pasar a segundo
//   plano): el texto queda tapado (ningún renglón legible) y aparece «Seguir leyendo». En pausa,
//   Espacio (fuera de un control) o «Seguir leyendo» siguen. Volver de segundo plano NO sigue solo.
//   El tiempo medido es solo el de lectura activa (sin pausas).
// - «Terminé»: el texto sale del DOM (ni renglones ni sus frases en el HTML) y empiezan las preguntas
//   del Bolt 016 («Pregunta N de 5», enunciado como encabezado, opciones como botones, «Continuar»).
//   No hay ningún botón para volver al texto.
// - «Salir» (en la explicación, la lectura o las preguntas) abre un alertdialog con el texto
//   «¿Salir? El test empieza de nuevo», el botón «Salir» (confirma) y «Seguir con el test» (cancela,
//   con el foco inicial; Escape también cancela). Confirmar lleva a /inicio sin guardar nada.
// - RESULTADOS: los del Bolt 016 (h2 «Tus resultados», «Comprensión a de 5», «PPM efectiva X»,
//   «Velocidad Y PPM», «Tiempo m:ss», la nota si no es fiable: «Fue tan rápido…» con más de
//   1500 PPM, si no la superficial; checkpoint 2 del lote A), con los números de
//   calcularResultado en modo «libre» redondeados a entero. Un solo botón «Continuar», que lleva a
//   /inicio. Sin «Leer otra vez» (el test no se repite).
// - Si guardar falla: un role="alert" con «No pudimos guardar tu resultado» (más una frase clara,
//   sin texto técnico) y los resultados igual a la vista.
// - Test HECHO: /leccion/u0-l1 muestra h2 «Tu punto de partida» con la fecha guardada en formato
//   «3 de enero de 2027» y los mismos números («Comprensión», «PPM efectiva», «Velocidad … PPM»,
//   «Tiempo»), sin «Empezar a leer», y el botón «Volver a la ruta». Si la lección figura hecha pero
//   no hay sesión de test (por ejemplo, desde un respaldo viejo), muestra «Tu punto de partida» sin
//   números ni velocidad, y tampoco ofrece repetir.
// - Una lección bloqueada abierta escribiendo su dirección (/leccion/u0-l2 o /leccion/u0-l3 sin la
//   anterior hecha) redirige a /inicio: el test no se puede saltar. Vale al recargar (reglas de
//   entrada) y también navegando dentro de la app ya abierta, sin recargar.
// - Recargar en /leccion/u0-l1 (a mitad del test o en «Tu punto de partida») sigue las reglas de
//   entrada del Bolt 017: vuelve a la ruta. A mitad del test no se guarda nada.
import { expect, type Locator, type Page } from "@playwright/test";
import { TEST_INICIAL } from "../src/contenido/textos";
import { calcularResultado } from "../src/motor/resultado";
import { esperarListo } from "./ayudas-lector";
import { boton, botonEmpezar, botonPausa, botonSeguir, textoLector } from "./ayudas-lectura";
import { accion, crearConLaInterfaz } from "./ayudas-perfiles";
import { congelarReloj } from "./ayudas-resultados";
import { esperarRuta, nodo } from "./ayudas-ruta";

export { TEST_INICIAL };

export const PALABRAS_TEST = TEST_INICIAL.parrafos.join(" ").split(/\s+/u).filter(Boolean).length;

/** Frases del texto que no aparecen en ninguna pregunta ni opción. */
export const FRASES_DEL_TEXTO = [
  "tanques de agua y unas sillas viejas",
  "Prueba número dos",
  "Casi todo lo que sale mal la primera vez",
];

export const NOMBRE_IR = "Ir al punto de partida";
export const NOMBRE_MAS_TARDE = "Más tarde";
export const TITULO_TEST = "Test de lectura";
export const TITULO_PUNTO = "Tu punto de partida";
export const TEXTO_SALIR = /¿Salir\?\s*El test empieza de nuevo/;
export const NO_SE_GUARDO = "No pudimos guardar tu resultado";

export const irAlPunto = (page: Page) => accion(page, NOMBRE_IR);
export const masTarde = (page: Page) => page.getByRole("link", { name: NOMBRE_MAS_TARDE });
export const tituloTest = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TITULO_TEST, exact: true });
export const tituloPunto = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TITULO_PUNTO, exact: true });
export const botonTermine = (page: Page) => boton(page, "Terminé");
/** «Salir» de la pantalla (no el del cuadro de confirmación). */
export const botonSalirTest = (page: Page) =>
  page.getByRole("button", { name: "Salir", exact: true }).first();
export const cuadroSalir = (page: Page) => page.getByRole("alertdialog");
export const confirmarSalir = (page: Page) =>
  cuadroSalir(page).getByRole("button", { name: "Salir", exact: true });
export const seguirConElTest = (page: Page) =>
  cuadroSalir(page).getByRole("button", { name: "Seguir con el test", exact: true });
export const main = (page: Page) => page.getByRole("main");

/** Patrón con espacios flexibles entre las partes (pueden ir en elementos distintos). */
export const patron = (...partes: string[]) => new RegExp(partes.join("\\s*"));
/** Un número entero, sin decimales pegados. */
export const entero = (n: number) => `${n}(?![\\d.,])`;

/** Está en la explicación del test. */
export async function esperarExplicacion(page: Page) {
  await expect(page).toHaveURL(/\/leccion\/u0-l1$/);
  await expect(tituloTest(page)).toBeVisible();
  await expect(botonEmpezar(page)).toBeVisible();
}

/** Crea un perfil con la interfaz y toca «Ir al punto de partida». */
export async function crearEIrAlTest(page: Page, apodo = "Mateo") {
  await crearConLaInterfaz(page, apodo);
  await irAlPunto(page).click();
  await esperarExplicacion(page);
}

/** Con el perfil ya en la base: entra desde «/» y toca el nodo actual «Test de lectura». */
export async function abrirTestDesdeLaRuta(page: Page) {
  await page.goto("/");
  await esperarRuta(page);
  await nodo(page, "Test de lectura", "actual").click();
  await esperarExplicacion(page);
}

/** Toca «Empezar a leer» y espera el texto del test. */
export async function empezarTest(page: Page) {
  await botonEmpezar(page).click();
  await expect(textoLector(page)).toBeVisible();
  await expect(page.getByTestId("renglon").first()).toBeVisible();
  await expect(botonTermine(page)).toBeVisible();
}

/**
 * Espera a que el texto del test quede en su tamaño final antes de medir renglones. TestLectura
 * calcula la letra de forma asíncrona (`document.fonts.load` de Literata, luego `fonts.ready`, luego
 * mide y fija el tamaño); medir antes ve el tamaño inicial y los renglones se desbordan. Primero
 * espera la misma carga de Literata que pide la pantalla y después que el tamaño quede estable
 * (`esperarListo`). No usa temporizadores de la página, así que sirve con el reloj simulado pausado.
 */
export async function esperarTestListo(page: Page) {
  await expect(textoLector(page)).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.load('1em "Literata"');
    await document.fonts.ready;
  });
  expect(
    await page.evaluate(() => document.fonts.check('1em "Literata"')),
    "Literata no quedó cargada",
  ).toBe(true);
  await esperarListo(page);
}

/**
 * Con el reloj simulado ya instalado (antes de cargar la página): lo detiene, empieza, deja correr
 * `ms` de lectura activa y toca «Terminé». Termina en la pregunta 1.
 */
export async function leerTestEn(page: Page, ms: number) {
  await congelarReloj(page);
  await empezarTest(page);
  if (ms > 0) await page.clock.runFor(ms);
  await botonTermine(page).click();
  await expect(page.getByText("Pregunta 1 de 5", { exact: true })).toBeVisible();
}

export const opcionesDe = (page: Page, i: number): Locator[] =>
  (TEST_INICIAL.preguntas[i]?.opciones ?? []).map((o) => boton(page, o));

/** La opción que se elige en la pregunta i: la correcta si `acierta`, si no la siguiente. */
export function elegidaEn(i: number, acierta: boolean): number {
  const p = TEST_INICIAL.preguntas[i];
  if (!p) throw new Error(`Falta la pregunta ${i + 1}`);
  return acierta ? p.correcta : (p.correcta + 1) % p.opciones.length;
}

/** Responde una pregunta (ya en pantalla) y toca «Continuar». */
export async function responderUna(page: Page, i: number, acierta: boolean) {
  const p = TEST_INICIAL.preguntas[i];
  if (!p) throw new Error(`Falta la pregunta ${i + 1}`);
  await expect(page.getByText(`Pregunta ${i + 1} de 5`, { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: p.enunciado, exact: true })).toBeVisible();
  await (opcionesDe(page, i)[elegidaEn(i, acierta)] as Locator).click();
  await boton(page, "Continuar").click();
}

export const tituloResultados = (page: Page) =>
  page.getByRole("heading", { name: "Tus resultados", exact: true });

/** Desde la pregunta 1: responde las cinco según `aciertos` y espera los resultados. */
export async function responderTest(page: Page, aciertos: boolean[]) {
  for (let i = 0; i < TEST_INICIAL.preguntas.length; i++)
    await responderUna(page, i, aciertos[i] ?? false);
  await expect(tituloResultados(page)).toBeVisible();
}

/** Lo que calcula el motor para el test (modo libre). */
export function esperadoDelTest(tiempoMs: number, aciertos: number) {
  return calcularResultado({
    modo: "libre",
    palabras: PALABRAS_TEST,
    tiempoMs,
    aciertos,
    preguntas: TEST_INICIAL.preguntas.length,
  });
}

/** Comprueba en `main` los números del resultado (resultados o «Tu punto de partida»). */
export async function verNumeros(page: Page, tiempoMs: number, aciertos: number) {
  const r = esperadoDelTest(tiempoMs, aciertos);
  const m = main(page);
  await expect(m).toContainText(patron("Comprensión", String(aciertos), "de", "5"));
  if (r.ppm === null || r.ppmEfectiva === null) throw new Error("Usa un tiempo mayor que cero");
  await expect(m).toContainText(new RegExp(`PPM efectiva\\s*${entero(Math.round(r.ppmEfectiva))}`));
  await expect(m).toContainText(new RegExp(`Velocidad\\s*${entero(Math.round(r.ppm))}\\s*PPM`));
  const s = Math.floor(tiempoMs / 1000);
  await expect(m).toContainText(
    patron("Tiempo", `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`),
  );
}

/** Si en la pantalla aparece una velocidad (PPM), también aparece la comprensión. */
export async function nuncaVelocidadSola(page: Page, etiqueta: string) {
  const texto = (await main(page).innerText()).replace(/\s+/g, " ");
  if (/PPM|palabras por minuto/i.test(texto))
    expect(texto, `${etiqueta}: velocidad sin comprensión`).toMatch(/Comprensión/);
}

/**
 * Navega dentro de la app sin recargar (como un enlace o escribir la dirección en una app ya
 * abierta). Recargar aplica las reglas de entrada del Bolt 017 y siempre lleva a la ruta.
 */
export async function navegarDentro(page: Page, ruta: string) {
  await page.evaluate((r) => {
    history.pushState({}, "", r);
    dispatchEvent(new PopStateEvent("popstate"));
  }, ruta);
}

/** Abre «Salir» y confirma; vuelve a la ruta. */
export async function salirConfirmando(page: Page) {
  await botonSalirTest(page).click();
  await expect(cuadroSalir(page)).toBeVisible();
  await expect(cuadroSalir(page)).toContainText(TEXTO_SALIR);
  await confirmarSalir(page).click();
  await esperarRuta(page);
}

/** La lectura está en pausa: ningún renglón se lee y está «Seguir leyendo». */
export async function enPausa(page: Page) {
  await expect(botonSeguir(page)).toBeVisible();
}

export { botonPausa, botonSeguir };

export type FilaCruda = Record<string, unknown>;

/** Las filas crudas de las tablas de lectura. */
export async function tablasDeLectura(page: Page): Promise<{
  sesiones: FilaCruda[];
  respuestas: FilaCruda[];
  progreso: FilaCruda[];
  perfiles: FilaCruda[];
}> {
  return page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((ok, mal) => {
      const req = indexedDB.open("lectura_datos");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    const todo = (a: string) =>
      new Promise<Record<string, unknown>[]>((ok, mal) => {
        const r = db.transaction(a).objectStore(a).getAll();
        r.onsuccess = () => ok(r.result);
        r.onerror = () => mal(r.error);
      });
    const salida = {
      sesiones: await todo("sesiones"),
      respuestas: await todo("respuestas"),
      progreso: await todo("progreso_leccion"),
      perfiles: await todo("perfiles"),
    };
    db.close();
    return salida;
  });
}

/** Nada de lectura guardado: ni sesiones, ni respuestas, ni progreso. */
export async function nadaGuardado(page: Page, etiqueta = "") {
  const t = await tablasDeLectura(page);
  expect(t.sesiones, `${etiqueta}: sesiones`).toEqual([]);
  expect(t.respuestas, `${etiqueta}: respuestas`).toEqual([]);
  expect(t.progreso, `${etiqueta}: progreso`).toEqual([]);
}

/** El HTML de la página ya no tiene el texto del test. */
export async function textoFueraDelDom(page: Page) {
  await expect(page.getByTestId("renglon")).toHaveCount(0);
  await expect(page.getByTestId("texto-lector")).toHaveCount(0);
  const html = await page.content();
  for (const f of FRASES_DEL_TEXTO) expect(html, `«${f}» sigue en la página`).not.toContain(f);
}

/** La fecha como la muestra «Tu punto de partida»: «3 de enero de 2027», en la zona del navegador. */
export async function fechaComoSeMuestra(page: Page, iso: string): Promise<string> {
  return page.evaluate(
    (f) => new Date(f).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" }),
    iso,
  );
}
