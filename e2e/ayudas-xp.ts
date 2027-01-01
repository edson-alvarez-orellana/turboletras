// @QA Bolt 023: ayudas de las pruebas E2E de XP y racha (no es una prueba). Plan:
// docs/bolts/023-xp-y-racha.md. Reutiliza las de los Bolts 017 a 022.
//
// Nombres de interfaz fijados para @Builder (texto exacto):
// - RUTA (/inicio), arriba, dos contadores, cada uno un elemento con role="img" y aria-label:
//     racha: «N días de racha» (singular «1 día de racha»; con 0, «0 días de racha»), que muestra a
//            la vista 🔥 y el número N (el de rachaVisible con el día local de hoy);
//     XP:    «N XP», que muestra a la vista ⭐ y el número N (xp_total del perfil).
//   En escritorio pueden repetirse en la columna derecha: las pruebas usan el primero visible.
//   Se actualizan al volver a la ruta tras una lección (sin recargar).
// - RESULTADO de una lectura o lección con pantalla de resultado (Luciérnaga y las demás lecturas
//   con mini test, y «Tus resultados» del test de lectura): una franja data-testid="premio" bajo
//   el resultado, SOLO si guardar funcionó. Dentro, en este orden:
//     «+N XP» si xp_ganado > 0; «No sumaste XP esta vez: la próxima sí» si no aprobó (xp_ganado 0);
//     «🔥 Racha: N días» (singular «🔥 Racha: 1 día») si racha_subio;
//     «Usaste tu día de gracia de esta semana: tu racha sigue» si uso_gracia.
//   Si guardar falla: no hay franja ni ningún «XP» o «Racha» en la pantalla.
// - Las pantallas sin resultado propio («Detective de hábitos», «Mi meta») vuelven a la ruta como
//   antes; lo ganado se ve en el contador ⭐.
import { expect, type Locator, type Page } from "@playwright/test";
import { tablas } from "./ayudas-luciernaga";

export const SIN_XP = "No sumaste XP esta vez: la próxima sí";
export const GRACIA = "Usaste tu día de gracia de esta semana: tu racha sigue";

/** Nombre accesible del contador de racha. */
export const nombreRacha = (n: number) => (n === 1 ? "1 día de racha" : `${n} días de racha`);
/** Nombre accesible del contador de XP. */
export const nombreXp = (n: number) => `${n} XP`;
/** Línea de racha de la franja del resultado, como patrón (el 🔥 puede ir en un span aparte). */
export const lineaRacha = (n: number) =>
  new RegExp(`🔥\\s*Racha:\\s*${n}\\s*${n === 1 ? "día(?!s)" : "días"}`);

/** Cualquier contador de racha (visible), sea cual sea el número. */
export const contadorRachaCualquiera = (page: Page): Locator =>
  page
    .getByRole("img", { name: /^\d+ días? de racha$/ })
    .filter({ visible: true })
    .first();
/** Cualquier contador de XP (visible), sea cual sea el número. */
export const contadorXpCualquiera = (page: Page): Locator =>
  page
    .getByRole("img", { name: /^\d+ XP$/ })
    .filter({ visible: true })
    .first();

/** Espera a que la ruta muestre esa racha y esa XP, con el ícono y el número a la vista. */
export async function verContadores(page: Page, racha: number, xp: number) {
  await expect(contadorRachaCualquiera(page)).toHaveAccessibleName(nombreRacha(racha));
  await expect(contadorXpCualquiera(page)).toHaveAccessibleName(nombreXp(xp));
  const r = contadorRachaCualquiera(page);
  const x = contadorXpCualquiera(page);
  await expect(r).toContainText("🔥");
  await expect(r).toContainText(new RegExp(`(^|\\D)${racha}(?!\\d)`));
  await expect(x).toContainText("⭐");
  await expect(x).toContainText(new RegExp(`(^|\\D)${xp}(?!\\d)`));
}

/** La franja de lo ganado en el resultado. */
export const premio = (page: Page) => page.getByTestId("premio");

/** El perfil (el único de la base) tal como quedó guardado. */
export async function perfilGuardado(page: Page): Promise<Record<string, unknown>> {
  const t = await tablas(page);
  expect(t.perfiles, "un solo perfil en la base").toHaveLength(1);
  return t.perfiles[0] as Record<string, unknown>;
}

/**
 * Instala el reloj simulado en una fecha-hora LOCAL (con la zona fijada en la prueba). Debe ir
 * antes de cargar la página.
 */
export async function relojEn(page: Page, isoConZona: string) {
  await page.clock.install({ time: new Date(isoConZona) });
}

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

/** El elemento queda entero dentro del ancho de la ventana (sin cortarse ni salirse). */
export async function dentroDelAncho(l: Locator): Promise<boolean> {
  return l.evaluate((el) => {
    const r = el.getBoundingClientRect();
    // clientWidth es 0 en los elementos en línea: ahí solo cuenta la caja.
    const sinCorte = el.clientWidth === 0 || el.scrollWidth <= el.clientWidth + 1;
    return r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1 && sinCorte;
  });
}
