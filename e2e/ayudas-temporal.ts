// @QA Bolt 013: ayudas de las pruebas E2E del modo temporal (no es una prueba).
// Bolt 017: «esperarInicio» (y con ella «continuarAlInicio», «crearPrimero» y «crearOtro») espera
// la ruta en /inicio y termina en la pestaña Perfil (/perfil), donde están el apodo y las acciones.
// En el modo temporal se navega con la barra (toques), nunca con page.goto.
// Selectores fijados para @Builder (ver el informe de @QA):
// - aviso: encabezado «No podemos guardar en este navegador» (con el foco al aparecer), la
//   explicación en role="alert" y los botones (o enlaces) «Usar sin guardar» y «Reintentar»;
// - franja: una región role="status" con «Modo sin guardar: al cerrar esta pestaña se pierde lo que
//   hagas» y, solo con un perfil activo, el enlace «Guardar un respaldo» (lleva a /respaldo).
import { type BrowserContext, expect, type Locator, type Page } from "@playwright/test";
import { accion, bienvenida } from "./ayudas-perfiles";
import { botonEmpezarDeCero, botonRecuperar, PAGINA_SIN_APP } from "./ayudas-recuperacion";
import { esperarRuta, irAPerfil } from "./ayudas-ruta";

export const TITULO_AVISO = "No podemos guardar en este navegador";

/** Nombres técnicos que nunca deben verse en el aviso ni en el modo temporal. */
export const TECNICO_TEMPORAL =
  /undefined|Error:|DOMException|SecurityError|MissingAPI|IndexedDB|IDBFactory|Dexie|fake-?indexeddb|no_disponible|desconocido/;

export type VarianteSinGuardar = "sin_api" | "security_error";

/**
 * Simula, ANTES de que cargue la app, un navegador que no deja guardar:
 * - "sin_api": `indexedDB` no existe (undefined);
 * - "security_error": `indexedDB.open` lanza DOMException SecurityError (ventana privada, datos
 *   del sitio bloqueados).
 * Respeta la bandera `window.__sinGuardar`: con `dejarGuardar(page)` el navegador vuelve a guardar
 * en ESA página (sirve para «Reintentar»). Solo afecta a esta página: otras pestañas del mismo
 * contexto ven el IndexedDB real, salvo que también se simulen.
 */
export async function simularSinGuardar(page: Page, variante: VarianteSinGuardar) {
  await page.addInitScript((v) => {
    const w = window as unknown as { __sinGuardar: boolean };
    w.__sinGuardar = true;
    if (v === "sin_api") {
      const original = window.indexedDB;
      Object.defineProperty(window, "indexedDB", {
        configurable: true,
        get: () => (w.__sinGuardar ? undefined : original),
      });
      return;
    }
    const abrir = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (this: IDBFactory, ...a: [string, number?]) {
      if (w.__sinGuardar) throw new DOMException("acceso denegado", "SecurityError");
      return abrir.apply(this, a);
    };
  }, variante);
}

/** El navegador de esta página vuelve a dejar guardar (sin recargar). */
export const dejarGuardar = (page: Page) =>
  page.evaluate(() => {
    (window as unknown as { __sinGuardar: boolean }).__sinGuardar = false;
  });

export const tituloAviso = (page: Page) => page.getByRole("heading", { name: TITULO_AVISO });
export const botonUsarSinGuardar = (page: Page) => accion(page, /^Usar sin guardar$/);
export const botonReintentarAviso = (page: Page) => accion(page, /^Reintentar$/);

/** La franja fija del modo temporal. */
export const franja = (page: Page): Locator =>
  page.getByRole("status").filter({ hasText: "Modo sin guardar" });
export const enlaceRespaldoFranja = (page: Page) =>
  franja(page).getByRole("link", { name: "Guardar un respaldo" });

/** Espera el aviso completo: título con foco, explicación en alert y los dos botones. */
export async function esperarAviso(page: Page) {
  await expect(tituloAviso(page)).toBeVisible();
  await expect(tituloAviso(page)).toBeFocused();
  await expect(page.getByRole("alert").filter({ hasText: /\S/ }).first()).toBeVisible();
  await expect(botonUsarSinGuardar(page)).toBeVisible();
  await expect(botonReintentarAviso(page)).toBeVisible();
  // No es la recuperación: no se ofrece borrar ni recuperar.
  await expect(botonEmpezarDeCero(page)).toHaveCount(0);
  await expect(botonRecuperar(page)).toHaveCount(0);
}

/** Toca «Usar sin guardar» y espera la Bienvenida con la franja. */
export async function entrarSinGuardar(page: Page) {
  await botonUsarSinGuardar(page).click();
  await expect(bienvenida(page)).toBeVisible();
  await expect(franja(page)).toBeVisible();
  await expect(tituloAviso(page)).toHaveCount(0);
}

/** Abre la app (con la simulación ya puesta), espera el aviso y entra al modo temporal. */
export async function abrirEnTemporal(page: Page, ruta = "/") {
  await page.goto(ruta);
  await esperarAviso(page);
  await entrarSinGuardar(page);
}

/**
 * En «Crea tu perfil» (ya abierta): escribe el apodo, toca Listo y espera «¡Perfil creado!».
 * En el modo temporal todo se navega con toques: `page.goto` recargaría y borraría la memoria.
 */
export async function crearAqui(page: Page, apodo: string) {
  await expect(page.getByRole("heading", { level: 2, name: "Crea tu perfil" })).toBeVisible();
  await page.getByLabel("Tu apodo").fill(apodo);
  await page.getByRole("button", { name: "Listo" }).click();
  await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toBeVisible();
}

/** Desde «¡Perfil creado!», «Más tarde» a la ruta de ese perfil, y de ahí a su pestaña Perfil (Bolt 018). */
export async function continuarAlInicio(page: Page, apodo: string) {
  await accion(page, "Más tarde").click();
  await esperarInicio(page, apodo);
}

/** Espera la ruta en /inicio y abre la pestaña Perfil con ese apodo (Bolt 017). */
export async function esperarInicio(page: Page, apodo: string) {
  await esperarRuta(page);
  await irAPerfil(page, apodo);
}

/** Desde la Bienvenida: «Empezar» → crear → «Continuar» → inicio. */
export async function crearPrimero(page: Page, apodo: string) {
  await accion(page, "Empezar").click();
  await crearAqui(page, apodo);
  await continuarAlInicio(page, apodo);
}

/** Desde Perfil: «Cambiar de perfil» → (con varios, «+ Nuevo perfil») → crear → ruta → Perfil. */
export async function crearOtro(page: Page, apodo: string) {
  await accion(page, "Cambiar de perfil").click();
  const nuevo = accion(page, /Nuevo perfil/);
  const titulo = page.getByRole("heading", { level: 2, name: "Crea tu perfil" });
  await expect(titulo.or(nuevo)).toBeVisible();
  if (await nuevo.isVisible()) await nuevo.click();
  await crearAqui(page, apodo);
  await continuarAlInicio(page, apodo);
}

/** Registra los cuadros que pide la página (p. ej. «beforeunload») y los acepta. */
export function vigilarDialogos(page: Page): string[] {
  const tipos: string[] = [];
  page.on("dialog", (d) => {
    tipos.push(d.type());
    void d.accept();
  });
  return tipos;
}

/** Cierra la pestaña como la persona (pasando por beforeunload) y espera a que se cierre. */
export async function cerrarComoPersona(page: Page) {
  const cerrada = page.waitForEvent("close");
  await page.close({ runBeforeUnload: true });
  await cerrada;
}

export type AlmacenReal = { bases: string[]; local: number };

/**
 * Lo que quedó guardado de verdad en el navegador para este sitio, mirado desde OTRA pestaña del
 * mismo contexto, sin simulación y sin la app (un archivo estático).
 */
export async function almacenReal(context: BrowserContext): Promise<AlmacenReal> {
  const p = await context.newPage();
  try {
    await p.goto(PAGINA_SIN_APP);
    return await p.evaluate(async () => ({
      bases: (await indexedDB.databases()).map((b) => b.name ?? ""),
      local: localStorage.length,
    }));
  } finally {
    await p.close();
  }
}
