// @QA Bolt 017: ayudas de las pruebas E2E de la ruta del curso y la pestaña Perfil (no es una prueba).
// Selectores fijados para @Builder (docs/bolts/017-ruta-y-progreso.md):
// - /inicio muestra la ruta, con el título de pantalla h2 «Unidad 0: Punto de partida» (foco al abrir);
// - cada lección es un botón (o enlace) con nombre accesible «<título>, <hecha|actual|bloqueada>»;
// - tocar uno bloqueado muestra en un role="status" «Termina la lección anterior para abrir esta»;
// - la franja «Unidad 1: Guía visual. Llega pronto» es texto visible, sin nodos;
// - navegación: un `nav` con nombre accesible «Principal» con los enlaces «Ruta» y «Perfil»;
// - /perfil conserva lo que antes había en /inicio, con el título h2 «Tu perfil», el apodo, el
//   avatar (data-testid="avatar-inicio", se conserva el nombre) y las mismas acciones;
// - /leccion/<id> muestra «En preparación» y «Volver a la ruta» (lleva a /inicio).
// Bolt 018: /leccion/u0-l1 ya es el test de lectura (ver e2e/ayudas-test-lectura.ts).
// Bolt 019: /leccion/u0-l2 es el detective de hábitos y /leccion/u0-l3 «Mi meta» (ver
// e2e/ayudas-habitos.ts). «En preparación» queda solo para lecciones futuras.
// Bolt 020: la Unidad 1 «Guía visual» ya tiene 4 lecciones (siempre a la vista, bloqueadas hasta
// terminar la Unidad 0; su título va como h3 «Unidad 1: Guía visual») y la franja «Llega pronto» pasa
// a la Unidad 2: «Unidad 2: Adiós a las regresiones. Llega pronto». /leccion/u1-l1 es Luciérnaga
// (ver e2e/ayudas-luciernaga.ts); u1-l2 a u1-l4 muestran «En preparación».
// Bolt 021: u1-l2 es «Encuentra tu renglón» y u1-l3 «Dedo y lápiz» (ver e2e/ayudas-renglon-y-papel.ts);
// solo u1-l4 («Capítulo guiado») sigue en «En preparación».
import { expect, type Locator, type Page } from "@playwright/test";
import { accion } from "./ayudas-perfiles";

export const TITULO_RUTA = "Unidad 0: Punto de partida";
export const TITULO_PERFIL = "Tu perfil";
export const TITULO_UNIDAD_1 = "Unidad 1: Guía visual";
export const FRANJA_UNIDAD_2 = "Unidad 2: Adiós a las regresiones. Llega pronto";
/** La franja de antes (Bolt 017): ya no debe verse. */
export const FRANJA_UNIDAD_1_VIEJA = "Unidad 1: Guía visual. Llega pronto";
export const AVISO_BLOQUEADA = "Termina la lección anterior para abrir esta";
export const EN_PREPARACION = "En preparación";

export type EstadoNodo = "hecha" | "actual" | "bloqueada";
export const ESTADOS: EstadoNodo[] = ["hecha", "actual", "bloqueada"];

/** Las lecciones de la Unidad 0, en orden (src/contenido/curso.ts). */
export const LECCIONES_U0 = [
  { id: "u0-l1", titulo: "Test de lectura" },
  { id: "u0-l2", titulo: "Detective de hábitos" },
  { id: "u0-l3", titulo: "Mi meta" },
] as const;
/** Las lecciones de la Unidad 1, en orden (src/contenido/curso.json, Bolt 020). */
export const LECCIONES_U1 = [
  { id: "u1-l1", titulo: "Luciérnaga" },
  { id: "u1-l2", titulo: "Encuentra tu renglón" },
  { id: "u1-l3", titulo: "Dedo y lápiz" },
  { id: "u1-l4", titulo: "Capítulo guiado" },
] as const;
export type TituloLeccion =
  (typeof LECCIONES_U0)[number]["titulo"] | (typeof LECCIONES_U1)[number]["titulo"];

/**
 * Completa una lista de nodos de la Unidad 0 («título, estado», como los de `nodosEnOrden`) con los
 * de la Unidad 1 que deben venir detrás: con la Unidad 0 toda hecha, Luciérnaga es la actual y las
 * otras tres bloqueadas; si no, las cuatro bloqueadas. Si la lista ya trae nodos de la Unidad 1, la
 * devuelve igual.
 */
export function conUnidad1(nodosU0: string[]): string[] {
  const titulosU1 = LECCIONES_U1.map((l) => l.titulo as string);
  if (nodosU0.some((n) => titulosU1.some((t) => n.startsWith(`${t}, `)))) return nodosU0;
  const u0Hecha =
    nodosU0.length === LECCIONES_U0.length && nodosU0.every((n) => n.endsWith(", hecha"));
  return [
    ...nodosU0,
    ...LECCIONES_U1.map((l, i) => `${l.titulo}, ${u0Hecha && i === 0 ? "actual" : "bloqueada"}`),
  ];
}

const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const tituloRuta = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TITULO_RUTA, exact: true });
export const tituloPerfil = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TITULO_PERFIL, exact: true });

export const navPrincipal = (page: Page) => page.getByRole("navigation", { name: "Principal" });
export const enlaceRuta = (page: Page) =>
  navPrincipal(page).getByRole("link", { name: "Ruta", exact: true });
export const enlacePerfil = (page: Page) =>
  navPrincipal(page).getByRole("link", { name: "Perfil", exact: true });

/** El nodo de una lección en un estado concreto (botón o enlace). */
export function nodo(page: Page, titulo: TituloLeccion, estado: EstadoNodo): Locator {
  const nombre = `${titulo}, ${estado}`;
  return page
    .getByRole("button", { name: nombre, exact: true })
    .or(page.getByRole("link", { name: nombre, exact: true }));
}

/** El nodo de una lección, esté como esté. */
export function nodoCualquiera(page: Page, titulo: TituloLeccion): Locator {
  const patron = new RegExp(`^${escapar(titulo)}, (hecha|actual|bloqueada)$`);
  return page.getByRole("button", { name: patron }).or(page.getByRole("link", { name: patron }));
}

/** Los nodos de la ruta, en el orden del documento, como «título, estado». */
export async function nodosEnOrden(page: Page): Promise<string[]> {
  const arbol = await page.locator("body").ariaSnapshot();
  const salida: string[] = [];
  for (const m of arbol.matchAll(/- (?:button|link) "([^"]+), (hecha|actual|bloqueada)"/g))
    salida.push(`${m[1]}, ${m[2]}`);
  return salida;
}

export const avisoBloqueada = (page: Page) =>
  page.getByRole("status").filter({ hasText: AVISO_BLOQUEADA });
export const franjaUnidad2 = (page: Page) => page.getByText(FRANJA_UNIDAD_2, { exact: true });
export const tituloUnidad1 = (page: Page) =>
  page.getByRole("heading", { name: TITULO_UNIDAD_1, exact: true });
export const enPreparacion = (page: Page) => page.getByText(EN_PREPARACION).first();
export const volverALaRuta = (page: Page) => accion(page, "Volver a la ruta");

/** Está en /inicio con la ruta pintada. */
export async function esperarRuta(page: Page) {
  await expect(page).toHaveURL(/\/inicio$/);
  await expect(tituloRuta(page)).toBeVisible();
}

/** Desde cualquier pantalla con la barra: toca «Perfil» y espera la pestaña con el apodo. */
export async function irAPerfil(page: Page, apodo?: string) {
  await enlacePerfil(page).click();
  await expect(page).toHaveURL(/\/perfil$/);
  await expect(tituloPerfil(page)).toBeVisible();
  if (apodo) await expect(page.getByRole("main").getByText(apodo, { exact: true })).toBeVisible();
}

/** Desde la pestaña Perfil (o cualquier pantalla con la barra): toca «Ruta». */
export async function irARuta(page: Page) {
  await enlaceRuta(page).click();
  await esperarRuta(page);
}

/**
 * Tras un «Volver» que antes llevaba al inicio: el plan no fija si ahora vuelve a la ruta (/inicio)
 * o a la pestaña Perfil (/perfil), así que se aceptan las dos. Nunca a otra pantalla ni a una vacía.
 */
export async function volvioARutaOPerfil(page: Page) {
  await expect(page).toHaveURL(/\/(inicio|perfil)$/);
  await expect(tituloRuta(page).or(tituloPerfil(page))).toBeVisible();
}

/** Deja abierta la pestaña Perfil, estés en la ruta o ya en Perfil. */
export async function asegurarPerfil(page: Page, apodo?: string) {
  await expect(tituloRuta(page).or(tituloPerfil(page))).toBeVisible();
  if (await tituloRuta(page).isVisible()) await irAPerfil(page, apodo);
  else if (apodo)
    await expect(page.getByRole("main").getByText(apodo, { exact: true })).toBeVisible();
}

/** El id que `sembrarPerfiles` le da al perfil en la posición `i` (ver ayudas-perfiles.ts). */
export function idSembrado(apodo: string, i: number): string {
  const normal = apodo
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\W+/g, "_");
  return `id-${normal}-${i}`;
}

export type FilaProgresoSembrada = {
  leccion_id: string;
  estado?: string;
  mejor_comprension?: number | null;
  intentos?: number;
  completada_en?: string | null;
};

/**
 * Escribe filas en `progreso_leccion` con la API nativa de IndexedDB (como si las hubiera guardado
 * una lección de los Bolts 018 y 019). Por defecto, cada fila queda «completada».
 */
export async function sembrarProgreso(page: Page, perfilId: string, filas: FilaProgresoSembrada[]) {
  await page.evaluate(
    async ({ perfilId, filas }) => {
      const db: IDBDatabase = await new Promise((ok, mal) => {
        const req = indexedDB.open("lectura_datos");
        req.onsuccess = () => ok(req.result);
        req.onerror = () => mal(req.error);
      });
      const tx = db.transaction("progreso_leccion", "readwrite");
      for (const f of filas) {
        const estado = f.estado ?? "completada";
        tx.objectStore("progreso_leccion").put({
          perfil_id: perfilId,
          leccion_id: f.leccion_id,
          estado,
          // Un null explícito se respeta (lecciones sin comprensión, como las de la Unidad 1).
          mejor_comprension:
            f.mejor_comprension === undefined
              ? estado === "completada"
                ? 80
                : null
              : f.mejor_comprension,
          intentos: f.intentos ?? 1,
          completada_en:
            f.completada_en ?? (estado === "completada" ? "2026-12-31T10:00:00.000Z" : null),
        });
      }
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

/** Todas las filas de `progreso_leccion` tal como están en la base. */
export async function leerProgreso(page: Page): Promise<Record<string, unknown>[]> {
  return page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((ok, mal) => {
      const req = indexedDB.open("lectura_datos");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    const filas = await new Promise<Record<string, unknown>[]>((ok, mal) => {
      const r = db.transaction("progreso_leccion").objectStore("progreso_leccion").getAll();
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
    });
    db.close();
    return filas;
  });
}

/**
 * Antes de que cargue la app: cualquier lectura de la tabla `progreso_leccion` falla (como un
 * disco que responde mal solo ahí). Las demás tablas funcionan, así que la app abre y la falla
 * aparece justo al pedir el progreso.
 */
export async function romperLecturaDeProgreso(page: Page) {
  await page.addInitScript(() => {
    const romper = (proto: object, almacen: (t: unknown) => string, metodos: string[]) => {
      const p = proto as Record<string, (...a: unknown[]) => unknown>;
      for (const m of metodos) {
        const original = p[m];
        if (typeof original !== "function") continue;
        p[m] = function (this: unknown, ...a: unknown[]) {
          if (almacen(this) === "progreso_leccion")
            throw new DOMException("fallo de lectura", "UnknownError");
          return original.apply(this, a);
        };
      }
    };
    const lecturas = [
      "get",
      "getAll",
      "getAllKeys",
      "getKey",
      "count",
      "openCursor",
      "openKeyCursor",
    ];
    romper(IDBObjectStore.prototype, (t) => (t as IDBObjectStore).name, lecturas);
    romper(IDBIndex.prototype, (t) => (t as IDBIndex).objectStore.name, lecturas);
  });
}
