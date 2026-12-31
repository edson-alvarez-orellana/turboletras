// @QA Bolt 020: ayudas de las pruebas E2E de «Luciérnaga» (J-1.1) y la nota mínima (no es una
// prueba). Plan: docs/bolts/020-luciernaga-y-nota-minima.md. Reutiliza las de los Bolts 015 a 019.
//
// Nombres de interfaz fijados para @Builder (texto exacto; los íconos van con aria-hidden):
// - /leccion/u1-l1 abre la EXPLICACIÓN: h2 «Luciérnaga» (con el foco), Safy, un texto con «Toca
//   Siguiente» y la línea «Vas a leer: <título del texto>»; botones «Empezar a leer» y «Salir».
//   El texto que toca es textos[intentos mod 3] de la lección (practica-1, practica-2, practica-3),
//   con `intentos` el de su fila de progreso (0 si no hay fila).
// - LECTURA: el título del texto arriba; el texto en data-testid="texto-lector", en renglones fijos
//   (data-testid="renglon", según el tamaño de letra del perfil), con grupos de salto 2
//   (data-testid="grupo", el actual con data-actual="true") y el punto (data-testid="punto").
//   Barra role="progressbar" con nombre «Progreso de la lectura» (aria-valuenow desde 1,
//   aria-valuemax el total, aria-valuetext «N de total»). Botones «Salir», «Pausa» y «Siguiente»;
//   en el último grupo «Siguiente» se llama «Terminé». No hay «Atrás» ni cronómetro a la vista.
//   Espacio y la flecha derecha avanzan (fuera de un control), y tocar el texto también.
// - PAUSA («Pausa» o pasar a segundo plano): role="status" con «Lectura en pausa», el texto tapado y
//   el botón «Seguir leyendo». En pausa nada avanza; Espacio sigue. El tiempo no corre en pausa.
// - «Salir» abre un alertdialog con «¿Salir?» y los botones «Salir» (confirma: vuelve a /inicio sin
//   guardar) y «Seguir leyendo» (cancela). Con el cuadro abierto el tiempo no corre.
// - Al pasar el último grupo van las 5 preguntas (componente del Bolt 016: «Pregunta N de 5»...).
// - RESULTADO aprobado: h2 «¡Lección completada!», «Comprensión N de 5», «PPM efectiva X»,
//   «Velocidad Y PPM», «Tiempo m:ss» (modo manual, enteros) y, si hay regularidad, debajo, «Tu
//   ritmo fue parejo.» / «Tu ritmo fue algo irregular.» / «Tu ritmo fue irregular.». Botón
//   «Continuar» (a /inicio).
// - RESULTADO no aprobado: h2 «Esta vez no llegaste», los mismos números, «Necesitas 3 de 5 para
//   completar la lección. Vamos con otro texto.» (si no fue fiable, la nota de no fiable del Bolt 016
//   más «Vamos con otro texto.»). Desde el segundo intento fallido, además «Lee un poco más despacio:
//   aquí la velocidad no suma, entender sí.». Botones «Intentar otra vez» (vuelve a la explicación
//   con el texto siguiente) y «Volver a la ruta».
// - Si guardar falla: role="alert" con «No pudimos guardar tu resultado en este dispositivo. Igual
//   puedes verlo aquí.» y el resultado igual a la vista.
// - La sesión: texto_id del texto leído, leccion_id "u1-l1", modo "manual", con_guia true,
//   tamano_salto 2, es_test false, ppm_configurada null y palabras_por_grupo_media un número.
import { expect, type Page } from "@playwright/test";
import { buscarLeccion } from "../src/contenido/curso";
import { TEXTOS, type TextoCurso } from "../src/contenido/textos";
import { agrupar } from "../src/motor/agrupar";
import { calcularResultado } from "../src/motor/resultado";
import { actualizarPerfil } from "./ayudas-importar";
import {
  boton,
  botonEmpezar,
  botonPausa,
  botonSiguiente,
  esperarIndice,
  grupoActual,
  punto,
  textoLector,
} from "./ayudas-lectura";
import { accion, sembrarPerfiles } from "./ayudas-perfiles";
import {
  esperarRuta,
  type FilaProgresoSembrada,
  idSembrado,
  nodo,
  sembrarProgreso,
} from "./ayudas-ruta";

export const ID_LUCIERNAGA = "u1-l1";
export const TITULO_LUCIERNAGA = "Luciérnaga";
export const COMPLETADA = "¡Lección completada!";
export const NO_LLEGASTE = "Esta vez no llegaste";
export const NECESITAS = "Necesitas 3 de 5 para completar la lección. Vamos con otro texto.";
export const OTRO_TEXTO = "Vamos con otro texto.";
export const AYUDA = "Lee un poco más despacio: aquí la velocidad no suma, entender sí.";
export const NO_SE_GUARDO =
  "No pudimos guardar tu resultado en este dispositivo. Igual puedes verlo aquí.";
export const EN_PAUSA = "Lectura en pausa";
export const RITMO = {
  parejo: "Tu ritmo fue parejo.",
  algo_irregular: "Tu ritmo fue algo irregular.",
  irregular: "Tu ritmo fue irregular.",
} as const;
export type Ritmo = keyof typeof RITMO;

/** Los textos de la lección, en orden de intento (src/contenido/curso.json). */
export const LISTA = (() => {
  const l = buscarLeccion(ID_LUCIERNAGA)?.textos;
  if (!l || l.length === 0) throw new Error("u1-l1 no tiene textos en curso.json");
  return l;
})();

export function texto(id: string): TextoCurso {
  const t = TEXTOS.find((x) => x.id === id);
  if (!t) throw new Error(`Falta el texto ${id} en textos.json`);
  return t;
}
/** El texto que toca con esos intentos guardados (intentos mod 3, escrito aparte del código). */
export const textoConIntentos = (intentos: number) =>
  texto(LISTA[intentos % LISTA.length] as string);

/** Lo que el motor dice del texto con salto 2: grupos, pesos y palabras. */
export function datosDe(id: string) {
  const t = texto(id);
  const grupos = agrupar(t.parrafos, 2);
  return {
    texto: t,
    grupos: grupos.map((g) => g.texto),
    pesos: grupos.map((g) => g.peso),
    palabras: grupos.reduce((s, g) => s + g.palabras.length, 0),
  };
}

// ---------- Selectores ----------

export const main = (page: Page) => page.getByRole("main");
export const tituloLuciernaga = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TITULO_LUCIERNAGA, exact: true });
export const tituloCompletada = (page: Page) =>
  page.getByRole("heading", { level: 2, name: COMPLETADA, exact: true });
export const tituloNoLlegaste = (page: Page) =>
  page.getByRole("heading", { level: 2, name: NO_LLEGASTE, exact: true });
export const botonTermine = (page: Page) => boton(page, "Terminé");
/** «Salir» de la pantalla (no el del cuadro de confirmación: usar con el cuadro cerrado). */
export const botonSalir = (page: Page) =>
  page.getByRole("button", { name: "Salir", exact: true }).first();
export const cuadroSalir = (page: Page) => page.getByRole("alertdialog");
export const confirmarSalir = (page: Page) =>
  cuadroSalir(page).getByRole("button", { name: "Salir", exact: true });
export const seguirEnElCuadro = (page: Page) =>
  cuadroSalir(page).getByRole("button", { name: "Seguir leyendo", exact: true });
/** «Seguir leyendo» de la pausa (puede haber más de uno; usar con el cuadro de «Salir» cerrado). */
export const botonSeguirPausa = (page: Page) =>
  page.getByRole("button", { name: "Seguir leyendo", exact: true }).first();
export const avisoPausa = (page: Page) => page.getByRole("status").filter({ hasText: EN_PAUSA });
export const barraProgreso = (page: Page) =>
  page.getByRole("progressbar", { name: "Progreso de la lectura", exact: true });
export const botonIntentar = (page: Page) => accion(page, "Intentar otra vez");
export const botonVolverRuta = (page: Page) => accion(page, "Volver a la ruta");
export const botonContinuar = (page: Page) => accion(page, "Continuar");
export const alertaGuardar = (page: Page) =>
  page.getByRole("alert").filter({ hasText: NO_SE_GUARDO });
export const lineaRitmo = (page: Page) => main(page).getByText(/Tu ritmo fue/);

export const textoDe = async (page: Page) => (await main(page).innerText()).replace(/\s+/g, " ");

// ---------- Llegar ----------

const UNIDAD_0 = ["u0-l1", "u0-l2", "u0-l3"];

/**
 * Siembra a Mateo con la Unidad 0 completa (y las filas `extra`, por ejemplo la de Luciérnaga),
 * aplica `cambios` al perfil y entra a la ruta. Devuelve su id.
 */
export async function mateoConUnidad0(
  page: Page,
  extra: FilaProgresoSembrada[] = [],
  cambios?: Record<string, unknown>,
): Promise<string> {
  await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
  const id = idSembrado("Mateo", 0);
  await sembrarProgreso(page, id, [
    ...UNIDAD_0.map((leccion_id) => ({ leccion_id, mejor_comprension: null })),
    ...extra,
  ]);
  if (cambios) await actualizarPerfil(page, id, cambios);
  await page.goto("/");
  await esperarRuta(page);
  return id;
}

/** Está en la explicación de Luciérnaga; si se da, con ese texto anunciado. */
export async function esperarExplicacion(page: Page, textoId?: string) {
  await expect(page).toHaveURL(/\/leccion\/u1-l1$/);
  await expect(tituloLuciernaga(page)).toBeVisible();
  await expect(botonEmpezar(page)).toBeVisible();
  if (textoId)
    await expect(main(page)).toContainText(
      new RegExp(`Vas a leer:\\s*${escapar(texto(textoId).titulo)}`),
    );
}

/** Desde la ruta: toca Luciérnaga (actual o hecha) y espera la explicación. */
export async function abrirLuciernaga(
  page: Page,
  estado: "actual" | "hecha" = "actual",
  textoId?: string,
) {
  await nodo(page, TITULO_LUCIERNAGA, estado).click();
  await esperarExplicacion(page, textoId);
}

/** «Empezar a leer» y espera el texto con el punto. */
export async function empezar(page: Page) {
  await botonEmpezar(page).click();
  await expect(textoLector(page)).toBeVisible();
  await expect(punto(page)).toBeVisible();
  await expect(page.getByTestId("grupo").first()).toBeVisible();
}

/** Cuántos grupos tiene el texto en pantalla. */
export async function totalDeGrupos(page: Page): Promise<number> {
  const a = await grupoActual(page);
  if (a.total <= 1) throw new Error("El texto no tiene grupos");
  return a.total;
}

/** Con el reloj detenido: avanza sin que corra el tiempo hasta el último grupo. */
export async function irAlUltimo(page: Page) {
  const total = await totalDeGrupos(page);
  for (let i = (await grupoActual(page)).indice; i < total - 1; i++)
    await botonSiguiente(page).click();
  await esperarIndice(page, total - 1);
  await expect(botonTermine(page)).toBeVisible();
}

/**
 * Con el reloj simulado ya detenido (congelarReloj): empieza, llega al último grupo sin que corra el
 * tiempo, deja correr `ms` y toca «Terminé». El tiempo activo queda en `ms` y no hay regularidad
 * (todos los intervalos menos uno son 0). Termina en la pregunta 1.
 */
export async function leerEn(page: Page, ms: number) {
  await empezar(page);
  await irAlUltimo(page);
  if (ms > 0) await page.clock.runFor(ms);
  await botonTermine(page).click();
  await expect(page.getByText("Pregunta 1 de 5", { exact: true })).toBeVisible();
}

/**
 * Con el reloj detenido: lee el texto `textoId` tocando «Siguiente» a un ritmo dado. En el grupo i
 * espera `msPorPeso × peso_i × factor(i)` (redondeado; al menos 1 ms si el peso no es 0) y avanza.
 * Devuelve el tiempo activo total. Termina en la pregunta 1.
 */
export async function leerConRitmo(
  page: Page,
  textoId: string,
  factor: (i: number) => number,
  msPorPeso = 300,
): Promise<number> {
  const d = datosDe(textoId);
  await empezar(page);
  expect(await totalDeGrupos(page), "los grupos en pantalla son los del motor").toBe(
    d.grupos.length,
  );
  let total = 0;
  for (let i = 0; i < d.grupos.length; i++) {
    const peso = d.pesos[i] ?? 0;
    const ms = peso > 0 ? Math.max(1, Math.round(msPorPeso * peso * factor(i))) : 0;
    if (ms > 0) await page.clock.runFor(ms);
    total += ms;
    if (i < d.grupos.length - 1) await botonSiguiente(page).click();
    else await botonTermine(page).click();
  }
  await expect(page.getByText("Pregunta 1 de 5", { exact: true })).toBeVisible();
  return total;
}

/** Factores de ritmo: parejo (1), algo irregular (0,6 y 1,4 alternados), irregular (0,25 y 1,75). */
export const FACTORES: Record<Ritmo, (i: number) => number> = {
  parejo: () => 1,
  algo_irregular: (i) => (i % 2 === 0 ? 0.6 : 1.4),
  irregular: (i) => (i % 2 === 0 ? 0.25 : 1.75),
};

// ---------- Preguntas y resultado ----------

/** La opción que se elige en la pregunta i: la correcta si `acierta`, si no la siguiente. */
export function elegidaEn(textoId: string, i: number, acierta: boolean): number {
  const p = texto(textoId).preguntas[i];
  if (!p) throw new Error(`Falta la pregunta ${i + 1} de ${textoId}`);
  return acierta ? p.correcta : (p.correcta + 1) % p.opciones.length;
}

/** Responde la pregunta i del texto (ya en pantalla) y toca «Continuar». */
export async function responderUna(page: Page, textoId: string, i: number, acierta: boolean) {
  const p = texto(textoId).preguntas[i];
  if (!p) throw new Error(`Falta la pregunta ${i + 1} de ${textoId}`);
  await expect(page.getByText(`Pregunta ${i + 1} de 5`, { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: p.enunciado, exact: true })).toBeVisible();
  await boton(page, p.opciones[elegidaEn(textoId, i, acierta)] as string).click();
  await boton(page, "Continuar").click();
}

/**
 * Desde la pregunta 1: responde las cinco del texto según `aciertos`. Termina en el resultado:
 * «¡Lección completada!», «Esta vez no llegaste» o, si es la última lección de una unidad aprobada
 * por primera vez, «¡Terminaste la Unidad N!» (Bolt 022). Qué título toca lo comprueba cada prueba.
 */
export async function responder(page: Page, textoId: string, aciertos: boolean[]) {
  for (let i = 0; i < texto(textoId).preguntas.length; i++)
    await responderUna(page, textoId, i, aciertos[i] ?? false);
  const finDeUnidad = page.getByRole("heading", { level: 2, name: /^¡Terminaste la Unidad \d+!$/ });
  await expect(tituloCompletada(page).or(tituloNoLlegaste(page)).or(finDeUnidad)).toBeVisible();
}

export const aciertosDe = (n: number) => [0, 1, 2, 3, 4].map((i) => i < n);

/** Lo que calcula el motor para ese texto en modo manual. */
export function esperado(textoId: string, tiempoMs: number, aciertos: number) {
  return calcularResultado({
    modo: "manual",
    palabras: datosDe(textoId).palabras,
    tiempoMs,
    aciertos,
    preguntas: 5,
  });
}

const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const patron = (...partes: string[]) => new RegExp(partes.join("\\s*"));
const entero = (n: number) => `${n}(?![\\d.,])`;

/** Comprueba los números del resultado (comprensión, PPM efectiva, velocidad y tiempo). */
export async function verNumeros(page: Page, textoId: string, tiempoMs: number, aciertos: number) {
  const r = esperado(textoId, tiempoMs, aciertos);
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
  const t = await textoDe(page);
  if (/PPM|palabras por minuto/i.test(t))
    expect(t, `${etiqueta}: velocidad sin comprensión`).toMatch(/Comprensión/);
}

/** La línea del ritmo va DESPUÉS de la comprensión y de la velocidad en el documento. */
export async function ritmoDebajoDeLosNumeros(page: Page): Promise<boolean> {
  return main(page).evaluate((m) => {
    const buscar = (re: RegExp) => {
      const caminante = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
      for (let n = caminante.nextNode(); n; n = caminante.nextNode())
        if (re.test(n.textContent ?? "")) return n;
      return null;
    };
    const ritmo = buscar(/Tu ritmo fue/);
    const comp = buscar(/Comprensión/);
    const vel = buscar(/Velocidad/);
    if (!ritmo || !comp || !vel) return false;
    const despues = (a: Node, b: Node) =>
      !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    return despues(comp, ritmo) && despues(vel, ritmo);
  });
}

// ---------- Datos ----------

export type FilaCruda = Record<string, unknown>;

export async function tablas(page: Page): Promise<{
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

/** La fila de progreso de Luciérnaga (o undefined). */
export async function filaLuciernaga(page: Page): Promise<FilaCruda | undefined> {
  return (await tablas(page)).progreso.find((p) => p.leccion_id === ID_LUCIERNAGA);
}

/** Las sesiones de Luciérnaga, en el orden en que se guardaron (por creado_en). */
export async function sesionesLuciernaga(page: Page): Promise<FilaCruda[]> {
  return (await tablas(page)).sesiones
    .filter((s) => s.leccion_id === ID_LUCIERNAGA)
    .sort((a, b) => String(a.creado_en).localeCompare(String(b.creado_en)));
}

export { actualizarPerfil, botonPausa };
