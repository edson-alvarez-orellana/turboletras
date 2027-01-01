// @QA Bolt 021: ayudas de las pruebas E2E de «Encuentra tu renglón» (J-1.2) y «Dedo y lápiz»
// (J-1.3) (no es una prueba). Plan: docs/bolts/021-renglon-y-papel.md. Reutiliza las de los Bolts
// 015 a 020 (sobre todo e2e/ayudas-luciernaga.ts).
//
// Nombres de interfaz fijados para @Builder (texto exacto; los íconos van con aria-hidden):
//
// ENCUENTRA TU RENGLÓN (/leccion/u1-l2; se abre con u1-l1 completada)
// - EXPLICACIÓN: h2 «Encuentra tu renglón» (con el foco), un párrafo con «Sigue el punto hasta el
//   final del renglón» y los botones «Empezar» y «Salir». «Salir» abre un alertdialog con «¿Salir?»
//   y los botones «Salir» (vuelve a /inicio sin guardar) y «Seguir jugando» (cancela).
// - El texto es textos[intentos mod 3] de la lección (practica-1 a practica-3), con `intentos` de su
//   fila de progreso (0 sin fila), compuesto con la letra del perfil y salto 2 (como Luciérnaga). Las
//   rondas son rondasDeRenglon(renglones, 8, intentos + 1).
// - RONDA: arriba «Ronda N de 8»; el texto completo en data-testid="texto-lector" (renglones
//   data-testid="renglon", grupos data-testid="grupo", el actual con data-actual="true") y el punto
//   data-testid="punto" bajo el grupo actual. El punto recorre SOLO los grupos del renglón de la
//   ronda, solo, con tiemposDelTexto(grupos, renglones, 200) (el tiempo de cada grupo). Botones
//   «Pausa» y «Salir». Mientras corre el punto, el foco está en «Pausa»: al tocar «Empezar», al
//   pasar a la ronda siguiente y al tocar «Seguir» después de una pausa.
// - PREGUNTA: al pasar el último grupo del renglón, el contenedor del texto queda con
//   visibility: hidden; aparece el h3 «¿Con qué palabra empieza el renglón siguiente?» (con
//   tabIndex=-1, pero sin el foco) y 3 botones con las palabras, en el orden de `opciones`, de 44 px
//   o más; el foco va al PRIMER botón de palabra (criterio 2 de la historia 1).
// - AL ELEGIR: los 3 botones quedan deshabilitados, la elegida con aria-pressed="true"; un role=status
//   con «¡Bien! Empezaba con «X».» (acierto) o «Empezaba con «X».» (fallo), y el botón «Siguiente
//   ronda» (en la ronda 8, «Ver resultado») con el foco.
// - PAUSA («Pausa» o la pestaña oculta): detiene el punto o, si ya pregunta, el tiempo de respuesta;
//   role=status «En pausa» con el botón «Seguir». El tiempo de respuesta va desde que aparecen las
//   palabras hasta el toque, sin pausas.
// - RESULTADO: h2 «¡Lección completada!», «Acertaste N de 8», «Respondiste en X s en promedio» (una
//   cifra decimal con coma, «1,8 s») y «Continuar» (a /inicio). Al mostrarse se completa u1-l2 con
//   comprension null; si falla, role=alert «No pudimos guardar tu avance en este dispositivo. Igual
//   puedes verlo aquí.». No se guardan sesiones ni respuestas. Un doble toque en «Ver resultado»
//   completa una sola vez (intentos sube en 1).
//
// DEDO Y LÁPIZ (/leccion/u1-l3)
// - EXPLICACIÓN: h2 «Dedo y lápiz» (con el foco), un párrafo con «busca un libro o una revista en
//   papel», botones «Empezar» y «Salir» (cuadro «¿Salir?» con «Salir» y «Seguir practicando»).
// - CUENTA: role=progressbar «Tiempo de la práctica», «Quedan m:ss» (el tiempo restante redondeado
//   hacia arriba al segundo), botones «Pausa» (un solo botón cuyo texto pasa a «Seguir» y vuelve;
//   el foco va a él al empezar la cuenta y se queda en él), «Terminé antes» y «Salir». La
//   pestaña oculta pausa. Al llegar a 0 pasa sola a la pregunta y llama a navigator.vibrate(200) si
//   existe.
// - PREGUNTA: h2 «¿Cuántas líneas leíste?», campo de texto de la app (CampoTexto: <label> «Líneas
//   leídas» y <input type="text" inputmode="numeric">); debajo, en una fila, los botones «Una línea
//   menos» y «Una línea más» (de 44 × 44 px o más; de a 1, entre 0 y 300; vacío o inválido parte de
//   0), «Continuar» (inválido: role=alert «Escribe un número de 0 a 300» y no avanza) y «No llevé la
//   cuenta». Los espacios a los costados se ignoran (« 34 » vale 34); los de en medio no («3 4»).
//   Un doble toque en «Continuar» o «No llevé la cuenta» completa una sola vez.
// - RESULTADO: h2 «¡Lección completada!», «Leíste N líneas en 2 minutos con el dedo como guía.» (o
//   «en m:ss» con «Terminé antes»; «1 línea» en singular), o sin cuenta «Practicaste 2 minutos con el
//   dedo como guía.» / «Practicaste m:ss con el dedo como guía.»; siempre «Esa es la misma idea del
//   punto rojo: tu ojo va donde va tu dedo.» y «Continuar» (a /inicio). Se completa u1-l3 al
//   mostrarse (mismo aviso si falla). No se guardan las líneas.
import { expect, type Locator, type Page } from "@playwright/test";
import { buscarLeccion } from "../src/contenido/curso";
import {
  PPM_RONDA_RENGLON,
  RONDAS_RENGLON,
  type RondaRenglon,
  rondasDeRenglon,
} from "../src/curso/renglon";
import { agrupar } from "../src/motor/agrupar";
import { componerRenglones } from "../src/motor/renglones";
import { tiemposDelTexto } from "../src/motor/ritmo";
import type { Grupo, PreferenciaLetra, Renglon } from "../src/motor/tipos";
import { boton, grupoActual, textoLector } from "./ayudas-lectura";
import { type FilaCruda, main, mateoConUnidad0, tablas, texto } from "./ayudas-luciernaga";
import { accion } from "./ayudas-perfiles";
import { congelarReloj, MARGEN } from "./ayudas-resultados";
import { type FilaProgresoSembrada, nodo } from "./ayudas-ruta";

export const ID_RENGLON = "u1-l2";
export const ID_DEDO = "u1-l3";
export const TITULO_RENGLON = "Encuentra tu renglón";
export const TITULO_DEDO = "Dedo y lápiz";
export const COMPLETADA = "¡Lección completada!";
export const PREGUNTA_RENGLON = "¿Con qué palabra empieza el renglón siguiente?";
export const TEXTO_EXPLICACION_RENGLON = "Sigue el punto hasta el final del renglón";
export const TEXTO_EXPLICACION_DEDO = "busca un libro o una revista en papel";
export const PREGUNTA_LINEAS = "¿Cuántas líneas leíste?";
export const ERROR_LINEAS = "Escribe un número de 0 a 300";
export const MISMA_IDEA = "Esa es la misma idea del punto rojo: tu ojo va donde va tu dedo.";
export const NO_SE_GUARDO_AVANCE =
  "No pudimos guardar tu avance en este dispositivo. Igual puedes verlo aquí.";
export const EN_PAUSA = "En pausa";
export const DURACION_MS = 120_000;

/** Texto técnico que nunca debe verse. */
export const TECNICO =
  /undefined|null|NaN|Infinity|Error:|DOMException|QuotaExceeded|IndexedDB|IDB|Dexie|cuota_llena|en_curso|encuentra_renglon|dedo_y_lapiz|practica-\d|\[object/;

/** Los textos de «Encuentra tu renglón», en orden de intento (src/contenido/curso.json). */
export const LISTA_RENGLON = (() => {
  const l = buscarLeccion(ID_RENGLON)?.textos;
  if (!l || l.length === 0) throw new Error("u1-l2 no tiene textos en curso.json");
  return l;
})();

/** El texto que toca con esos intentos guardados (intentos mod 3, escrito aparte del código). */
export const textoRenglonCon = (intentos: number) =>
  LISTA_RENGLON[intentos % LISTA_RENGLON.length] as string;

export type DatosRenglon = {
  textoId: string;
  grupos: Grupo[];
  renglones: Renglon[];
  /** Milisegundos de cada grupo a 200 PPM. */
  tiempos: number[];
  rondas: RondaRenglon[];
};

/**
 * Lo que deben mostrar las rondas con esos intentos guardados y esa letra: el texto que toca, sus
 * renglones con salto 2, los tiempos a 200 PPM y las 8 rondas con la semilla intentos + 1.
 */
export function datosRenglon(intentos = 0, letra: PreferenciaLetra = "normal"): DatosRenglon {
  const textoId = textoRenglonCon(intentos);
  const grupos = agrupar(texto(textoId).parrafos, 2);
  const renglones = componerRenglones(grupos, 2, letra);
  const tiempos = tiemposDelTexto(grupos, renglones, PPM_RONDA_RENGLON);
  const entradas = renglones.map((r) => {
    const g = grupos[r.grupos[0] as number];
    if (!g) throw new Error("Renglón sin grupos");
    return { primeraPalabra: g.palabras[0] as string, parrafo: g.parrafo };
  });
  const rondas = rondasDeRenglon(entradas, RONDAS_RENGLON, intentos + 1);
  if (rondas.length !== RONDAS_RENGLON)
    throw new Error(`Control de la prueba: ${textoId} con letra ${letra} no da 8 rondas`);
  // Control: ninguna palabra se confunde con un botón de la pantalla.
  for (const r of rondas)
    for (const o of r.opciones)
      if (["Pausa", "Salir", "Seguir", "Siguiente ronda", "Ver resultado"].includes(o))
        throw new Error(`Control de la prueba: la palabra «${o}» es el nombre de un botón`);
  return { textoId, grupos, renglones, tiempos, rondas };
}

/** Lo que dura el recorrido del punto en la ronda n (desde 0). */
export function duracionRonda(d: DatosRenglon, n: number): number {
  const r = d.rondas[n] as RondaRenglon;
  return (d.renglones[r.renglon] as Renglon).grupos.reduce((s, g) => s + (d.tiempos[g] ?? 0), 0);
}

export const ronda = (d: DatosRenglon, n: number) => {
  const r = d.rondas[n];
  if (!r) throw new Error(`No hay ronda ${n + 1}`);
  return r;
};
export const correctaDe = (r: RondaRenglon) => r.opciones[r.correcta] as string;
/** La palabra que se elige: la correcta si `acierta`, si no la que sigue en las opciones. */
export const elegidaDe = (r: RondaRenglon, acierta: boolean) =>
  r.opciones[acierta ? r.correcta : (r.correcta + 1) % r.opciones.length] as string;

/** El promedio como lo muestra la pantalla: una cifra decimal y coma («1,8»). */
export const segundosConComa = (ms: number) => (ms / 1000).toFixed(1).replace(".", ",");

// ---------- Selectores comunes ----------

export const tituloRenglon = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TITULO_RENGLON, exact: true });
export const tituloDedo = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TITULO_DEDO, exact: true });
export const tituloCompletada = (page: Page) =>
  page.getByRole("heading", { level: 2, name: COMPLETADA, exact: true });
export const botonEmpezar = (page: Page) => boton(page, "Empezar");
/** «Salir» de la pantalla (no el del cuadro: usar con el cuadro cerrado). */
export const botonSalir = (page: Page) =>
  page.getByRole("button", { name: "Salir", exact: true }).first();
export const cuadroSalir = (page: Page) => page.getByRole("alertdialog");
export const confirmarSalir = (page: Page) =>
  cuadroSalir(page).getByRole("button", { name: "Salir", exact: true });
export const seguirJugando = (page: Page) =>
  cuadroSalir(page).getByRole("button", { name: "Seguir jugando", exact: true });
export const seguirPracticando = (page: Page) =>
  cuadroSalir(page).getByRole("button", { name: "Seguir practicando", exact: true });
export const botonPausa = (page: Page) => boton(page, "Pausa");
/** «Seguir» de la pausa (puede haber más de uno; usar con el cuadro de «Salir» cerrado). */
export const botonSeguir = (page: Page) =>
  page.getByRole("button", { name: "Seguir", exact: true }).first();
export const botonContinuar = (page: Page) => accion(page, /^Continuar$/);
export const alertaAvance = (page: Page) =>
  page.getByRole("alert").filter({ hasText: NO_SE_GUARDO_AVANCE });

export const textoDe = async (page: Page) => (await main(page).innerText()).replace(/\s+/g, " ");

// ---------- Selectores de «Encuentra tu renglón» ----------

export const rotuloRonda = (page: Page, n: number) =>
  main(page).getByText(`Ronda ${n} de 8`, { exact: true });
export const tituloPregunta = (page: Page) =>
  page.getByRole("heading", { level: 3, name: PREGUNTA_RENGLON, exact: true });
export const opcion = (page: Page, palabra: string) =>
  main(page).getByRole("button", { name: palabra, exact: true });
/** El primer botón de palabra de la ronda (el que recibe el foco al preguntar). */
export const primeraOpcion = (page: Page, r: RondaRenglon) => opcion(page, r.opciones[0] as string);
export const botonSiguienteRonda = (page: Page) => boton(page, "Siguiente ronda");
export const botonVerResultado = (page: Page) => boton(page, "Ver resultado");
export const botonTrasElegir = (page: Page, n: number) =>
  n === RONDAS_RENGLON - 1 ? botonVerResultado(page) : botonSiguienteRonda(page);
export const avisoPausa = (page: Page) => page.getByRole("status").filter({ hasText: EN_PAUSA });
export const mensajeRonda = (page: Page) =>
  page.getByRole("status").filter({ hasText: "Empezaba con" });
export const mensajeEsperado = (r: RondaRenglon, acierta: boolean) =>
  `${acierta ? "¡Bien! " : ""}Empezaba con «${correctaDe(r)}».`;

/** La visibilidad (CSS) del contenedor del texto. */
export const visibilidadDelTexto = (page: Page) =>
  textoLector(page).evaluate((e) => getComputedStyle(e).visibility);

/** Los nombres de los botones de `main` que son palabras de la ronda, en el orden del documento. */
export async function opcionesEnPantalla(page: Page, r: RondaRenglon): Promise<string[]> {
  const nombres = await main(page)
    .getByRole("button")
    .evaluateAll((bs) =>
      bs.map((b) =>
        (b.getAttribute("aria-label") ?? b.textContent ?? "").replace(/\s+/g, " ").trim(),
      ),
    );
  return nombres.filter((n) => r.opciones.includes(n));
}

// ---------- Selectores de «Dedo y lápiz» ----------

export const barraTiempo = (page: Page) =>
  page.getByRole("progressbar", { name: "Tiempo de la práctica", exact: true });
export const botonTermineAntes = (page: Page) => boton(page, "Terminé antes");
export const tituloLineas = (page: Page) =>
  page.getByRole("heading", { level: 2, name: PREGUNTA_LINEAS, exact: true });
export const campoLineas = (page: Page) =>
  page.getByRole("textbox", { name: "Líneas leídas", exact: true });
/** El <label> visible del campo (CampoTexto). */
export const etiquetaLineas = (page: Page) =>
  main(page)
    .locator("label")
    .filter({ hasText: /^Líneas leídas$/ });
export const botonMenos = (page: Page) => boton(page, "Una línea menos");
export const botonMas = (page: Page) => boton(page, "Una línea más");
export const botonContinuarLineas = (page: Page) => boton(page, "Continuar");
export const botonSinCuenta = (page: Page) => boton(page, "No llevé la cuenta");
export const alertaLineas = (page: Page) =>
  page.getByRole("alert").filter({ hasText: ERROR_LINEAS });

/** «Quedan m:ss» en la pantalla. */
export async function verQuedan(page: Page, mss: string) {
  await expect(main(page)).toContainText(
    new RegExp(`Quedan\\s*${mss.replace(":", "\\s*:\\s*")}(?!\\d)`),
  );
}

// ---------- Llegar ----------

/**
 * Siembra a Mateo con la Unidad 0 y Luciérnaga hechas (y las filas `extra`), aplica `cambios` al
 * perfil y entra a la ruta. Devuelve su id.
 */
export async function mateoConLuciernaga(
  page: Page,
  extra: FilaProgresoSembrada[] = [],
  cambios?: Record<string, unknown>,
): Promise<string> {
  return mateoConUnidad0(page, [{ leccion_id: "u1-l1", mejor_comprension: 80 }, ...extra], cambios);
}

export async function esperarExplicacionRenglon(page: Page) {
  await expect(page).toHaveURL(/\/leccion\/u1-l2$/);
  await expect(tituloRenglon(page)).toBeVisible();
  await expect(botonEmpezar(page)).toBeVisible();
}

export async function esperarExplicacionDedo(page: Page) {
  await expect(page).toHaveURL(/\/leccion\/u1-l3$/);
  await expect(tituloDedo(page)).toBeVisible();
  await expect(botonEmpezar(page)).toBeVisible();
}

/**
 * Reloj instalado, Mateo con Luciérnaga hecha (más `extra`) y la explicación de «Encuentra tu
 * renglón» abierta, con el reloj detenido.
 */
export async function prepararRenglon(
  page: Page,
  opciones: {
    extra?: FilaProgresoSembrada[];
    cambios?: Record<string, unknown>;
    estado?: "actual" | "hecha";
  } = {},
): Promise<string> {
  await page.clock.install();
  const id = await mateoConLuciernaga(page, opciones.extra ?? [], opciones.cambios);
  await nodo(page, TITULO_RENGLON, opciones.estado ?? "actual").click();
  await esperarExplicacionRenglon(page);
  await congelarReloj(page);
  return id;
}

/** Igual para «Dedo y lápiz» (con «Encuentra tu renglón» también hecha). */
export async function prepararDedo(
  page: Page,
  opciones: { extra?: FilaProgresoSembrada[]; estado?: "actual" | "hecha" } = {},
): Promise<string> {
  await page.clock.install();
  const id = await mateoConLuciernaga(page, [
    { leccion_id: ID_RENGLON, mejor_comprension: null },
    ...(opciones.extra ?? []),
  ]);
  await nodo(page, TITULO_DEDO, opciones.estado ?? "actual").click();
  await esperarExplicacionDedo(page);
  await congelarReloj(page);
  return id;
}

// ---------- Jugar «Encuentra tu renglón» (con el reloj detenido) ----------

/** «Empezar» y espera la ronda 1 con el texto y el punto. */
export async function empezarRenglon(page: Page) {
  await botonEmpezar(page).click();
  await expect(rotuloRonda(page, 1)).toBeVisible();
  await expect(textoLector(page)).toBeVisible();
  await expect(page.getByTestId("punto")).toBeVisible();
  await expect(botonPausa(page)).toBeFocused();
}

/** El grupo actual (índice en el texto) según el DOM. */
export const indiceActual = async (page: Page) => (await grupoActual(page)).indice;

/**
 * Con la ronda n recién empezada: comprueba que el punto empieza en el primer grupo del renglón y
 * recorre sus grupos uno a uno, cada uno con su tiempo (± MARGEN), y que al pasar el último aparece
 * la pregunta. Avanza de a 1 ms cerca de cada cambio, así el reloj queda justo en el momento en que
 * aparecen las palabras.
 */
export async function recorrerRonda(page: Page, d: DatosRenglon, n: number) {
  const r = ronda(d, n);
  const gs = (d.renglones[r.renglon] as Renglon).grupos;
  await expect(rotuloRonda(page, n + 1)).toBeVisible();
  await expect
    .poll(() => indiceActual(page), { message: `ronda ${n + 1}: primer grupo` })
    .toBe(gs[0]);
  for (const [j, g] of gs.entries()) {
    const t = d.tiempos[g] ?? 0;
    const ultimo = j === gs.length - 1;
    const etiqueta = `ronda ${n + 1}, grupo ${g}`;
    const antes = Math.max(0, Math.floor(t - MARGEN));
    if (antes > 0) await page.clock.runFor(antes);
    expect(await indiceActual(page), `${etiqueta}: todavía no debía cambiar`).toBe(g);
    expect(await tituloPregunta(page).isVisible(), `${etiqueta}: preguntó antes de tiempo`).toBe(
      false,
    );
    let corrido = antes;
    let cambio = false;
    const limite = Math.ceil(t + MARGEN);
    while (corrido < limite) {
      await page.clock.runFor(1);
      corrido++;
      cambio = ultimo ? await tituloPregunta(page).isVisible() : (await indiceActual(page)) !== g;
      if (cambio) break;
    }
    expect(cambio, `${etiqueta}: debía cambiar a los ${Math.round(t)} ms`).toBe(true);
    if (!ultimo)
      expect(await indiceActual(page), `${etiqueta}: el punto sigue en el mismo renglón`).toBe(
        gs[j + 1],
      );
  }
  await expect(tituloPregunta(page)).toBeVisible();
  await expect(
    primeraOpcion(page, r),
    `ronda ${n + 1}: el foco en la primera palabra`,
  ).toBeFocused();
}

/**
 * Con la pregunta ya a la vista (el reloj justo donde aparecieron las palabras): deja correr `ms`,
 * elige y comprueba la respuesta (botones deshabilitados, la elegida marcada, el mensaje y el foco
 * en «Siguiente ronda» o «Ver resultado»).
 */
export async function responderRonda(
  page: Page,
  d: DatosRenglon,
  n: number,
  acierta: boolean,
  ms: number,
) {
  const r = ronda(d, n);
  if (ms > 0) await page.clock.runFor(ms);
  const elegida = elegidaDe(r, acierta);
  await opcion(page, elegida).click();
  await verRespuesta(page, d, n, acierta);
}

/** Lo que se ve después de elegir en la ronda n. */
export async function verRespuesta(page: Page, d: DatosRenglon, n: number, acierta: boolean) {
  const r = ronda(d, n);
  const elegida = elegidaDe(r, acierta);
  for (const o of r.opciones) await expect(opcion(page, o)).toBeDisabled();
  await expect(opcion(page, elegida)).toHaveAttribute("aria-pressed", "true");
  for (const o of r.opciones)
    if (o !== elegida) await expect(opcion(page, o)).not.toHaveAttribute("aria-pressed", "true");
  await expect(mensajeRonda(page)).toContainText(mensajeEsperado(r, acierta));
  if (!acierta) await expect(mensajeRonda(page)).not.toContainText("¡Bien!");
  await expect(botonTrasElegir(page, n)).toBeVisible();
  await expect(botonTrasElegir(page, n)).toBeFocused();
}

export type Jugada = { acierta: boolean; ms: number };

/** Desde la ronda `desde` recién empezada: juega hasta la 8 y abre el resultado. */
export async function jugarRenglon(page: Page, d: DatosRenglon, jugadas: Jugada[], desde = 0) {
  for (let n = desde; n < RONDAS_RENGLON; n++) {
    const j = jugadas[n] ?? { acierta: true, ms: 1_000 };
    await recorrerRonda(page, d, n);
    await responderRonda(page, d, n, j.acierta, j.ms);
    await botonTrasElegir(page, n).click();
  }
  await expect(tituloCompletada(page)).toBeVisible();
}

/** El resultado dice los aciertos y el promedio de esas jugadas. */
export async function verResultadoRenglon(page: Page, jugadas: Jugada[]) {
  const aciertos = jugadas.filter((j) => j.acierta).length;
  const promedio = jugadas.reduce((s, j) => s + j.ms, 0) / jugadas.length;
  const m = main(page);
  await expect(m).toContainText(new RegExp(`Acertaste\\s*${aciertos}\\s*de\\s*8`));
  await expect(m).toContainText(
    new RegExp(`Respondiste en\\s*${segundosConComa(promedio)}\\s*s en promedio`),
  );
}

// ---------- «Dedo y lápiz» ----------

/** «Empezar» y espera la cuenta en 2:00. */
export async function empezarDedo(page: Page) {
  await botonEmpezar(page).click();
  await expect(barraTiempo(page)).toBeVisible();
  await verQuedan(page, "2:00");
  await expect(botonPausa(page)).toBeVisible();
  await expect(botonPausa(page)).toBeFocused();
  await expect(botonTermineAntes(page)).toBeVisible();
}

/** Deja correr los 2 minutos (y un poco más) y espera la pregunta. */
export async function cuentaCompleta(page: Page, yaCorrido = 0) {
  await page.clock.runFor(DURACION_MS - yaCorrido + 1_000);
  await expect(tituloLineas(page)).toBeVisible();
}

/** Escribe las líneas (reemplazando lo que haya) y toca «Continuar». */
export async function anotarLineas(page: Page, valor: string) {
  await campoLineas(page).fill(valor);
  await botonContinuarLineas(page).click();
}

/** Reemplaza `navigator.vibrate` por uno que anota las llamadas en window.__vibraciones. */
export async function anotarVibraciones(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __vibraciones: unknown[] };
    w.__vibraciones = [];
    Object.defineProperty(Navigator.prototype, "vibrate", {
      configurable: true,
      writable: true,
      value: (patron: unknown) => {
        w.__vibraciones.push(patron);
        return true;
      },
    });
  });
}
export const vibraciones = (page: Page) =>
  page.evaluate(() => (window as unknown as { __vibraciones?: unknown[] }).__vibraciones ?? []);

/** Un equipo sin vibración: `navigator.vibrate` no existe. */
export async function sinVibracion(page: Page) {
  await page.addInitScript(() => {
    delete (Navigator.prototype as unknown as { vibrate?: unknown }).vibrate;
  });
}

// ---------- Datos ----------

export async function filaDe(page: Page, leccionId: string): Promise<FilaCruda | undefined> {
  return (await tablas(page)).progreso.find((p) => p.leccion_id === leccionId);
}

/**
 * El perfil no cambia salvo lo que dejan los premios (la actividad del día y, desde el lote C, la XP
 * y la racha del Bolt 023 y la meta del día del Bolt 024), y no hay sesiones ni respuestas. Los
 * resultados de los juegos (Bolt 024) se revisan en e2e/meta-diaria.spec.ts.
 */
export function sinNadaMas(
  antes: Awaited<ReturnType<typeof tablas>>,
  despues: Awaited<ReturnType<typeof tablas>>,
) {
  const DE_PREMIOS = [
    "ultima_actividad",
    "xp_total",
    "racha_actual",
    "racha_maxima",
    "gracia_usada_semana",
    "meta_cumplida_dia",
  ];
  const sinPremios = (p: FilaCruda) =>
    Object.fromEntries(Object.entries(p).filter(([k]) => !DE_PREMIOS.includes(k)));
  const pa = sinPremios((antes.perfiles[0] ?? {}) as FilaCruda);
  const pd = sinPremios((despues.perfiles[0] ?? {}) as FilaCruda);
  expect(Object.keys(pd).sort()).toEqual(Object.keys(pa).sort());
  expect(pd).toEqual(pa);
  expect(despues.sesiones).toEqual(antes.sesiones);
  expect(despues.respuestas).toEqual(antes.respuestas);
}

/**
 * Las claves de una fila de progreso: las de siempre, sin campos nuevos (las líneas y los aciertos
 * no van en la lección: desde el Bolt 024 van en la tabla resultados_juego).
 */
export const CLAVES_PROGRESO = [
  "completada_en",
  "estado",
  "intentos",
  "leccion_id",
  "mejor_comprension",
  "perfil_id",
];

/** Contraste entre el color del texto y el fondo que tiene detrás (WCAG). */
export async function contraste(l: Locator) {
  return l.evaluate((el) => {
    const rgba = (c: string) => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m?.[1]) return [0, 0, 0, 0];
      const v = m[1]
        .split(/[ ,/]+/)
        .filter(Boolean)
        .map(Number);
      return [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0, v[3] ?? 1];
    };
    let fondo = [0, 0, 0, 0];
    for (let e: Element | null = el; e; e = e.parentElement) {
      const c = rgba(getComputedStyle(e).backgroundColor);
      if ((c[3] ?? 0) > 0.5) {
        fondo = c;
        break;
      }
    }
    if ((fondo[3] ?? 0) === 0) fondo = rgba(getComputedStyle(document.body).backgroundColor);
    const color = rgba(getComputedStyle(el).color);
    const lum = (c: number[]) => {
      const [r, g, b] = c.slice(0, 3).map((x) => {
        const s = x / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
    };
    const [a, b] = [lum(color), lum(fondo)].sort((x, y) => y - x);
    return ((a ?? 0) + 0.05) / ((b ?? 0) + 0.05);
  });
}
