// @QA Bolt 025: ayudas de las pruebas E2E de medallas y la pestaña Logros (no es una prueba). Plan:
// docs/bolts/025-medallas-y-logros.md. Reutiliza las de los Bolts 017 a 024.
//
// Nombres de interfaz fijados para @Builder (texto exacto; los íconos van con aria-hidden):
// - BARRA «Principal» (el mismo `nav` abajo en móvil y tableta, y a la izquierda en escritorio): tres
//   enlaces, en este orden, «Ruta» (/inicio), «Logros» (/logros) y «Perfil» (/perfil). El de la
//   pantalla abierta lleva aria-current="page"; los otros, no.
// - /logros sin perfil activo vuelve a la entrada «/» (sin perfiles: Bienvenida), como /perfil.
// - LOGROS (/logros): h2 «Logros» (con el foco al abrir), el texto «N de 8 medallas» y una lista
//   (role="list") con las 8 medallas del catálogo, en su orden. Cada medalla es un `li` con
//   aria-label:
//     ganada:    «<nombre>, ganada el <D> de <mes>»   (p. ej. «Racha de 3 días, ganada el 2 de enero»)
//     sin ganar: «<nombre>, aún no: <condición>»     (p. ej. «Leí sin ayuda, aún no: Termina una
//                                                     lectura sin el punto rojo.»)
//   y a la vista: el icono (aria-hidden="true", data-testid="icono-medalla"; es lo ÚNICO con
//   aria-hidden dentro del `li`: arreglo del revisor), el nombre y
//     ganada:    «✓ Ganada el <D> <mmm>» (mes corto: «ene», «feb»…; fecha LOCAL del dispositivo);
//     sin ganar: la condición y «Aún no»; el icono en gris (filter: grayscale).
//   Cada `li` lleva data-ganada="true" o "false".
//   Las filas con un id que no está en el catálogo no cuentan ni se muestran.
// - Al abrir la ruta o Logros se llama a revisarMedallas: lo que el historial ya cumple aparece
//   ganado, SIN anunciarlo (ningún «Nueva medalla» en la pantalla).
// - RESULTADO (franja data-testid="premio" del Bolt 023): una línea por cada medalla nueva,
//   «🏅 Nueva medalla: <nombre>», solo si guardar funcionó.
import { expect, type Locator, type Page } from "@playwright/test";
import { navPrincipal } from "./ayudas-ruta";

/** Las 8 medallas del catálogo, en orden (src/contenido/medallas.ts). */
export const MEDALLAS_E2E = [
  {
    id: "primera-lectura",
    icono: "📖",
    nombre: "Primera lectura",
    condicion: "Termina tu primera lectura.",
  },
  {
    id: "rapido-y-claro",
    icono: "⚡",
    nombre: "Rápido y claro",
    condicion: "Llega a 300 PPM con 80 % de comprensión o más.",
  },
  { id: "racha-3", icono: "🔥", nombre: "Racha de 3 días", condicion: "Lee 3 días seguidos." },
  { id: "racha-7", icono: "🌋", nombre: "Racha de 7 días", condicion: "Lee 7 días seguidos." },
  {
    id: "lei-sin-ayuda",
    icono: "🧭",
    nombre: "Leí sin ayuda",
    condicion: "Termina una lectura sin el punto rojo.",
  },
  {
    id: "comprension-perfecta",
    icono: "🎯",
    nombre: "Comprensión perfecta",
    condicion: "Responde bien las 5 preguntas.",
  },
  {
    id: "unidad-completada",
    icono: "🏁",
    nombre: "Unidad completada",
    condicion: "Termina todas las lecciones de una unidad.",
  },
  {
    id: "mejora-20",
    icono: "📈",
    nombre: "Mejora del 20 %",
    condicion: "Supera en un 20 % tu PPM efectiva del punto de partida.",
  },
] as const;
export type MedallaE2E = (typeof MEDALLAS_E2E)[number];
export type IdMedalla = MedallaE2E["id"];
export type NombreMedalla = MedallaE2E["nombre"];

export const TITULO_LOGROS = "Logros";
export const NUEVA_MEDALLA = "Nueva medalla";
export const lineaNuevaMedalla = (nombre: NombreMedalla) => `🏅 Nueva medalla: ${nombre}`;
export const conteo = (n: number) => `${n} de 8 medallas`;

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
const MESES_CORTOS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sept",
  "oct",
  "nov",
  "dic",
];

export const medalla = (id: IdMedalla): MedallaE2E => {
  const m = MEDALLAS_E2E.find((x) => x.id === id);
  if (!m) throw new Error(`medalla desconocida ${id}`);
  return m;
};
/** Nombre accesible de una medalla ganada el día local `dia` (AAAA-MM-DD). */
export function nombreGanada(id: IdMedalla, dia: string): string {
  const [, mes, d] = dia.split("-").map(Number);
  return `${medalla(id).nombre}, ganada el ${d} de ${MESES[(mes ?? 1) - 1]}`;
}
/** Nombre accesible de una medalla sin ganar. */
export const nombreSinGanar = (id: IdMedalla) =>
  `${medalla(id).nombre}, aún no: ${medalla(id).condicion}`;
/** Lo que se ve en una ganada: «✓ Ganada el 2 ene». El mes de septiembre se acepta «sep» o «sept». */
export function estadoGanada(dia: string): RegExp {
  const [, mes, d] = dia.split("-").map(Number);
  const corto = MESES_CORTOS[(mes ?? 1) - 1] ?? "";
  const mesRe = corto === "sept" ? "sept?" : corto;
  return new RegExp(`✓\\s*Ganada el ${d} ${mesRe}\\.?(?![a-z])`);
}

// ---------- Selectores ----------

export const enlaceLogros = (page: Page) =>
  navPrincipal(page).getByRole("link", { name: "Logros", exact: true });
export const tituloLogros = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TITULO_LOGROS, exact: true });
export const listaMedallas = (page: Page) =>
  page
    .getByRole("main")
    .getByRole("list")
    .filter({ has: page.getByTestId("icono-medalla") });
/** El `li` de una medalla, sea cual sea su estado. */
export function tarjetaMedalla(page: Page, id: IdMedalla): Locator {
  const nombre = medalla(id).nombre.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return page.getByRole("listitem", { name: new RegExp(`^${nombre}, (ganada el|aún no:)`) });
}

/** Desde una pantalla con la barra: toca «Logros» y espera la pestaña. */
export async function irALogros(page: Page) {
  await enlaceLogros(page).click();
  await esperarLogros(page);
}
export async function esperarLogros(page: Page) {
  await expect(page).toHaveURL(/\/logros$/);
  await expect(tituloLogros(page)).toBeVisible();
}

/** Los nombres accesibles de las 8 tarjetas, en el orden del documento. */
export async function nombresEnOrden(page: Page): Promise<string[]> {
  return listaMedallas(page)
    .getByRole("listitem")
    .evaluateAll((lis) => lis.map((li) => li.getAttribute("aria-label") ?? ""));
}

/** Comprueba una medalla ganada: color, nombre, fecha local y nombre accesible. */
export async function verGanada(page: Page, id: IdMedalla, dia: string) {
  const t = tarjetaMedalla(page, id);
  await expect(t).toHaveAccessibleName(nombreGanada(id, dia));
  await expect(t).toHaveAttribute("data-ganada", "true");
  await expect(t).toContainText(medalla(id).nombre);
  await expect(t).toContainText(estadoGanada(dia));
  await expect(t).not.toContainText("Aún no");
  const icono = t.getByTestId("icono-medalla");
  await expect(icono).toHaveAttribute("aria-hidden", "true");
  await expect(icono).toContainText(medalla(id).icono);
  expect(await icono.evaluate((e) => getComputedStyle(e).filter), `${id}: a color`).not.toMatch(
    /grayscale/,
  );
}

/** Comprueba una medalla sin ganar: gris, condición, «Aún no» y nombre accesible. */
export async function verSinGanar(page: Page, id: IdMedalla) {
  const t = tarjetaMedalla(page, id);
  await expect(t).toHaveAccessibleName(nombreSinGanar(id));
  await expect(t).toHaveAttribute("data-ganada", "false");
  await expect(t).toContainText(medalla(id).nombre);
  await expect(t).toContainText(medalla(id).condicion);
  await expect(t).toContainText("Aún no");
  await expect(t).not.toContainText(/Ganada/);
  const icono = t.getByTestId("icono-medalla");
  await expect(icono).toHaveAttribute("aria-hidden", "true");
  expect(await icono.evaluate((e) => getComputedStyle(e).filter), `${id}: en gris`).toMatch(
    /grayscale/,
  );
}

// ---------- Datos ----------

/** Escribe filas en `medallas_perfil` con la API nativa (como las de un respaldo o de antes). */
export async function sembrarMedallas(
  page: Page,
  perfilId: string,
  filas: { medalla_id: string; obtenida_en: string }[],
) {
  await page.evaluate(
    async ({ perfilId, filas }) => {
      const db: IDBDatabase = await new Promise((ok, mal) => {
        const req = indexedDB.open("lectura_datos");
        req.onsuccess = () => ok(req.result);
        req.onerror = () => mal(req.error);
      });
      const tx = db.transaction("medallas_perfil", "readwrite");
      for (const f of filas) tx.objectStore("medallas_perfil").put({ perfil_id: perfilId, ...f });
      await new Promise<void>((ok, mal) => {
        tx.oncomplete = () => ok();
        tx.onerror = () => mal(tx.error);
        tx.onabort = () => mal(tx.error);
      });
      db.close();
    },
    { perfilId, filas },
  );
}

/** Las filas de `medallas_perfil` tal como están en la base. */
export async function leerMedallas(page: Page): Promise<Record<string, unknown>[]> {
  return page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((ok, mal) => {
      const req = indexedDB.open("lectura_datos");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    const filas = await new Promise<Record<string, unknown>[]>((ok, mal) => {
      const r = db.transaction("medallas_perfil").objectStore("medallas_perfil").getAll();
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
    });
    db.close();
    return filas;
  });
}
/** Los ids de las medallas guardadas, ordenados. */
export const idsGuardados = async (page: Page) =>
  (await leerMedallas(page)).map((f) => String(f.medalla_id)).sort();
