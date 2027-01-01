// @QA Bolt 009: ayudas compartidas por las pruebas E2E de perfiles (no es una prueba).
// Siembran y leen la base `lectura_datos` con la API nativa de IndexedDB desde la pagina.
import { expect, type Locator, type Page } from "@playwright/test";

export type PerfilSembrado = {
  apodo: string;
  avatar?: string;
  xp?: number;
  /** Si es true, siembra filas en progreso_leccion, sesiones, respuestas y medallas_perfil. */
  conDatos?: boolean;
};

export const TITULO_ELEGIR = "¿Quién eres?";

/** Enlace o boton con ese nombre (la maqueta no fija cual de los dos es). */
export function accion(page: Page, nombre: string | RegExp): Locator {
  return page.getByRole("link", { name: nombre }).or(page.getByRole("button", { name: nombre }));
}

export function tarjeta(page: Page, apodo: string): Locator {
  const patron = new RegExp(apodo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return page.getByRole("button", { name: patron }).or(page.getByRole("link", { name: patron }));
}

export const bienvenida = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Hola, soy Safy" });
export const quienEres = (page: Page) => page.getByRole("heading", { name: TITULO_ELEGIR });

/** El cuadro de confirmación de borrar perfil. */
export const cuadroBorrar = (page: Page) => page.getByRole("alertdialog");

/**
 * Espera a que el cuadro de borrar esté listo: visible y con el foco inicial en Cancelar.
 * Desde el Bolt 010 el cuadro se abre unos milisegundos después del toque (antes consulta si el
 * perfil tiene datos), así que nada de teclado, lecturas de texto ni foco antes de esto.
 */
export async function esperarCuadroBorrar(page: Page): Promise<Locator> {
  const d = cuadroBorrar(page);
  await expect(d).toBeVisible();
  await expect(d.getByRole("button", { name: "Cancelar" })).toBeFocused();
  return d;
}

/**
 * Si está en /perfil, abre «⚙ Ajustes» (donde vive «Borrar este perfil» desde el Bolt 026). Sirve
 * para llegar a Ajustes ANTES de romper la base: al navegar con la base rota, la app muestra
 * (con razón) «No pudimos abrir tus datos».
 */
export async function irAAjustesSiEstaEnPerfil(page: Page) {
  if (/\/perfil$/.test(new URL(page.url()).pathname)) {
    const ajustes = page
      .getByRole("main")
      .getByRole("link", { name: /^(⚙\s*)?Ajustes$/ })
      .or(page.getByRole("main").getByRole("button", { name: /^(⚙\s*)?Ajustes$/ }));
    await ajustes.click();
    await expect(page).toHaveURL(/\/ajustes$/);
  }
}

/**
 * Toca «Borrar este perfil» y espera a que el cuadro esté listo. Bolt 026: en la pestaña Perfil el
 * botón pasó a Ajustes; si se llama desde /perfil, primero abre «⚙ Ajustes».
 */
export async function abrirCuadroBorrar(page: Page): Promise<Locator> {
  await irAAjustesSiEstaEnPerfil(page);
  await accion(page, "Borrar este perfil").click();
  return esperarCuadroBorrar(page);
}

/** Crea un perfil con la interfaz y se queda en «¡Perfil creado!». */
export async function crearConLaInterfaz(page: Page, apodo: string, avatar?: string) {
  await page.goto("/crear");
  if (avatar) await page.getByRole("radio", { name: avatar }).check();
  await page.getByLabel("Tu apodo").fill(apodo);
  await page.getByRole("button", { name: "Listo" }).click();
  await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toBeVisible();
}

/** Espera a que la app haya creado la base (la abre al cargar «/»). */
export async function esperarBase(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const bases = await indexedDB.databases();
        return bases.some((b) => b.name === "lectura_datos");
      }),
    )
    .toBe(true);
}

/** Abre «/», espera a que exista la base y escribe los perfiles sembrados (el mas antiguo primero). */
export async function sembrarPerfiles(page: Page, perfiles: PerfilSembrado[]) {
  await page.goto("/");
  await esperarBase(page);
  await page.evaluate(async (lista) => {
    const normalizar = (t: string) =>
      t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
    const db: IDBDatabase = await new Promise((ok, mal) => {
      const req = indexedDB.open("lectura_datos");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    const almacenes = ["perfiles", "progreso_leccion", "sesiones", "respuestas", "medallas_perfil"];
    const faltan = almacenes.filter((a) => !db.objectStoreNames.contains(a));
    if (faltan.length) throw new Error(`Faltan tablas en lectura_datos: ${faltan.join(", ")}`);
    const tx = db.transaction(almacenes, "readwrite");
    const t0 = Date.now() - 100_000;
    lista.forEach((p, i) => {
      const id = `id-${normalizar(p.apodo).replace(/\W+/g, "_")}-${i}`;
      tx.objectStore("perfiles").add({
        id,
        apodo: p.apodo,
        apodo_normalizado: normalizar(p.apodo),
        avatar: p.avatar ?? "zorro",
        genero_preferido: "mezclar",
        xp_total: p.xp ?? (p.conDatos ? 40 : 0),
        racha_actual: 0,
        racha_maxima: 0,
        ultima_actividad: null,
        gracia_usada_semana: null,
        meta_diaria_min: 5,
        tamano_letra: "normal",
        tema: "auto",
        creado_en: new Date(t0 + i * 1000).toISOString(),
        ultimo_respaldo: null,
        recordatorio_respaldo: true,
      });
      if (p.conDatos) {
        tx.objectStore("progreso_leccion").add({ perfil_id: id, leccion_id: "u1l1" });
        tx.objectStore("progreso_leccion").add({ perfil_id: id, leccion_id: "u1l2" });
        tx.objectStore("sesiones").add({ id: `${id}-s1`, perfil_id: id });
        tx.objectStore("sesiones").add({ id: `${id}-s2`, perfil_id: id });
        tx.objectStore("respuestas").add({ id: `${id}-r1`, sesion_id: `${id}-s1` });
        tx.objectStore("respuestas").add({ id: `${id}-r2`, sesion_id: `${id}-s2` });
        // Bolt 025: la medalla sembrada es la que ya da este historial (tiene sesiones), así
        // `revisarMedallas` no agrega ninguna al abrir la ruta y los conteos no cambian.
        tx.objectStore("medallas_perfil").add({ perfil_id: id, medalla_id: "primera-lectura" });
      }
    });
    await new Promise<void>((ok, mal) => {
      tx.oncomplete = () => ok();
      tx.onerror = () => mal(tx.error);
      tx.onabort = () => mal(tx.error);
    });
    db.close();
  }, perfiles);
}

export type ContenidoBase = {
  perfiles: { id: string; apodo: string; avatar: string }[];
  progreso_leccion: number;
  sesiones: number;
  respuestas: number;
  medallas_perfil: number;
};

/** Lee la base nativa tal como esta (sin forzar version). */
export async function leerBase(page: Page): Promise<ContenidoBase> {
  return page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((ok, mal) => {
      const req = indexedDB.open("lectura_datos");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    const todo = (a: string) =>
      new Promise<unknown[]>((ok, mal) => {
        const r = db.transaction(a).objectStore(a).getAll();
        r.onsuccess = () => ok(r.result);
        r.onerror = () => mal(r.error);
      });
    const perfiles = (await todo("perfiles")) as { id: string; apodo: string; avatar: string }[];
    const salida = {
      perfiles: perfiles.map(({ id, apodo, avatar }) => ({ id, apodo, avatar })),
      progreso_leccion: (await todo("progreso_leccion")).length,
      sesiones: (await todo("sesiones")).length,
      respuestas: (await todo("respuestas")).length,
      medallas_perfil: (await todo("medallas_perfil")).length,
    };
    db.close();
    return salida;
  });
}

/**
 * Simula un fallo de almacenamiento: otra conexion sube la base a una version mayor, de modo que
 * la app ya no puede abrirla (version_desconocida). No borra ningun dato.
 */
export async function romperBase(page: Page) {
  await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((ok, mal) => {
      const req = indexedDB.open("lectura_datos", 9999);
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    db.close();
  });
}

/** El foco esta en un encabezado (el titulo de la pantalla). */
export async function focoEnTitulo(page: Page) {
  await expect
    .poll(() => page.evaluate(() => /^H[1-6]$/.test(document.activeElement?.tagName ?? "")))
    .toBe(true);
}

/** Mide scroll horizontal, controles chicos y elementos fuera de la pantalla. */
export async function medir(page: Page, raiz = "body") {
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate((selectorRaiz) => {
    const W = innerWidth;
    const chicos: string[] = [];
    const fuera: string[] = [];
    const base = document.querySelector(selectorRaiz) ?? document.body;
    for (const e of base.querySelectorAll("a, button, input[type=text], label")) {
      const r = e.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.height < 43.5 || r.width < 43.5)
        chicos.push(
          `${e.tagName} ${e.textContent?.trim()} ${Math.round(r.width)}x${Math.round(r.height)}`,
        );
      if (r.right > W + 1 || r.left < -1) fuera.push(`${e.tagName} ${e.textContent?.trim()}`);
    }
    return { sx: document.documentElement.scrollWidth > W + 1, chicos, fuera };
  }, raiz);
}
