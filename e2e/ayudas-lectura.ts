// @QA Bolt 015: ayudas de las pruebas E2E del modo lectura (punto rojo, avance manual, pausa y
// cronómetro) en «Lector de prueba» (no es una prueba).
//
// Nombres de interfaz fijados para @Builder:
// - Botones (role button, nombre accesible exacto): «Empezar a leer», «Siguiente», «Atrás», «Pausa»,
//   «Seguir leyendo», «Salir», «Leer otra vez» y «Volver» (este último puede ser enlace o botón).
//   Las flechas ▶ y ◀ y los íconos ✕ y ⏸ quedan fuera del nombre (aria-hidden o aria-label).
// - El contenedor del texto en modo lectura: data-testid="texto-lector". Contiene los párrafos, los
//   renglones y los grupos; tocarlo avanza un grupo.
// - El punto: data-testid="punto", con aria-hidden="true"; su color es su background-color.
// - Los grupos siguen con data-testid="grupo"; el actual lleva data-actual="true" (solo uno).
// - Progreso: role="progressbar" con aria-valuenow (grupo actual, desde 1), aria-valuemax (total) y
//   aria-valuetext «N de total».
// - Pausa: el texto queda tapado (oculto con visibility/opacity/display, o cubierto por un aviso) y
//   se ve el botón «Seguir leyendo».
// - Fin: encabezado «¡Terminaste!» y el texto «Leíste el texto en m:ss».
// - La página que se desplaza es la ventana (window.scrollY), como dice el contrato.
import { expect, type Locator, type Page } from "@playwright/test";

export const boton = (page: Page, nombre: string) =>
  page.getByRole("button", { name: nombre, exact: true });

export const botonEmpezar = (page: Page) => boton(page, "Empezar a leer");
export const botonSiguiente = (page: Page) => boton(page, "Siguiente");
export const botonAtras = (page: Page) => boton(page, "Atrás");
export const botonPausa = (page: Page) => boton(page, "Pausa");
/** Puede haber más de uno (el de la barra y el del aviso): cualquiera sirve. */
export const botonSeguir = (page: Page) => boton(page, "Seguir leyendo").first();
export const botonSalir = (page: Page) => boton(page, "Salir");
export const botonLeerOtraVez = (page: Page) => boton(page, "Leer otra vez");
export const botonVolverFin = (page: Page) =>
  page
    .getByRole("button", { name: /^Volver$/ })
    .or(page.getByRole("link", { name: /^Volver$/ }))
    .first();

export const textoLector = (page: Page) => page.getByTestId("texto-lector");
export const punto = (page: Page) => page.getByTestId("punto");
export const progreso = (page: Page) => page.getByRole("progressbar");
export const tituloFin = (page: Page) => page.getByRole("heading", { name: "¡Terminaste!" });

/** Toca «Empezar a leer» y espera el punto. */
export async function empezar(page: Page) {
  await botonEmpezar(page).click();
  await expect(punto(page)).toBeVisible();
  await expect(textoLector(page)).toBeVisible();
}

export type Actual = { indice: number; texto: string; marcados: number; total: number };

/** El grupo actual según el DOM: posición entre los grupos del texto y su texto. */
export async function grupoActual(page: Page): Promise<Actual> {
  return page.evaluate(() => {
    const raiz = document.querySelector('[data-testid="texto-lector"]') ?? document;
    const grupos = [...raiz.querySelectorAll<HTMLElement>('[data-testid="grupo"]')];
    const marcados = grupos.filter((g) => g.dataset.actual === "true");
    const indice = grupos.findIndex((g) => g.dataset.actual === "true");
    return {
      indice,
      texto: (grupos[indice]?.textContent ?? "").replace(/\s+/g, " ").trim(),
      marcados: marcados.length,
      total: grupos.length,
    };
  });
}

export async function esperarIndice(page: Page, indice: number) {
  await expect.poll(async () => (await grupoActual(page)).indice).toBe(indice);
}

/** La barra de progreso dice en qué grupo voy. */
export async function esperarProgreso(page: Page, indice: number, total: number) {
  const p = progreso(page);
  await expect(p).toHaveAttribute("aria-valuenow", String(indice + 1));
  await expect(p).toHaveAttribute("aria-valuemax", String(total));
  await expect(p).toHaveAttribute("aria-valuetext", `${indice + 1} de ${total}`);
}

/** Espera a que el punto termine su salto y la página deje de desplazarse. */
export async function esperarQuieto(page: Page) {
  let anterior = "";
  await expect
    .poll(
      async () => {
        const ahora = await page.evaluate(async () => {
          const p = document.querySelector('[data-testid="punto"]');
          // Solo las animaciones que terminan (un latido infinito no se espera).
          const finitas = (p?.getAnimations({ subtree: true }) ?? []).filter(
            (a) => a.effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY,
          );
          await Promise.all(finitas.map((a) => a.finished.catch(() => undefined)));
          const r = p?.getBoundingClientRect();
          return JSON.stringify([
            Math.round(scrollY * 2),
            r ? Math.round(r.left * 2) : null,
            r ? Math.round(r.top * 2) : null,
          ]);
        });
        const quieto = ahora === anterior;
        anterior = ahora;
        return quieto;
      },
      { intervals: [60, 80, 100, 150, 200, 300], timeout: 10_000 },
    )
    .toBe(true);
}

export type MedidaPunto = {
  /** Centro del punto menos centro del grupo actual (px). */
  dx: number;
  /** Borde de arriba del punto menos (abajo del grupo + 1 px). */
  dy: number;
  /** El punto está entero dentro de la ventana. */
  enPantalla: boolean;
  /** Lo que hay en la pantalla en el centro del punto está dentro del texto (no lo tapa una barra). */
  sinTapar: boolean;
  /** El grupo actual está entero en la ventana y su centro no está tapado. */
  grupoVisible: boolean;
  /** Descripción de lo que tapa, si algo tapa. */
  tapadoPor: string;
};

export async function medirPunto(page: Page): Promise<MedidaPunto> {
  return page.evaluate(() => {
    const raiz = document.querySelector('[data-testid="texto-lector"]');
    const p = document.querySelector('[data-testid="punto"]');
    const g = raiz?.querySelector('[data-testid="grupo"][data-actual="true"]');
    if (!raiz || !p || !g) throw new Error("Falta el texto, el punto o el grupo actual");
    const rp = p.getBoundingClientRect();
    const rg = g.getBoundingClientRect();
    const cx = (rp.left + rp.right) / 2;
    const cy = (rp.top + rp.bottom) / 2;
    const dentroDeVentana = (r: DOMRect) =>
      r.top >= -0.5 &&
      r.left >= -0.5 &&
      r.bottom <= innerHeight + 0.5 &&
      r.right <= innerWidth + 0.5;
    const enPantalla = dentroDeVentana(rp);
    const bajo = enPantalla ? document.elementFromPoint(cx, cy) : null;
    const sinTapar = !!bajo && (bajo === p || raiz.contains(bajo) || p.contains(bajo));
    const gx = (rg.left + rg.right) / 2;
    const gy = (rg.top + rg.bottom) / 2;
    const enG = dentroDeVentana(rg) ? document.elementFromPoint(gx, gy) : null;
    const grupoVisible = !!enG && (enG === g || g.contains(enG));
    const describir = (e: Element | null) =>
      e ? `${e.tagName} ${e.className} ${(e.textContent ?? "").slice(0, 30)}` : "fuera";
    return {
      dx: cx - (rg.left + rg.right) / 2,
      dy: rp.top - (rg.bottom + 1),
      enPantalla,
      sinTapar,
      grupoVisible,
      tapadoPor: sinTapar ? "" : describir(bajo),
    };
  });
}

/** El punto queda bajo el centro del grupo actual (±1 px) y justo debajo del renglón (±1 px). */
export async function esperarPuntoBajoElGrupo(page: Page, etiqueta = "") {
  await expect
    .poll(
      async () => {
        const m = await medirPunto(page);
        return Math.abs(m.dx) <= 1 && Math.abs(m.dy) <= 1;
      },
      { message: `punto bajo el grupo ${etiqueta}`, timeout: 10_000 },
    )
    .toBe(true);
}

/**
 * El texto está tapado: ningún renglón que esté en la ventana se puede ver (oculto o cubierto por
 * otro elemento). Devuelve los renglones que todavía se leen.
 */
export async function renglonesLegibles(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const legibles: string[] = [];
    for (const r of document.querySelectorAll<HTMLElement>('[data-testid="renglon"]')) {
      if (!r.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      for (const caja of r.getClientRects()) {
        if (caja.width === 0 || caja.height === 0) continue;
        if (caja.bottom <= 0 || caja.top >= innerHeight) continue;
        const x = Math.min(Math.max((caja.left + caja.right) / 2, 1), innerWidth - 1);
        const y = Math.min(Math.max((caja.top + caja.bottom) / 2, 1), innerHeight - 1);
        const e = document.elementFromPoint(x, y);
        if (e && (e === r || r.contains(e))) {
          legibles.push((r.textContent ?? "").trim());
          break;
        }
      }
    }
    return legibles;
  });
}

/** Clic "de usuario" aunque algo lo tape: si el control se ve, se toca donde está. */
export async function tocarSiSeVe(l: Locator) {
  if ((await l.count()) === 0) return;
  if (!(await l.first().isVisible())) return;
  await l.first().click({ force: true, timeout: 2_000 });
}

/** Simula que la página pasa a segundo plano (o vuelve), como al cambiar de app o pestaña. */
export async function segundoPlano(page: Page, oculta: boolean) {
  await page.evaluate((o) => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => (o ? "hidden" : "visible"),
    });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => o });
    document.dispatchEvent(new Event("visibilitychange"));
  }, oculta);
}

/** Todo lo guardado en el dispositivo: cada tabla de IndexedDB y localStorage. */
export async function volcarDatos(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const salida: Record<string, unknown> = {};
    const bases = await indexedDB.databases();
    for (const b of bases) {
      if (!b.name) continue;
      const db: IDBDatabase = await new Promise((ok, mal) => {
        const req = indexedDB.open(b.name as string);
        req.onsuccess = () => ok(req.result);
        req.onerror = () => mal(req.error);
      });
      for (const almacen of db.objectStoreNames) {
        salida[`${b.name}/${almacen}`] = await new Promise((ok, mal) => {
          const r = db.transaction(almacen).objectStore(almacen).getAll();
          r.onsuccess = () => ok(r.result);
          r.onerror = () => mal(r.error);
        });
      }
      db.close();
    }
    const local: Record<string, string | null> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) as string;
      local[k] = localStorage.getItem(k);
    }
    salida.localStorage = local;
    return JSON.stringify(salida);
  });
}

/** Color del punto en cada modo (src/estilos/tokens.css, --dot). */
export const ROJO_CLARO = "rgb(225, 29, 72)"; // #e11d48
export const ROJO_OSCURO = "rgb(255, 77, 94)"; // #ff4d5e

/** Elementos de la pantalla, fuera del punto, que usan ese color (texto, fondo, borde o contorno). */
export async function otrosConColor(page: Page, color: string): Promise<string[]> {
  return page.evaluate((c) => {
    const p = document.querySelector('[data-testid="punto"]');
    const salida: string[] = [];
    for (const e of document.body.querySelectorAll("*")) {
      if (p && (e === p || p.contains(e))) continue;
      if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      const s = getComputedStyle(e);
      const usados = [
        s.color,
        s.backgroundColor,
        s.borderTopColor,
        s.borderRightColor,
        s.borderBottomColor,
        s.borderLeftColor,
        s.outlineColor,
        s.fill,
        s.stroke,
      ];
      const bordes = Number.parseFloat(s.borderTopWidth) + Number.parseFloat(s.borderBottomWidth);
      const conColor = usados.some((u, i) => {
        if (u !== c) return false;
        if (i >= 2 && i <= 5) return bordes > 0; // un borde de ancho 0 no se ve
        if (i === 6) return s.outlineStyle !== "none";
        return true;
      });
      if (conColor) salida.push(`${e.tagName} ${(e.textContent ?? "").trim().slice(0, 30)}`);
    }
    return salida;
  }, color);
}

/** Los estilos de movimiento del punto. */
export async function movimientoDelPunto(page: Page) {
  return page.evaluate(() => {
    const p = document.querySelector('[data-testid="punto"]') as Element;
    const s = getComputedStyle(p);
    const segundos = (v: string) =>
      v.split(",").map((x) => {
        const t = x.trim();
        return t.endsWith("ms") ? Number.parseFloat(t) / 1000 : Number.parseFloat(t);
      });
    return {
      transicion: Math.max(...segundos(s.transitionDuration)),
      animacion: s.animationName === "none" ? 0 : Math.max(...segundos(s.animationDuration)),
      enCurso: p.getAnimations({ subtree: true }).length,
    };
  });
}
