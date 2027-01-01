// @QA Bolt 019: ayudas de las pruebas E2E de «Detective de hábitos» (u0-l2) y «Mi meta» (u0-l3)
// (no es una prueba). Plan: docs/bolts/019-habitos-y-meta.md.
//
// Nombres de interfaz fijados para @Builder (texto exacto; los íconos van con aria-hidden):
// DETECTIVE DE HÁBITOS (/leccion/u0-l2)
// - EXPLICACIÓN: h2 «Detective de hábitos» (con el foco), Safy y el texto «No hay respuestas buenas
//   ni malas: responde cómo lees de verdad». Botones «Empezar» y «Salir».
// - PREGUNTA: el texto «Pregunta N de 9» y el enunciado como encabezado, que recibe el foco en cada
//   pregunta. Las tres respuestas son BOTONES con el nombre exacto «Casi nunca», «A veces» y
//   «Seguido», en ese orden; tocar una pasa a la siguiente pregunta (sin «Continuar»). Desde la
//   pregunta 2 hay un botón «Atrás» que vuelve a la anterior; ahí la respuesta que se había elegido
//   se ve marcada con aria-pressed="true" (las otras con "false" o sin el atributo) y se puede
//   elegir otra. No hay respuestas buenas ni malas: ningún verde ni ámbar de acierto o «Casi»
//   (tokens --ok, --ok-bg, --near y --near-bg) en ninguna pantalla del cuestionario.
// - «Salir» (en la explicación o en cualquier pregunta) abre el CuadroConfirmacion (alertdialog) con
//   «¿Salir?» y «Tus respuestas no se guardan», el botón «Salir» (confirma) y «Seguir respondiendo»
//   (cancela, con el foco inicial; Escape también cancela). Confirmar vuelve a /inicio sin completar.
// - RESULTADO: h2 «Tus dos hábitos para trabajar» (con el foco), cada hábito con su frase exacta de
//   HABITOS y «Unidad N», en el orden de perfilDeHabitos. Si la lista sale vacía, en lugar de ese
//   título va el mensaje de felicitación de docs/contenido.md, sección 5. Un botón «Continuar» que
//   completa u0-l2 (completarLeccion con comprension null) y lleva a /inicio. El resultado NO se
//   guarda (decisión 1): ni campos nuevos en el perfil ni sesiones ni respuestas. Si completar
//   falla, role="alert" con un mensaje claro y sin texto técnico; no navega.
// - Con la lección hecha, el nodo «Detective de hábitos, hecha» abre de nuevo la explicación.
// MI META (/leccion/u0-l3)
// - h2 «Mi meta» (con el foco) y tres grupos de RADIOS nativos (fieldset con legend, o radiogroup)
//   con nombre «Género», «Minutos por día» y «Tamaño de letra». Opciones, en este orden:
//   «Misterio», «Aventura», «Ciencia ficción», «Mezclar»; «5 minutos», «10 minutos», «15 minutos»,
//   «20 minutos»; «Pequeña», «Normal», «Grande». Al abrir se ven marcados los valores del perfil.
//   Con el teclado: Tab entra a cada grupo y las flechas cambian la opción.
// - Vista previa: data-testid="vista-previa-letra", UN renglón de ejemplo de como máximo 40, 32 o
//   26 caracteres según la letra elegida (pequeña > normal > grande en caracteres) y, como en el
//   lector, letra más grande cuanto menos caracteres (su font-size crece de pequeña a grande).
// - Botón «Guardar»: actualizarPreferencias y luego completarLeccion(u0-l3) y lleva a /inicio con la
//   Unidad 0 completa (las tres «hecha», ninguna «actual»). Dos toques seguidos guardan una sola vez.
//   Si falla, role="alert" con un mensaje claro sin texto técnico; no completa ni navega.
// - «Volver a la ruta» sale a /inicio sin guardar nada.
// - Con la lección hecha, se abre igual, con los valores guardados, y «Guardar» guarda el cambio
//   (la lección sigue hecha y su completada_en no cambia).
// - Después de guardar, «Probar el lector» y el test de lectura empiezan con el tamaño guardado (sin
//   recargar: el perfil activo en memoria también se actualiza).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import type { Habito, PreguntaHabito } from "../src/contenido/habitos";
import { actualizarPerfil } from "./ayudas-importar";
import { grupoControl, opcion } from "./ayudas-lector";
import { boton } from "./ayudas-lectura";
import { sembrarPerfiles } from "./ayudas-perfiles";
import {
  conUnidad1,
  esperarRuta,
  idSembrado,
  nodo,
  nodosEnOrden,
  sembrarProgreso,
} from "./ayudas-ruta";

type Cuestionario = {
  habitos: { habito: Habito; frase: string; unidad: number }[];
  preguntas: PreguntaHabito[];
};
let cache: Cuestionario | null = null;
/**
 * El contenido del cuestionario (src/contenido/habitos.json, lo mismo que exporta habitos.ts; lo
 * comprueba src/tests/contenido-habitos.test.ts). Se lee al usarlo, no al cargar el módulo, para que
 * las demás pruebas que importan estas ayudas (e2e/ruta.spec.ts) sigan corriendo si falta.
 */
function cuestionario(): Cuestionario {
  cache ??= JSON.parse(
    readFileSync(join(process.cwd(), "src", "contenido", "habitos.json"), "utf8"),
  ) as Cuestionario;
  return cache;
}
export const habitos = () => cuestionario().habitos;
export const preguntasHabitos = () => cuestionario().preguntas;

export const TITULO_DETECTIVE = "Detective de hábitos";
export const EXPLICACION_DETECTIVE =
  "No hay respuestas buenas ni malas: responde cómo lees de verdad";
export const RESPUESTAS = ["Casi nunca", "A veces", "Seguido"] as const;
export const TITULO_RESULTADO = "Tus dos hábitos para trabajar";
export const TEXTO_SALIR_DETECTIVE = /¿Salir\?[\s\S]*Tus respuestas no se guardan/;
export const SEGUIR_RESPONDIENDO = "Seguir respondiendo";
export const TITULO_META = "Mi meta";

/** El mensaje de felicitación, leído de docs/contenido.md (sección 5, fuente de verdad). */
export const FELICITACION = (() => {
  const md = readFileSync(join(process.cwd(), "docs", "contenido.md"), "utf8");
  const m = /Mensaje cuando ningún hábito suma 2 puntos: «([^»]+)»/.exec(md);
  if (!m?.[1]) throw new Error("No se encontró el mensaje de felicitación en docs/contenido.md");
  return m[1];
})();

/** Verdes y ámbares de acierto y «Casi» (src/estilos/tokens.css), en claro y en oscuro. */
export const COLORES_DE_ACIERTO = {
  light: [
    "rgb(21, 128, 61)", // --ok
    "rgb(220, 252, 231)", // --ok-bg
    "rgb(146, 64, 14)", // --near
    "rgb(254, 243, 199)", // --near-bg
  ],
  dark: ["rgb(74, 222, 128)", "rgb(20, 83, 45)", "rgb(252, 211, 77)", "rgb(74, 58, 10)"],
} as const;

export const NODOS_TEST_HECHO = [
  "Test de lectura, hecha",
  "Detective de hábitos, actual",
  "Mi meta, bloqueada",
];
export const NODOS_DOS_HECHAS = [
  "Test de lectura, hecha",
  "Detective de hábitos, hecha",
  "Mi meta, actual",
];
export const NODOS_TODO_HECHO = [
  "Test de lectura, hecha",
  "Detective de hábitos, hecha",
  "Mi meta, hecha",
];

export const main = (page: Page) => page.getByRole("main");
export const textoDe = async (page: Page) => (await main(page).innerText()).replace(/\s+/g, " ");

/** Los nodos de la ruta; las listas de la Unidad 0 se completan con la Unidad 1 (Bolt 020). */
export async function esperarNodos(page: Page, esperado: string[]) {
  await expect.poll(() => nodosEnOrden(page)).toEqual(conUnidad1(esperado));
}

// ---------- Detective de hábitos ----------

export const tituloDetective = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TITULO_DETECTIVE, exact: true });
export const botonEmpezarDetective = (page: Page) => boton(page, "Empezar");
/** «Salir» de la pantalla (no el del cuadro). */
export const botonSalirDetective = (page: Page) =>
  main(page).getByRole("button", { name: "Salir", exact: true }).first();
export const cuadroSalir = (page: Page) => page.getByRole("alertdialog");
export const confirmarSalir = (page: Page) =>
  cuadroSalir(page).getByRole("button", { name: "Salir", exact: true });
export const seguirRespondiendo = (page: Page) =>
  cuadroSalir(page).getByRole("button", { name: SEGUIR_RESPONDIENDO, exact: true });
export const botonAtrasDetective = (page: Page) => boton(page, "Atrás");
export const respuesta = (page: Page, puntos: 0 | 1 | 2) =>
  page.getByRole("button", { name: RESPUESTAS[puntos], exact: true });
export const contador = (page: Page, n: number) =>
  page.getByText(`Pregunta ${n} de 9`, { exact: true });
export const enunciado = (page: Page, i: number) => {
  const p = preguntasHabitos()[i];
  if (!p) throw new Error(`Falta la pregunta ${i + 1}`);
  return page.getByRole("heading", { name: p.enunciado, exact: true });
};
export const tituloResultado = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TITULO_RESULTADO, exact: true });
export const botonContinuar = (page: Page) => boton(page, "Continuar");

/** Está en la explicación del detective. */
export async function esperarExplicacionDetective(page: Page) {
  await expect(page).toHaveURL(/\/leccion\/u0-l2$/);
  await expect(tituloDetective(page)).toBeVisible();
  await expect(botonEmpezarDetective(page)).toBeVisible();
}

/** Está en la pregunta i (desde 0), con su contador y el foco en el enunciado. */
export async function esperarPregunta(page: Page, i: number) {
  await expect(contador(page, i + 1)).toBeVisible();
  await expect(enunciado(page, i)).toBeVisible();
  await expect(enunciado(page, i)).toBeFocused();
}

/** Responde la pregunta i (ya en pantalla) con esos puntos. */
export async function responderHabito(page: Page, i: number, puntos: 0 | 1 | 2) {
  await esperarPregunta(page, i);
  await respuesta(page, puntos).click();
}

/** Desde la explicación: «Empezar» y responde las 9; termina en la pantalla del resultado. */
export async function hacerCuestionario(page: Page, puntos: (0 | 1 | 2)[]) {
  await botonEmpezarDetective(page).click();
  for (let i = 0; i < 9; i++) await responderHabito(page, i, puntos[i] ?? 0);
  await expect(botonContinuar(page)).toBeVisible();
}

/** La frase de un hábito (de HABITOS). */
export function fraseDe(habito: string): { frase: string; unidad: number } {
  const h = habitos().find((x) => x.habito === habito);
  if (!h) throw new Error(`Hábito desconocido: ${habito}`);
  return { frase: h.frase, unidad: h.unidad };
}

/** «Salir» y confirmar: vuelve a la ruta. */
export async function salirDelDetective(page: Page) {
  await botonSalirDetective(page).click();
  await expect(cuadroSalir(page)).toBeVisible();
  await expect(cuadroSalir(page)).toContainText(TEXTO_SALIR_DETECTIVE);
  await confirmarSalir(page).click();
  await esperarRuta(page);
}

// ---------- Mi meta ----------

export const tituloMeta = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TITULO_META, exact: true });
export const grupoGenero = (page: Page) => grupoControl(page, "Género");
export const grupoMinutos = (page: Page) => grupoControl(page, "Minutos por día");
export const grupoLetraMeta = (page: Page) => grupoControl(page, "Tamaño de letra");
export const vistaPrevia = (page: Page) => page.getByTestId("vista-previa-letra");
export const botonGuardarMeta = (page: Page) => boton(page, "Guardar");
export const botonVolverRuta = (page: Page) =>
  page
    .getByRole("button", { name: "Volver a la ruta", exact: true })
    .or(page.getByRole("link", { name: "Volver a la ruta", exact: true }));

export type Genero = "misterio" | "aventura" | "ciencia_ficcion" | "mezclar";
export type Letra = "pequena" | "normal" | "grande";
export const GENEROS: [Genero, string][] = [
  ["misterio", "Misterio"],
  ["aventura", "Aventura"],
  ["ciencia_ficcion", "Ciencia ficción"],
  ["mezclar", "Mezclar"],
];
export const MINUTOS = [5, 10, 15, 20] as const;
export const LETRAS: [Letra, string][] = [
  ["pequena", "Pequeña"],
  ["normal", "Normal"],
  ["grande", "Grande"],
];
export const MAX_CARACTERES: Record<Letra, number> = { pequena: 40, normal: 32, grande: 26 };

const inicio = (t: string) => new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s|$|\\b)`);
export const radioGenero = (page: Page, g: Genero) =>
  opcion(grupoGenero(page), inicio(GENEROS.find((x) => x[0] === g)?.[1] ?? g));
export const radioMinutos = (page: Page, m: number) =>
  opcion(grupoMinutos(page), new RegExp(`^${m} minutos`));
export const radioLetra = (page: Page, l: Letra) =>
  opcion(grupoLetraMeta(page), inicio(LETRAS.find((x) => x[0] === l)?.[1] ?? l));

/** Está en «Mi meta» con los tres grupos. */
export async function esperarMeta(page: Page) {
  await expect(page).toHaveURL(/\/leccion\/u0-l3$/);
  await expect(tituloMeta(page)).toBeVisible();
  await expect(grupoGenero(page)).toBeVisible();
  await expect(grupoMinutos(page)).toBeVisible();
  await expect(grupoLetraMeta(page)).toBeVisible();
}

/** Las opciones marcadas en «Mi meta» (cada grupo con exactamente una). */
export async function marcadas(page: Page) {
  const marcada = async <T>(valores: [T, Locator][]): Promise<T[]> => {
    const salida: T[] = [];
    for (const [v, l] of valores) if (await l.isChecked()) salida.push(v);
    return salida;
  };
  return {
    genero: await marcada(GENEROS.map(([g]) => [g, radioGenero(page, g)] as [Genero, Locator])),
    minutos: await marcada(MINUTOS.map((m) => [m, radioMinutos(page, m)] as [number, Locator])),
    letra: await marcada(LETRAS.map(([l]) => [l, radioLetra(page, l)] as [Letra, Locator])),
  };
}

/** Texto y tamaño de letra de la vista previa. */
export async function medirVistaPrevia(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  return vistaPrevia(page).evaluate((e) => ({
    texto: (e.textContent ?? "").replace(/\s+/g, " ").trim(),
    tamano: Number.parseFloat(getComputedStyle(e).fontSize),
    // El renglón de ejemplo con el tamaño mayor de sus hijos (puede ir en un elemento interno).
    tamanoMax: Math.max(
      Number.parseFloat(getComputedStyle(e).fontSize),
      ...[...e.querySelectorAll("*")].map((x) => Number.parseFloat(getComputedStyle(x).fontSize)),
    ),
  }));
}

// ---------- Datos ----------

export type Fila = Record<string, unknown>;

/** Las filas crudas de lectura_datos. */
export async function volcar(page: Page): Promise<{
  perfiles: Fila[];
  progreso: Fila[];
  sesiones: Fila[];
  respuestas: Fila[];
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
      perfiles: await todo("perfiles"),
      progreso: await todo("progreso_leccion"),
      sesiones: await todo("sesiones"),
      respuestas: await todo("respuestas"),
    };
    db.close();
    return salida;
  });
}

/** Borra con la API nativa la fila de progreso de una lección (como otra pestaña o un respaldo). */
export async function borrarProgresoDe(page: Page, perfilId: string, leccionId: string) {
  await page.evaluate(
    async ({ perfilId, leccionId }) => {
      const db: IDBDatabase = await new Promise((ok, mal) => {
        const req = indexedDB.open("lectura_datos");
        req.onsuccess = () => ok(req.result);
        req.onerror = () => mal(req.error);
      });
      const tx = db.transaction("progreso_leccion", "readwrite");
      tx.objectStore("progreso_leccion").delete([perfilId, leccionId]);
      await new Promise<void>((ok, mal) => {
        tx.oncomplete = () => ok();
        tx.onerror = () => mal(tx.error);
      });
      db.close();
    },
    { perfilId, leccionId },
  );
}

/** Borra con la API nativa un perfil (como otra pestaña que lo borra). */
export async function borrarPerfilPorFuera(page: Page, perfilId: string) {
  await page.evaluate(async (id) => {
    const db: IDBDatabase = await new Promise((ok, mal) => {
      const req = indexedDB.open("lectura_datos");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    const tx = db.transaction(["perfiles", "progreso_leccion"], "readwrite");
    tx.objectStore("perfiles").delete(id);
    await new Promise<void>((ok, mal) => {
      tx.oncomplete = () => ok();
      tx.onerror = () => mal(tx.error);
    });
    db.close();
  }, perfilId);
}

/** Siembra a Mateo con las lecciones indicadas hechas y entra a la ruta. Devuelve su id. */
export async function mateoCon(page: Page, lecciones: string[], cambios?: Record<string, unknown>) {
  await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
  const id = idSembrado("Mateo", 0);
  if (lecciones.length)
    await sembrarProgreso(
      page,
      id,
      lecciones.map((leccion_id) => ({ leccion_id, mejor_comprension: null })),
    );
  if (cambios) {
    await actualizarPerfil(page, id, cambios);
  }
  await page.goto("/");
  await esperarRuta(page);
  return id;
}

/** Desde la ruta: abre el detective (actual u hecho). */
export async function abrirDetective(page: Page, estado: "actual" | "hecha" = "actual") {
  await nodo(page, "Detective de hábitos", estado).click();
  await esperarExplicacionDetective(page);
}

/** Desde la ruta: abre «Mi meta» (actual u hecha). */
export async function abrirMeta(page: Page, estado: "actual" | "hecha" = "actual") {
  await nodo(page, "Mi meta", estado).click();
  await esperarMeta(page);
}

/** Pulsa Tab hasta que `objetivo` tenga el foco (como mucho `maximo` veces). */
export async function tabHasta(page: Page, objetivo: Locator, maximo = 30) {
  for (let i = 0; i < maximo; i++) {
    if (await objetivo.evaluate((e) => e === document.activeElement).catch(() => false)) return;
    await page.keyboard.press("Tab");
  }
  await expect(objetivo).toBeFocused();
}
