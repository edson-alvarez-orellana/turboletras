// @QA Bolt 024: ayudas de las pruebas E2E de la meta diaria y los resultados de los juegos (no es
// una prueba). Plan: docs/bolts/024-meta-diaria-y-juegos.md. Reutiliza las de los Bolts 017 a 023.
//
// Nombres de interfaz fijados para @Builder (texto exacto):
// - RUTA (/inicio), junto a 🔥 y ⭐: un contador con role="img" y
//     aria-label «N de M minutos de tu meta de hoy» (N = minutos de hoy, M = meta_diaria_min),
//   que muestra a la vista 🎯 y, en móvil, «N/M min de hoy»; en escritorio (1280 px) puede decir
//   «Meta de hoy: N de M minutos» (con una barra). Las pruebas usan el primero visible y aceptan
//   las dos formas. Se lee fresco al entrar a la ruta; al día siguiente vuelve a 0.
// - RESULTADO (lecturas con resultado, test de lectura, «Encuentra tu renglón» y «Dedo y lápiz»):
//   dentro de la franja data-testid="premio" del Bolt 023, la línea
//     «🎯 ¡Cumpliste tu meta de hoy! +10 XP»
//   SOLO en la actividad que cumple la meta (una vez por día). La línea «+N XP» de la franja es la
//   XP de la actividad, sin los 10 de la meta (Premio.xp_ganado); ⭐ en la ruta suma las dos.
// - «Encuentra tu renglón» y «Dedo y lápiz» muestran esa franja en «¡Lección completada!» (arreglo
//   del revisor del Bolt 023): «+10 XP» la primera vez y «🔥 Racha: N días» si subió; repetidos ya
//   completados el mismo día, sin XP ni racha, la franja no aparece. Si guardar falla, no aparece.
import { expect, type Locator, type Page } from "@playwright/test";

export const LINEA_META = "🎯 ¡Cumpliste tu meta de hoy! +10 XP";
/** La línea de la meta como patrón (el 🎯 puede ir en un span aparte). */
export const lineaMeta = /🎯\s*¡Cumpliste tu meta de hoy!\s*\+10 XP/;

/** Nombre accesible del contador de la meta. */
export const nombreMeta = (n: number, m: number) => `${n} de ${m} minutos de tu meta de hoy`;

/** El contador de la meta (el primero visible), sea cual sea el número. */
export const contadorMeta = (page: Page): Locator =>
  page
    .getByRole("img", { name: /^\d+ de \d+ minutos de tu meta de hoy$/ })
    .filter({ visible: true })
    .first();

/** Espera a que la ruta muestre N de M minutos, con 🎯 y los números a la vista. */
export async function verMeta(page: Page, n: number, m: number) {
  const c = contadorMeta(page);
  await expect(c).toHaveAccessibleName(nombreMeta(n, m));
  await expect(c).toContainText("🎯");
  await expect(c).toContainText(
    new RegExp(
      `(^|\\D)${n}\\s*/\\s*${m}\\s*min de hoy|Meta de hoy:\\s*${n}\\s*de\\s*${m}\\s*minutos`,
    ),
  );
}

export type FilaJuego = Record<string, unknown>;

/** Las filas de resultados_juego tal como quedaron (ordenadas por creado_en). */
export async function resultadosJuego(page: Page): Promise<FilaJuego[]> {
  const filas = await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((ok, mal) => {
      const req = indexedDB.open("lectura_datos");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    if (!db.objectStoreNames.contains("resultados_juego")) {
      db.close();
      throw new Error("La base no tiene la tabla resultados_juego (esquema v2)");
    }
    const todas: Record<string, unknown>[] = await new Promise((ok, mal) => {
      const r = db.transaction("resultados_juego").objectStore("resultados_juego").getAll();
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
    });
    db.close();
    return todas;
  });
  return filas.sort((a, b) => String(a.creado_en).localeCompare(String(b.creado_en)));
}

/**
 * Siembra minutos de hoy (o del día de `creado_en`) como un resultado de juego ya guardado, sin
 * XP ni racha. La base debe existir con el esquema v2 (la app ya abrió).
 */
export async function sembrarMinutos(page: Page, perfilId: string, ms: number, creado_en: string) {
  await page.evaluate(
    async ({ perfilId, ms, creado_en }) => {
      const db: IDBDatabase = await new Promise((ok, mal) => {
        const req = indexedDB.open("lectura_datos");
        req.onsuccess = () => ok(req.result);
        req.onerror = () => mal(req.error);
      });
      const tx = db.transaction("resultados_juego", "readwrite");
      tx.objectStore("resultados_juego").add({
        id: `sembrado-${Math.random().toString(36).slice(2)}`,
        perfil_id: perfilId,
        leccion_id: "u1-l3",
        juego: "dedo_y_lapiz",
        puntaje: 0,
        total: null,
        duracion_ms: ms,
        creado_en,
      });
      await new Promise<void>((ok, mal) => {
        tx.oncomplete = () => ok();
        tx.onerror = () => mal(tx.error);
        tx.onabort = () => mal(tx.error);
      });
      db.close();
    },
    { perfilId, ms, creado_en },
  );
}

/** El día local (AAAA-MM-DD) de una fecha-hora ISO, con la zona de la página. */
export const diaLocalEn = (page: Page, iso: string) =>
  page.evaluate((x) => {
    const f = new Date(x);
    const dos = (n: number) => String(n).padStart(2, "0");
    return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
  }, iso);
