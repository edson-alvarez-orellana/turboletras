// @QA Bolt 027: ayudas de las pruebas E2E de Safy animada, las celebraciones y los sonidos (no es una
// prueba). Plan: docs/bolts/027-safy-celebraciones-y-sonidos.md (aprobado con sus dos
// recomendaciones: sonidos apagados por defecto; confeti solo al terminar una unidad). Reutiliza las
// de los Bolts 020 a 026.
//
// Nombres de interfaz fijados para @Builder:
// SAFY (src/diseno/Safy.tsx): el `div` data-testid="safy" (aria-hidden, como hoy) suma
//   - data-pose="<pose>": "saludo" | "pensando" | "celebrando" | "animo";
//   - data-animacion="viva" | "festejo" cuando tiene la prop `animacion` (sin la prop, no lleva el
//     atributo). «viva» (parpadeo y cola) es un bucle; «festejo» es el saltito.
//   - En la EXPLICACIÓN de una lección (Luciérnaga, Capítulo guiado…): data-animacion="viva".
//   - En el RESULTADO aprobado: data-pose="celebrando" y data-animacion="festejo".
//   - En el resultado NO aprobado: data-pose="animo" (nunca "pensando" triste) y nunca "festejo";
//     sin ningún rojo (ni el del punto) en la pantalla.
// CELEBRACIÓN (pantalla de resultado de las lecciones y los juegos): un elemento
//   data-testid="celebracion" con data-celebracion="<celebracionDe(...).celebracion>":
//   "animo" | "leccion" | "meta" | "medalla" | "unidad". Si guardar falló ("ninguna") no hay
//   elemento (o lleva data-celebracion="ninguna"). Dentro, solo lo decorativo:
//   - meta:    data-testid="anillo-meta" (el anillo alrededor de 🎯);
//   - medalla: un data-testid="medalla-nueva" por cada medalla nueva (gira con un brillo);
//   - unidad:  data-testid="confeti" (aria-hidden="true", sin capturar toques: pointer-events none),
//     SOLO en "unidad" (decisión 2), que se quita solo en 2 s o menos. Con «reducir movimiento» no
//     se pone.
//   Toda animación dentro de la celebración es finita y termina en 2 s o menos.
//   Nada de la celebración recibe el foco ni tiene tabindex: el foco sigue donde lo pone la pantalla
//   (el h2 del resultado, como hoy) y «Continuar» no queda tapado.
// ANUNCIO: el texto de los avisos (celebracionDe(...).avisos) se anuncia UNA sola vez en un
//   role="status" (uno solo, sin regiones vivas anidadas ni repetidas: la franja data-testid="premio"
//   no es otra región viva con el mismo texto). La cuenta de la XP es solo visual: los números
//   intermedios nunca entran a una región viva, y el texto final «+N XP» está en la franja desde el
//   primer momento (las pruebas de los Bolts 023 a 025 lo leen con el reloj detenido).
// SIN MOVIMIENTO: con prefers-reduced-motion: reduce no corre ninguna animación en el resultado (ni
//   de Safy, ni de la celebración) y no hay confeti; el contenido (data-celebracion, la medalla, el
//   anillo, los textos) es el mismo. Durante la lectura, el test de lectura y las preguntas no hay
//   animaciones CSS ni de Web Animations (fuera del punto rojo), ni Safy animada, ni celebración.
// SONIDOS: Ajustes suma un interruptor (input checkbox con role="switch") cuyo nombre empieza con
//   «Sonidos»; marcado = perfil.sonidos true; se guarda al tocarlo con «Guardado» (y si falla vuelve
//   atrás con «No se pudo guardar. Intenta de nuevo.», como los otros ajustes). Al encenderlo suena
//   la muestra. Los sonidos se hacen con Web Audio (osciladores): estas pruebas espían
//   AudioScheduledSourceNode.prototype.start, así que cualquier sonido cuenta. Nunca suena con el
//   texto del lector (data-testid="texto-lector") en pantalla.
import { expect, type Locator, type Page } from "@playwright/test";
import { accion } from "./ayudas-perfiles";

export type Celebracion = "ninguna" | "animo" | "leccion" | "meta" | "medalla" | "unidad";

// ---------- Selectores ----------

const main = (page: Page) => page.getByRole("main");
export const safy = (page: Page) => main(page).getByTestId("safy");
export const celebracion = (page: Page) => page.getByTestId("celebracion");
/** Una celebración de verdad (no la «ninguna»). */
export const celebracionVisible = (page: Page) =>
  page.locator('[data-testid="celebracion"]:not([data-celebracion="ninguna"])');
export const anilloMeta = (page: Page) => page.getByTestId("anillo-meta");
export const medallaNueva = (page: Page) => page.getByTestId("medalla-nueva");
export const confeti = (page: Page) => page.getByTestId("confeti");
export const interruptorSonidos = (page: Page) =>
  main(page)
    .getByRole("switch", { name: /^Sonidos/ })
    .or(main(page).getByRole("checkbox", { name: /^Sonidos/ }));
export const continuar = (page: Page) => accion(page, /^Continuar$/);

/** Espera la celebración de ese tipo en el resultado. */
export async function verCelebracion(page: Page, tipo: Exclude<Celebracion, "ninguna">) {
  await expect(celebracion(page)).toHaveCount(1);
  await expect(celebracion(page)).toHaveAttribute("data-celebracion", tipo);
}

/** Safy en el resultado aprobado: festejo. */
export async function verSafyFestejo(page: Page) {
  await expect(safy(page).first()).toHaveAttribute("data-pose", "celebrando");
  await expect(safy(page).first()).toHaveAttribute("data-animacion", "festejo");
}

// ---------- Animaciones ----------

export type AnimacionVista = { donde: string; nombre: string; fin: number };

/**
 * Las animaciones que están corriendo (CSS o Web Animations; no las transiciones), dentro de
 * `selector` (toda la página si no se da), fuera del punto rojo. `fin` es el final en ms (Infinity
 * si es un bucle).
 */
export async function animacionesCorriendo(
  page: Page,
  selector?: string,
): Promise<AnimacionVista[]> {
  return page.evaluate((sel) => {
    const raiz = sel ? document.querySelector(sel) : document.documentElement;
    if (!raiz) return [];
    const salida: { donde: string; nombre: string; fin: number }[] = [];
    for (const a of raiz.getAnimations({ subtree: true })) {
      if (a.constructor.name === "CSSTransition") continue;
      if (a.playState !== "running" && !a.pending) continue;
      const efecto = a.effect as KeyframeEffect | null;
      const blanco = efecto?.target as Element | null | undefined;
      if (blanco?.closest('[data-testid="punto"]')) continue;
      const fin = Number(efecto?.getComputedTiming().endTime ?? 0);
      salida.push({
        donde: blanco
          ? `${blanco.tagName.toLowerCase()}${blanco.getAttribute("data-testid") ? `[${blanco.getAttribute("data-testid")}]` : ""}.${String(blanco.getAttribute("class") ?? "").slice(0, 40)}`
          : "?",
        nombre: (a as CSSAnimation).animationName ?? a.id ?? "",
        fin,
      });
    }
    return salida;
  }, selector);
}

/** El final más tardío (ms) de las animaciones de un elemento y su interior; Infinity si hay bucles. */
export async function finDeAnimaciones(l: Locator): Promise<number> {
  return l.evaluate((el) => {
    let max = 0;
    for (const a of el.getAnimations({ subtree: true }))
      max = Math.max(max, Number(a.effect?.getComputedTiming().endTime ?? 0));
    return max;
  });
}

/** Lo que dice la hoja de estilos de un elemento y su interior: el final más tardío en segundos. */
export async function finSegunCss(l: Locator): Promise<number> {
  return l.evaluate((el) => {
    const segundos = (t: string) =>
      t.split(",").map((x) => {
        const v = Number.parseFloat(x);
        return x.trim().endsWith("ms") ? v / 1000 : v;
      });
    let max = 0;
    for (const e of [el, ...el.querySelectorAll("*")]) {
      const s = getComputedStyle(e);
      if (s.animationName === "none") continue;
      const dur = segundos(s.animationDuration);
      const ret = segundos(s.animationDelay);
      const veces = s.animationIterationCount
        .split(",")
        .map((x) => (x.trim() === "infinite" ? Number.POSITIVE_INFINITY : Number.parseFloat(x)));
      dur.forEach((d, i) => {
        const fin = (ret[i] ?? ret[0] ?? 0) + d * (veces[i] ?? veces[0] ?? 1);
        max = Math.max(max, fin);
      });
    }
    return max;
  });
}

// ---------- Foco y botones tapados ----------

/** Lo que hay en el centro del elemento no es él (algo lo tapa). */
export async function estaTapado(l: Locator): Promise<boolean> {
  await l.scrollIntoViewIfNeeded();
  return l.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !(e && (e === el || el.contains(e)));
  });
}

/** Qué tiene el foco: etiqueta y texto. */
export const foco = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement;
    return {
      etiqueta: e?.tagName ?? "",
      texto: (e?.textContent ?? "").trim(),
      enCelebracion: !!e?.closest('[data-testid="celebracion"]'),
    };
  });

/** Elementos con foco posible dentro de la celebración (no debería haber ninguno). */
export async function enfocablesEnCelebracion(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [
      ...document.querySelectorAll(
        '[data-testid="celebracion"] :is(a, button, input, select, textarea, [tabindex])',
      ),
    ].map((e) => `${e.tagName} ${(e.textContent ?? "").trim()}`),
  );
}

// ---------- Anuncios a los lectores de pantalla ----------

/**
 * Antes de cargar la página: anota cada texto nuevo que aparece en una región viva (role status,
 * alert o log, o aria-live que no sea off). Un mismo texto en dos regiones, o la misma región que
 * cambia y vuelve, cuenta dos veces: sería anunciarlo dos veces.
 */
export async function grabarAnuncios(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __anuncios: string[] };
    w.__anuncios = [];
    const ultimo = new WeakMap<Element, string>();
    const selector =
      '[role="status"], [role="alert"], [role="log"], [aria-live]:not([aria-live="off"])';
    const revisar = () => {
      for (const e of document.querySelectorAll(selector)) {
        const t = (e.textContent ?? "").replace(/\s+/g, " ").trim();
        if (ultimo.get(e) === t) continue;
        ultimo.set(e, t);
        if (t) w.__anuncios.push(t);
      }
    };
    new MutationObserver(revisar).observe(document, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
  });
}
export const anuncios = (page: Page) =>
  page.evaluate(() => (window as unknown as { __anuncios?: string[] }).__anuncios ?? []);
/** Cuántas veces se anunció un texto que contiene `parte`. */
export async function vecesAnunciado(page: Page, parte: string): Promise<number> {
  return (await anuncios(page)).filter((t) => t.includes(parte)).length;
}

// ---------- Sonidos ----------

export type ModoAudio = "normal" | "sin-audio" | "bloqueado" | "falla-al-sonar";
export type SonidoVisto = { lector: boolean; preguntas: boolean; titulo: string; ruta: string };

/**
 * Antes de cargar la página: espía los sonidos (cada `start` de un nodo de Web Audio) y, según el
 * modo, quita Web Audio, lo bloquea (el constructor lanza NotAllowedError) o hace fallar resume() y
 * start().
 */
export async function espiarAudio(page: Page, modo: ModoAudio = "normal") {
  await page.addInitScript((m) => {
    const w = window as unknown as Record<string, unknown> & { __sonidos: unknown[] };
    w.__sonidos = [];
    const anotar = () => {
      const principal = document.querySelector("main");
      w.__sonidos.push({
        lector: !!document.querySelector('[data-testid="texto-lector"]'),
        preguntas: /Pregunta \d+ de \d+/.test(principal?.textContent ?? ""),
        titulo: principal?.querySelector("h2")?.textContent?.trim() ?? "",
        ruta: location.pathname,
      });
    };
    if (m === "sin-audio") {
      for (const k of ["AudioContext", "webkitAudioContext", "OfflineAudioContext"]) {
        try {
          delete w[k];
        } catch {
          /* sigue */
        }
        w[k] = undefined;
      }
      return;
    }
    if (m === "bloqueado") {
      const Bloqueado = class {
        constructor() {
          throw new DOMException("audio bloqueado", "NotAllowedError");
        }
      };
      w.AudioContext = Bloqueado;
      w.webkitAudioContext = Bloqueado;
      return;
    }
    const proto = (w.AudioScheduledSourceNode as { prototype: Record<string, unknown> } | undefined)
      ?.prototype;
    if (!proto) return;
    const start = proto.start as (this: unknown, ...a: unknown[]) => void;
    proto.start = function (this: unknown, ...a: unknown[]) {
      anotar();
      if (m === "falla-al-sonar") throw new DOMException("no se puede", "InvalidStateError");
      return start.apply(this, a);
    };
    if (m === "falla-al-sonar") {
      const ctx = (w.AudioContext as { prototype: Record<string, unknown> } | undefined)?.prototype;
      if (ctx)
        ctx.resume = () => Promise.reject(new DOMException("audio bloqueado", "NotAllowedError"));
    }
  }, modo);
}
export const sonidos = (page: Page): Promise<SonidoVisto[]> =>
  page.evaluate(
    () => (window as unknown as { __sonidos?: SonidoVisto[] }).__sonidos ?? ([] as SonidoVisto[]),
  );
export const cuantosSonidos = async (page: Page) => (await sonidos(page)).length;
/** Los sonidos que arrancaron con el texto del lector en pantalla (debería ser ninguno). */
export const sonidosLeyendo = async (page: Page) => (await sonidos(page)).filter((s) => s.lector);

// ---------- Colores ----------

/**
 * Elementos dentro de `main` con un color «rojo» (tono entre 345° y 15°, saturado y ni muy claro ni
 * muy oscuro) en el texto, el fondo o un borde visible. Los dibujos (svg) no cuentan.
 */
export async function conRojo(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const rgb = (c: string) => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m?.[1]) return null;
      const v = m[1]
        .split(/[ ,/]+/)
        .filter(Boolean)
        .map(Number);
      if ((v[3] ?? 1) < 0.3) return null;
      return [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0];
    };
    const esRojo = (c: string) => {
      const x = rgb(c);
      if (!x) return false;
      const [r, g, b] = x.map((n) => n / 255) as [number, number, number];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const l = (max + min) / 2;
      const d = max - min;
      if (d === 0) return false;
      const s = d / (1 - Math.abs(2 * l - 1));
      let h = 0;
      if (max === r) h = 60 * (((g - b) / d) % 6);
      else if (max === g) h = 60 * ((b - r) / d + 2);
      else h = 60 * ((r - g) / d + 4);
      if (h < 0) h += 360;
      return (h >= 345 || h <= 15) && s > 0.5 && l > 0.25 && l < 0.75;
    };
    const salida: string[] = [];
    const raiz = document.querySelector("main");
    if (!raiz) return salida;
    for (const e of [raiz, ...raiz.querySelectorAll("*")]) {
      if (e.closest("svg")) continue;
      if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      const s = getComputedStyle(e);
      const bordes = [
        [s.borderTopColor, s.borderTopWidth],
        [s.borderBottomColor, s.borderBottomWidth],
        [s.borderLeftColor, s.borderLeftWidth],
        [s.borderRightColor, s.borderRightWidth],
      ].some(([c, a]) => Number.parseFloat(a as string) > 0 && esRojo(c as string));
      const textoPropio = [...e.childNodes].some(
        (n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim(),
      );
      if ((textoPropio && esRojo(s.color)) || esRojo(s.backgroundColor) || bordes)
        salida.push(`${e.tagName} ${(e.textContent ?? "").trim().slice(0, 30)}`);
    }
    return salida;
  });
}
