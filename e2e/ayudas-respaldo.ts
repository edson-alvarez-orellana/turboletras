// @QA Bolt 010: ayudas de las pruebas E2E del respaldo (no es una prueba).
// Bolt 017: «entrarComo» espera la ruta en /inicio y termina en la pestaña Perfil (/perfil), donde
// ahora están el apodo, el avatar, «Guardar un respaldo», «Cambiar de perfil» y «Borrar perfil».
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { type Download, expect, type Page } from "@playwright/test";
import { accion, esperarBase, quienEres, sembrarPerfiles, tarjeta } from "./ayudas-perfiles";
import { asegurarPerfil, esperarRuta, irAPerfil, tituloRuta } from "./ayudas-ruta";

export type ModoCompartir = "sin" | "ok" | "abort" | "error" | "lento";

/**
 * Simula la hoja de compartir del celular (o su ausencia) ANTES de que cargue la app.
 * - "sin": el navegador no puede compartir archivos (canShare/share indefinidos): se descarga.
 * - "ok": share resuelve; "abort": el usuario cancela (AbortError); "error": NotAllowedError;
 * - "lento": share queda pendiente hasta llamar a `liberarCompartir`.
 * Cada llamada a share se anota en window.__share.llamadas.
 */
export async function simularCompartir(page: Page, modo: ModoCompartir) {
  await page.addInitScript((m) => {
    const est = {
      modo: m,
      llamadas: [] as { nombre: string; tipo: string; texto: string }[],
      liberar: null as null | (() => void),
    };
    (window as unknown as { __share: typeof est }).__share = est;
    if (m === "sin") {
      Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
      Object.defineProperty(navigator, "canShare", { value: undefined, configurable: true });
      return;
    }
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: (d: { files?: File[] }) => !!d?.files?.length,
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (d: { files: File[] }) => {
        const f = d.files[0] as File;
        est.llamadas.push({ nombre: f.name, tipo: f.type, texto: await f.text() });
        if (est.modo === "abort") throw new DOMException("cancelado", "AbortError");
        if (est.modo === "error") throw new DOMException("sin permiso", "NotAllowedError");
        if (est.modo === "lento") await new Promise<void>((r) => (est.liberar = r));
      },
    });
  }, modo);
}

export const cambiarModoCompartir = (page: Page, modo: ModoCompartir) =>
  page.evaluate((m) => {
    (window as unknown as { __share: { modo: string } }).__share.modo = m;
  }, modo);

export const liberarCompartir = (page: Page) =>
  page.evaluate(() => {
    (window as unknown as { __share: { liberar: null | (() => void) } }).__share.liberar?.();
  });

export const llamadasCompartir = (page: Page) =>
  page.evaluate(
    () =>
      (
        window as unknown as {
          __share: { llamadas: { nombre: string; tipo: string; texto: string }[] };
        }
      ).__share.llamadas,
  );

/** Quita crypto.subtle (como un contexto no seguro) antes de que cargue la app. */
export async function sinCryptoSubtle(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(crypto, "subtle", { value: undefined, configurable: true });
  });
}

/** Fecha local del navegador como AAAA-MM-DD. */
export const hoyLocal = (page: Page) =>
  page.evaluate(() => {
    const d = new Date();
    const dos = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  });

/**
 * Siembra perfiles CON datos reales segun plan-tecnico 5.1 (todas las columnas), para que el archivo
 * generado sea valido segun el esquema. Cada perfil recibe 2 lecciones, 2 sesiones, 3 respuestas y 2 medallas.
 */
export async function sembrarConDatosReales(page: Page, apodos: string[]) {
  await sembrarPerfiles(
    page,
    apodos.map((apodo) => ({ apodo, xp: 40 })),
  );
  await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((ok, mal) => {
      const req = indexedDB.open("lectura_datos");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    const almacenes = ["perfiles", "progreso_leccion", "sesiones", "respuestas", "medallas_perfil"];
    const lectura = db.transaction("perfiles");
    const perfiles: { id: string }[] = await new Promise((ok, mal) => {
      const r = lectura.objectStore("perfiles").getAll();
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
    });
    const tx = db.transaction(almacenes, "readwrite");
    for (const { id } of perfiles) {
      for (const [i, leccion] of ["u1-l1", "u1-l2"].entries()) {
        tx.objectStore("progreso_leccion").add({
          perfil_id: id,
          leccion_id: leccion,
          estado: i === 0 ? "completada" : "en_curso",
          mejor_comprension: 80,
          intentos: i + 1,
          completada_en: i === 0 ? "2026-12-02T10:00:00.000Z" : null,
        });
        tx.objectStore("sesiones").add({
          id: `${id}-s${i + 1}`,
          perfil_id: id,
          texto_id: "texto-1",
          leccion_id: leccion,
          palabras: 200,
          tiempo_ms: 60000,
          ppm: 200,
          comprension_pct: 80,
          ppm_efectiva: 160,
          modo: "manual",
          tamano_salto: 3,
          palabras_por_grupo_media: 2.8,
          con_guia: false,
          ppm_configurada: null,
          es_test: false,
          fiable: true,
          creado_en: `2026-12-0${i + 2}T10:00:00.000Z`,
        });
      }
      for (const [i, sesion] of [`${id}-s1`, `${id}-s1`, `${id}-s2`].entries()) {
        tx.objectStore("respuestas").add({
          id: `${id}-r${i + 1}`,
          sesion_id: sesion,
          pregunta_id: `q${i + 1}`,
          opcion_elegida: 1,
          correcta: i % 2 === 0,
        });
      }
      // Bolt 025: las dos medallas que ya da este historial (sesiones sin guía fuera de un test),
      // así `revisarMedallas` no agrega ninguna al abrir la ruta y los conteos no cambian.
      for (const m of ["primera-lectura", "lei-sin-ayuda"]) {
        tx.objectStore("medallas_perfil").add({
          perfil_id: id,
          medalla_id: m,
          obtenida_en: "2026-12-02T10:00:00.000Z",
        });
      }
    }
    await new Promise<void>((ok, mal) => {
      tx.oncomplete = () => ok();
      tx.onerror = () => mal(tx.error);
      tx.onabort = () => mal(tx.error);
    });
    db.close();
  });
}

/** Filas crudas de `perfiles` (con ultimo_respaldo) tal como estan en IndexedDB. */
export async function perfilesCrudos(page: Page) {
  return page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((ok, mal) => {
      const req = indexedDB.open("lectura_datos");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    const filas: { id: string; apodo: string; ultimo_respaldo: string | null }[] =
      await new Promise((ok, mal) => {
        const r = db.transaction("perfiles").objectStore("perfiles").getAll();
        r.onsuccess = () => ok(r.result);
        r.onerror = () => mal(r.error);
      });
    db.close();
    return filas;
  });
}

export async function respaldosPorApodo(page: Page) {
  return Object.fromEntries((await perfilesCrudos(page)).map((p) => [p.apodo, p.ultimo_respaldo]));
}

/**
 * Entra al perfil (desde «¿Quién eres?» o directo), espera la ruta en /inicio y deja la pestaña
 * Perfil abierta (Bolt 017: ahí están el apodo y las acciones que antes estaban en el inicio).
 */
export async function entrarComo(page: Page, apodo: string) {
  await page.goto("/");
  await expect(quienEres(page).or(tituloRuta(page))).toBeVisible();
  if (await quienEres(page).isVisible()) await tarjeta(page, apodo).click();
  await esperarRuta(page);
  await irAPerfil(page, apodo);
}

export const botonRespaldoInicio = (page: Page) => accion(page, /^Guardar un respaldo$/);
export const tituloRespaldo = (page: Page) =>
  page.getByRole("heading", { name: "Respaldo", exact: true });
export const botonGuardar = (page: Page) =>
  page.getByRole("button", { name: "Guardar respaldo", exact: true });
export const respaldoGuardado = (page: Page) => page.getByText("Respaldo guardado").first();
export const radioSolo = (page: Page) => page.getByRole("radio", { name: /Solo este perfil/ });
export const radioTodos = (page: Page) =>
  page.getByRole("radio", { name: /Todos los perfiles de este equipo/ });
export const nombreSugerido = (page: Page) => page.getByText(/lectura-respaldo-.*\.json/).first();

/** Desde la ruta o la pestaña Perfil abre la pantalla Respaldo (Bolt 017: el botón está en Perfil). */
export async function abrirRespaldo(page: Page) {
  await asegurarPerfil(page);
  await botonRespaldoInicio(page).click();
  await expect(page).toHaveURL(/\/respaldo$/);
  await expect(tituloRespaldo(page)).toBeVisible();
}

/** Entra al perfil y abre Respaldo. */
export async function irARespaldo(page: Page, apodo: string) {
  await entrarComo(page, apodo);
  await abrirRespaldo(page);
}

/** Pulsa «Guardar respaldo» y devuelve la descarga real de Chromium. */
export async function guardarYDescargar(page: Page): Promise<Download> {
  const [descarga] = await Promise.all([page.waitForEvent("download"), botonGuardar(page).click()]);
  return descarga;
}

export type ArchivoRespaldo = {
  formato: string;
  version_formato: number;
  version_esquema: number;
  exportado_en: string;
  app: string;
  perfiles: {
    perfil: Record<string, unknown> & { id: string; apodo: string };
    progreso_leccion: Record<string, unknown>[];
    sesiones: Record<string, unknown>[];
    respuestas: Record<string, unknown>[];
    medallas_perfil: Record<string, unknown>[];
    /** Bolt 024 (D-44): solo en el formato 2; los archivos v1 no la traen. */
    resultados_juego?: Record<string, unknown>[];
  }[];
  integridad: { algoritmo: string; huella: string };
};

export async function leerDescarga(
  descarga: Download,
): Promise<{ texto: string; archivo: ArchivoRespaldo }> {
  const ruta = await descarga.path();
  const texto = await readFile(ruta, "utf8");
  return { texto, archivo: JSON.parse(texto) as ArchivoRespaldo };
}

const ordenar = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(ordenar)
    : v && typeof v === "object"
      ? Object.fromEntries(
          Object.keys(v as object)
            .sort()
            .map((k) => [k, ordenar((v as Record<string, unknown>)[k])]),
        )
      : v;

/** Recalcula la huella SHA-256 de forma independiente (claves ordenadas, sin `integridad`). */
export function huellaDe(archivo: ArchivoRespaldo): string {
  const { integridad: _fuera, ...resto } = archivo;
  return createHash("sha256")
    .update(JSON.stringify(ordenar(resto)), "utf8")
    .digest("hex");
}

export { accion, esperarBase };
