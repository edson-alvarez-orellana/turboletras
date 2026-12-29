// @QA Bolt 014: ayudas de las pruebas E2E de la pantalla «Lector de prueba» (no es una prueba).
import { expect, type Locator, type Page } from "@playwright/test";
import * as modTexto from "../src/features/lector/textoDePrueba";
import { agrupar } from "../src/motor/agrupar";
import { componerRenglones } from "../src/motor/renglones";
import type { PreferenciaLetra, Salto } from "../src/motor/tipos";
import { accion, sembrarPerfiles } from "./ayudas-perfiles";
import { entrarComo } from "./ayudas-respaldo";

export const NOMBRE_ENLACE = "Probar el lector (vista previa)";
export const enlaceLector = (page: Page) => accion(page, NOMBRE_ENLACE);
export const tituloLector = (page: Page) =>
  page.getByRole("heading", { name: "Lector de prueba", exact: true });

/** Los párrafos del texto de prueba (el contrato no fija el nombre de la exportación). */
export function parrafosDePrueba(): string[] {
  const v = Object.values(modTexto as Record<string, unknown>).find(
    (x) => Array.isArray(x) && x.length > 0 && x.every((p) => typeof p === "string"),
  );
  if (!v) throw new Error("textoDePrueba.ts no exporta un arreglo de párrafos");
  return v as string[];
}

/** Lo que el motor dice que debe verse: textos de grupos y de renglones. */
export function esperado(salto: Salto, letra: PreferenciaLetra) {
  const grupos = agrupar(parrafosDePrueba(), salto);
  const renglones = componerRenglones(grupos, salto, letra);
  return { grupos: grupos.map((g) => g.texto), renglones: renglones.map((r) => r.texto) };
}

/** El grupo de controles (radiogroup o fieldset/group) con ese nombre. */
export function grupoControl(page: Page, nombre: string): Locator {
  return page
    .getByRole("radiogroup", { name: nombre, exact: true })
    .or(page.getByRole("group", { name: nombre, exact: true }))
    .first();
}
export const grupoSalto = (page: Page) => grupoControl(page, "Salto");
export const grupoLetra = (page: Page) => grupoControl(page, "Tamaño de letra");

const PATRON_LETRA: Record<PreferenciaLetra, RegExp> = {
  pequena: /^pequeña/i,
  normal: /^normal/i,
  grande: /^grande/i,
};

/** Una opción (radio o botón) dentro de un grupo. */
export function opcion(grupo: Locator, nombre: RegExp): Locator {
  return grupo.getByRole("radio", { name: nombre }).or(grupo.getByRole("button", { name: nombre }));
}
export const opcionSalto = (page: Page, salto: Salto) =>
  opcion(grupoSalto(page), new RegExp(`^${salto}(\\s|$)`));
export const opcionLetra = (page: Page, letra: PreferenciaLetra) =>
  opcion(grupoLetra(page), PATRON_LETRA[letra]);

/** Elegida: radio marcado, o botón con aria-pressed / aria-checked. */
export async function estaElegida(l: Locator): Promise<boolean> {
  return l.evaluate(
    (e) =>
      (e as HTMLInputElement).checked === true ||
      e.getAttribute("aria-pressed") === "true" ||
      e.getAttribute("aria-checked") === "true",
  );
}

/** Elige una opción con el ratón (check en radios, click en botones). */
export async function elegir(l: Locator) {
  const esInput = await l.evaluate((e) => e.tagName === "INPUT");
  if (esInput) await l.check();
  else await l.click();
}

export type Lectura = {
  renglones: string[];
  grupos: string[];
  tamanos: number[];
  familia: string;
  /** Renglones que se salen de su contenedor o de la pantalla. */
  desbordados: string[];
  /** Renglones que ocupan más de una línea, o grupos partidos en dos. */
  partidos: string[];
  /** Ancho del renglón más largo dividido por el ancho disponible. */
  llenado: number;
  scrollHorizontal: boolean;
};

/** Lee lo que se ve: solo los renglones y grupos visibles (no el elemento oculto de medida). */
export async function leer(page: Page): Promise<Lectura> {
  return page.evaluate(() => {
    const visible = (e: Element) =>
      e.checkVisibility({ visibilityProperty: true, opacityProperty: true });
    const limpio = (t: string | null) => (t ?? "").replace(/\s+/g, " ").trim();
    const renglones = [...document.querySelectorAll('[data-testid="renglon"]')].filter(visible);
    const grupos = [...document.querySelectorAll('[data-testid="grupo"]')].filter(visible);
    const desbordados: string[] = [];
    const partidos: string[] = [];
    let llenado = 0;
    for (const r of renglones as HTMLElement[]) {
      const texto = limpio(r.textContent);
      const caja = r.getBoundingClientRect();
      const padre = r.parentElement?.getBoundingClientRect() ?? caja;
      const rango = document.createRange();
      rango.selectNodeContents(r);
      const contenido = rango.getBoundingClientRect();
      if (
        r.scrollWidth > r.clientWidth + 1 ||
        contenido.right > Math.max(caja.right, padre.right) + 1 ||
        contenido.right > innerWidth + 1 ||
        contenido.left < -1
      )
        desbordados.push(texto);
      const estilo = getComputedStyle(r);
      const fs = Number.parseFloat(estilo.fontSize);
      const lh = estilo.lineHeight === "normal" ? fs * 1.4 : Number.parseFloat(estilo.lineHeight);
      const tops = new Set(
        [...r.querySelectorAll('[data-testid="grupo"]')].flatMap((g) =>
          [...g.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top / 3)),
        ),
      );
      const gruposPartidos = [...r.querySelectorAll('[data-testid="grupo"]')].some(
        (g) => [...g.getClientRects()].filter((x) => x.width > 0).length > 1,
      );
      if (caja.height > lh * 1.5 || tops.size > 1 || gruposPartidos) partidos.push(texto);
      const disponible =
        r.clientWidth -
        Number.parseFloat(estilo.paddingLeft) -
        Number.parseFloat(estilo.paddingRight);
      if (disponible > 0) llenado = Math.max(llenado, contenido.width / disponible);
    }
    const primero = renglones[0];
    return {
      renglones: renglones.map((r) => limpio(r.textContent)),
      grupos: grupos.map((g) => limpio(g.textContent)),
      tamanos: renglones.map((r) => Number.parseFloat(getComputedStyle(r).fontSize)),
      familia: primero ? getComputedStyle(primero).fontFamily : "",
      desbordados,
      partidos,
      llenado,
      scrollHorizontal: document.documentElement.scrollWidth > innerWidth + 1,
    };
  });
}

/** Tamaño de letra del primer renglón visible (o vacío si no hay). */
async function tamanoActual(page: Page): Promise<string> {
  return page.evaluate(() => {
    const r = [...document.querySelectorAll('[data-testid="renglon"]')].find((e) =>
      e.checkVisibility({ visibilityProperty: true }),
    );
    return r ? getComputedStyle(r).fontSize : "";
  });
}

/**
 * Espera el estado listo: tipografía cargada, renglones dibujados y tamaño de letra estable
 * (la letra se calcula después de `document.fonts.ready` y se reescala con ResizeObserver).
 */
export async function esperarListo(page: Page) {
  await expect(page.getByTestId("renglon").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  let anterior = "";
  await expect
    .poll(
      async () => {
        const t = await tamanoActual(page);
        const estable = t !== "" && t === anterior;
        anterior = t;
        return estable;
      },
      { intervals: [150, 150, 250, 250, 400, 400, 800], timeout: 10_000 },
    )
    .toBe(true);
}

/** Espera a que el tamaño de letra cambie respecto de `antes` y luego quede estable. */
export async function esperarOtroTamano(page: Page, antes: number) {
  await expect
    .poll(async () => Number.parseFloat(await tamanoActual(page)), { timeout: 10_000 })
    .not.toBe(antes);
  await esperarListo(page);
}

/** Siembra un perfil, entra y abre «Lector de prueba» desde Inicio. */
export async function abrirLector(page: Page, apodo = "Mateo") {
  await sembrarPerfiles(page, [{ apodo }]);
  await irAlLector(page, apodo);
}

/** Con el perfil ya creado: entra y abre el lector desde Inicio. */
export async function irAlLector(page: Page, apodo = "Mateo") {
  await entrarComo(page, apodo);
  await enlaceLector(page).click();
  await expect(tituloLector(page)).toBeVisible();
  await esperarListo(page);
}

/** Registra errores de consola, errores de página, violaciones de CSP y pedidos a otros sitios. */
export async function vigilar(page: Page, origen: () => string) {
  const errores: string[] = [];
  const ajenas: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errores.push(m.text());
  });
  page.on("request", (r) => {
    const u = r.url();
    if (!u.startsWith(origen()) && !/^(data|blob):/.test(u)) ajenas.push(u);
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) =>
      console.error(`CSP: ${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  return { errores, ajenas };
}

/** Estado de Literata en la página. */
export async function estadoLiterata(page: Page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const caras = [...document.fonts].filter(
      (f) => f.family.replace(/["']/g, "").trim() === "Literata",
    );
    return {
      check: document.fonts.check("16px Literata"),
      cargada: caras.some((f) => f.status === "loaded"),
      recursos: performance
        .getEntriesByType("resource")
        .map((e) => e.name)
        .filter((n) => /\.woff2(\?|$)/.test(n)),
      origen: location.origin,
    };
  });
}
