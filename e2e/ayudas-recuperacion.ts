// @QA Bolt 012: ayudas de las pruebas E2E de la recuperación y la cuota llena (no es una prueba).
// Las bases se siembran con la API nativa desde una página del mismo sitio que NO carga la app
// (un archivo estático), para que la app las encuentre así al abrir.
import { expect, type Locator, type Page } from "@playwright/test";
import { accion } from "./ayudas-perfiles";

/** Archivo estático del sitio: misma origen (misma IndexedDB) pero sin la app. */
export const PAGINA_SIN_APP = "/fonts/OFL.txt";

export const TITULO_RECUPERACION = "No pudimos abrir tus datos";
export const CUOTA = "No queda espacio para guardar en este dispositivo";
export const BLOQUEADO = "Cierra las otras pestañas de TurboLetras y prueba de nuevo";

/** Nombres técnicos y códigos internos que nunca deben verse en la recuperación. */
export const TECNICO_RECUPERACION =
  /undefined|Error:|DOMException|QuotaExceeded|VersionError|NotFoundError|AbortError|Dexie|IDBDatabase|bloqueado|base_danada|version_desconocida|cuota_llena|desconocido/;

export const tituloRecuperacion = (page: Page) =>
  page.getByRole("heading", { name: TITULO_RECUPERACION });
export const botonReintentar = (page: Page) => accion(page, /^Reintentar$/);
export const botonRecuperar = (page: Page) => accion(page, /^Recuperar desde un respaldo$/);
export const botonEmpezarDeCero = (page: Page) => accion(page, /^Empezar de cero$/);
/** «Recuperar» de la pantalla (fuera del cuadro de confirmación). */
export const botonRecuperarArchivo = (page: Page) =>
  page.getByRole("button", { name: "Recuperar", exact: true }).first();
export const cuadro = (page: Page) => page.getByRole("alertdialog");

/** Espera la pantalla de recuperación completa (título con foco y los tres caminos). */
export async function esperarRecuperacion(page: Page) {
  await expect(tituloRecuperacion(page)).toBeVisible();
  await expect(tituloRecuperacion(page)).toBeFocused();
  await expect(botonReintentar(page)).toBeVisible();
  await expect(botonRecuperar(page)).toBeVisible();
  await expect(botonEmpezarDeCero(page)).toBeVisible();
}

/** Espera un cuadro de confirmación listo: visible y con el foco inicial en Cancelar. */
export async function esperarCuadro(page: Page): Promise<Locator> {
  const d = cuadro(page);
  await expect(d).toBeVisible();
  await expect(d.getByRole("button", { name: "Cancelar" })).toBeFocused();
  return d;
}

export type FotoBase = {
  existe: boolean;
  version: number;
  tablas: string[];
  filas: Record<string, unknown[]>;
};

/** Foto completa de `lectura_datos` (versión, tablas y filas) sin crearla ni modificarla. */
export async function fotoBase(page: Page): Promise<FotoBase> {
  return page.evaluate(
    () =>
      new Promise<FotoBase>((ok, mal) => {
        const req = indexedDB.open("lectura_datos");
        let existia = true;
        req.onupgradeneeded = () => {
          existia = false;
          req.transaction?.abort();
        };
        req.onerror = () => {
          if (!existia) ok({ existe: false, version: 0, tablas: [], filas: {} });
          else mal(req.error);
        };
        req.onsuccess = async () => {
          const db = req.result;
          const tablas = [...db.objectStoreNames].sort();
          const filas: Record<string, unknown[]> = {};
          for (const t of tablas) {
            filas[t] = await new Promise<unknown[]>((bien, error) => {
              const g = db.transaction(t).objectStore(t).getAll();
              g.onsuccess = () => bien(g.result);
              g.onerror = () => error(g.error);
            });
          }
          const version = db.version;
          db.close();
          ok({ existe: true, version, tablas, filas });
        };
      }),
  );
}

/** Borra `lectura_datos` desde la página (espera si otra conexión tarda en cerrarse). */
export async function borrarBase(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((ok, mal) => {
        const req = indexedDB.deleteDatabase("lectura_datos");
        req.onsuccess = () => ok();
        req.onerror = () => mal(req.error);
      }),
  );
}

/**
 * Deja una base DAÑADA: la versión de esta app (nativa 10 = esquema v1 × 10) pero sin las tablas
 * progreso_leccion, respuestas y medallas_perfil. Tiene filas en perfiles y sesiones.
 * Se ejecuta en la página actual (conviene una sin la app: `PAGINA_SIN_APP`).
 */
export async function sembrarBaseDanada(page: Page) {
  await borrarBase(page);
  await page.evaluate(
    () =>
      new Promise<void>((ok, mal) => {
        const req = indexedDB.open("lectura_datos", 10);
        req.onupgradeneeded = () => {
          const d = req.result;
          const perfiles = d.createObjectStore("perfiles", { keyPath: "id" });
          perfiles.createIndex("apodo_normalizado", "apodo_normalizado");
          perfiles.createIndex("creado_en", "creado_en");
          perfiles.add({
            id: "id-ana",
            apodo: "Ana",
            apodo_normalizado: "ana",
            avatar: "zorro",
            creado_en: "2026-11-01T10:00:00.000Z",
          });
          const sesiones = d.createObjectStore("sesiones", { keyPath: "id" });
          sesiones.createIndex("perfil_id", "perfil_id");
          sesiones.add({ id: "id-ana-s1", perfil_id: "id-ana" });
        };
        req.onsuccess = () => {
          req.result.close();
          ok();
        };
        req.onerror = () => mal(req.error);
      }),
  );
}

/** Deja una base de una versión MÁS NUEVA de la app (versión nativa 990), con datos. */
export const VERSION_FUTURA = 990;
export async function sembrarBaseFutura(page: Page) {
  await borrarBase(page);
  await page.evaluate(
    (version) =>
      new Promise<void>((ok, mal) => {
        const req = indexedDB.open("lectura_datos", version);
        req.onupgradeneeded = () => {
          const d = req.result;
          for (const t of [
            "perfiles",
            "progreso_leccion",
            "sesiones",
            "respuestas",
            "medallas_perfil",
          ]) {
            const almacen = d.createObjectStore(t, { keyPath: "id" });
            if (t === "perfiles") almacen.add({ id: "id-futuro", apodo: "Futuro", nuevo: true });
          }
          d.createObjectStore("tabla_futura", { keyPath: "id" }).add({ id: 1 });
        };
        req.onsuccess = () => {
          req.result.close();
          ok();
        };
        req.onerror = () => mal(req.error);
      }),
    VERSION_FUTURA,
  );
}

/** Abre la página sin la app y siembra ahí una base dañada. */
export async function prepararBaseDanada(page: Page, base = "") {
  await page.goto(`${base}${PAGINA_SIN_APP}`);
  await sembrarBaseDanada(page);
}

/** Abre la página sin la app y siembra ahí una base de una versión más nueva. */
export async function prepararBaseFutura(page: Page, base = "") {
  await page.goto(`${base}${PAGINA_SIN_APP}`);
  await sembrarBaseFutura(page);
}

/**
 * Simula un disco lleno ANTES de que cargue la app: mientras `window.__cuotaLlena` sea true, toda
 * escritura de IndexedDB falla con DOMException QuotaExceededError. Empieza apagado.
 */
export async function simularCuotaLlena(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __cuotaLlena: boolean };
    w.__cuotaLlena = false;
    const envolver = (proto: object, metodo: string) => {
      const p = proto as Record<string, (...a: unknown[]) => unknown>;
      const original = p[metodo];
      if (typeof original !== "function") return;
      p[metodo] = function (this: unknown, ...a: unknown[]) {
        if (w.__cuotaLlena) throw new DOMException("sin espacio", "QuotaExceededError");
        return original.apply(this, a);
      };
    };
    envolver(IDBObjectStore.prototype, "add");
    envolver(IDBObjectStore.prototype, "put");
    envolver(IDBCursor.prototype, "update");
  });
}

export const cuotaLlena = (page: Page, activa: boolean) =>
  page.evaluate((a) => {
    (window as unknown as { __cuotaLlena: boolean }).__cuotaLlena = a;
  }, activa);

/**
 * Simula un fallo al abrir que no es base dañada ni versión nueva (un error genérico): toda
 * llamada a indexedDB.open lanza un Error común. Solo afecta a esta pestaña.
 */
export async function simularFalloAlAbrir(page: Page) {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new Error("fallo pasajero");
    };
  });
}

/** Cuenta cuántas veces se pide borrar una base (antes de que cargue la app). */
export async function contarBorrados(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __borrados: number };
    w.__borrados = 0;
    const original = IDBFactory.prototype.deleteDatabase;
    IDBFactory.prototype.deleteDatabase = function (this: IDBFactory, nombre: string) {
      if (nombre === "lectura_datos") w.__borrados++;
      return original.call(this, nombre);
    };
  });
}

export const borrados = (page: Page) =>
  page.evaluate(() => (window as unknown as { __borrados: number }).__borrados);

/**
 * Elige el archivo en «Recuperar desde un respaldo». El plan no fija si el botón abre el selector
 * de archivos directamente o lleva a una pantalla con el selector: se aceptan las dos formas.
 */
export async function recuperarCon(
  page: Page,
  archivo: { name: string; mimeType: string; buffer: Buffer },
) {
  const selector = page.waitForEvent("filechooser", { timeout: 1500 }).catch(() => null);
  await botonRecuperar(page).click();
  const elegido = await selector;
  if (elegido) await elegido.setFiles(archivo);
  else await page.locator('input[type="file"]').setInputFiles(archivo);
}

/** Recoge errores de la página y de la consola (incluidas las violaciones de la CSP). */
export function vigilarProblemas(page: Page): string[] {
  const problemas: string[] = [];
  page.on("pageerror", (e) => problemas.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") problemas.push(m.text());
  });
  return problemas;
}

export async function anotarViolacionesCsp(page: Page) {
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) =>
      console.error(`CSP: ${e.violatedDirective} ${e.blockedURI}`),
    );
  });
}
