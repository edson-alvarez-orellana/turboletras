// @QA Bolt 017: ruta del curso (historia 1) y progreso guardado (historia 2) en Chromium real, con la
// versión compilada. Escritas antes de implementar (D-31). Selectores fijados en e2e/ayudas-ruta.ts.
//
// Interpretaciones fijadas:
// - El título de la ruta (h2 «Unidad 0: Punto de partida») recibe el foco al abrir, como las demás
//   pantallas; la pantalla «En preparación» también lleva el foco a su título.
// - Un nodo bloqueado sigue siendo tocable y enfocable (no `disabled`): tocarlo o pulsar Enter
//   muestra el aviso amable y no navega.
// - La barra «Principal» tenía solo «Ruta» y «Perfil». Bolt 023: en la ruta se ven 🔥 racha y ⭐ XP
//   (e2e/xp-y-racha.spec.ts). Bolt 024: también 🎯 la meta de hoy (e2e/meta-diaria.spec.ts).
//   Bolt 025: la barra pasa a «Ruta · Logros · Perfil» (e2e/medallas-y-logros.spec.ts).
// - En móvil (390 px o menos) la barra va abajo y no tapa contenido; a 1280 px va a la izquierda.
// - Sin una lección real que completar en este Bolt, el progreso se siembra en IndexedDB (como lo
//   guardarán los Bolts 018 y 019). En el modo temporal no hay cómo sembrar la memoria: el avance
//   con completarLeccion se prueba en src/tests/repositorio-progreso-temporal.test.ts y aquí solo
//   que la ruta, sus nodos y la barra funcionan sin guardar nada.
// - Bolt 018: «Test de lectura» ya no muestra «En preparación»: sin hacer, abre la explicación del
//   test (se sale con «Salir» y su confirmación); hecho, «Tu punto de partida».
// - Bolt 019: «Detective de hábitos» abre su explicación (se sale con «Salir» y su confirmación) y
//   «Mi meta» su pantalla, también hechas. Ninguna lección muestra ya «En preparación».
// - Si leer el progreso falla, la pantalla muestra un mensaje en role="alert", sin texto técnico ni
//   pantalla en blanco.
// Bolt 018: «¡Perfil creado!» ya no tiene «Continuar»; aquí se usa el enlace «Más tarde», que lleva
// a la ruta como antes («Ir al punto de partida» abre el test).
// Bolt 020: la Unidad 1 ya tiene sus 4 lecciones (bloqueadas mientras la Unidad 0 no esté completa)
// y la franja «Llega pronto» es la de la Unidad 2. Las listas de nodos de la Unidad 0 de este archivo
// se completan con los de la Unidad 1 (`conUnidad1`). Luciérnaga se prueba en e2e/luciernaga.spec.ts.
import { type Browser, expect, type Locator, type Page, test } from "@playwright/test";
import { esperarExplicacionDetective, esperarMeta, salirDelDetective } from "./ayudas-habitos";
import {
  abrirImportar,
  botonImportar,
  comoArchivo,
  elegirYVerResumen,
  listo,
} from "./ayudas-importar";
import { vigilar } from "./ayudas-lector";
import {
  abrirCuadroBorrar,
  accion,
  bienvenida,
  crearConLaInterfaz,
  cuadroBorrar,
  focoEnTitulo,
  medir,
  quienEres,
  sembrarPerfiles,
  tarjeta,
} from "./ayudas-perfiles";
import {
  abrirRespaldo,
  entrarComo,
  guardarYDescargar,
  leerDescarga,
  simularCompartir,
} from "./ayudas-respaldo";
import {
  AVISO_BLOQUEADA,
  avisoBloqueada,
  conUnidad1,
  enlacePerfil,
  enlaceRuta,
  enPreparacion,
  esperarRuta,
  FRANJA_UNIDAD_1_VIEJA,
  FRANJA_UNIDAD_2,
  franjaUnidad2,
  idSembrado,
  irAPerfil,
  irARuta,
  LECCIONES_U0,
  LECCIONES_U1,
  leerProgreso,
  navPrincipal,
  nodo,
  nodoCualquiera,
  nodosEnOrden,
  romperLecturaDeProgreso,
  sembrarProgreso,
  TITULO_RUTA,
  tituloPerfil,
  tituloRuta,
  tituloUnidad1,
  volverALaRuta,
} from "./ayudas-ruta";
import {
  abrirEnTemporal,
  almacenReal,
  crearPrimero,
  franja,
  simularSinGuardar,
} from "./ayudas-temporal";
import { esperarExplicacion, salirConfirmando, tituloPunto } from "./ayudas-test-lectura";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

const SIN_PROGRESO = [
  "Test de lectura, actual",
  "Detective de hábitos, bloqueada",
  "Mi meta, bloqueada",
];
const PRIMERA_HECHA = [
  "Test de lectura, hecha",
  "Detective de hábitos, actual",
  "Mi meta, bloqueada",
];
const TODO_HECHO = ["Test de lectura, hecha", "Detective de hábitos, hecha", "Mi meta, hecha"];

/** Texto técnico que nunca debe verse. */
const TECNICO =
  /undefined|null|NaN|Error:|DOMException|UnknownError|IndexedDB|IDB|Dexie|progreso_leccion|perfil_inexistente|desconocido|\[object/;

/** Siembra a Ana (sola) y, si se pide, su progreso; después abre la app y espera la ruta. */
async function anaConProgreso(page: Page, lecciones: string[] = []) {
  await sembrarPerfiles(page, [{ apodo: "Ana", avatar: "pulpo" }]);
  if (lecciones.length)
    await sembrarProgreso(
      page,
      idSembrado("Ana", 0),
      lecciones.map((leccion_id) => ({ leccion_id })),
    );
  await page.goto("/");
  await esperarRuta(page);
}

async function esperarNodos(page: Page, esperado: string[]) {
  await expect.poll(() => nodosEnOrden(page)).toEqual(conUnidad1(esperado));
}

/** Lo que hace distinto a un nodo SIN contar colores: iconos, dibujos, textos y pseudo-elementos. */
async function firmaSinColor(page: Page, titulo: (typeof LECCIONES_U0)[number]["titulo"]) {
  return nodoCualquiera(page, titulo).evaluate((el, t) => {
    const partes: string[] = [];
    const visitar = (e: Element) => {
      partes.push(e.tagName);
      for (const a of ["d", "points", "href", "data-testid", "data-icono", "src"]) {
        const v = e.getAttribute(a);
        if (v) partes.push(`${a}=${v}`);
      }
      for (const p of [null, "::before", "::after"]) {
        const estilo = getComputedStyle(e, p);
        const c = estilo.content;
        if (p && c && c !== "none" && c !== "normal" && c !== '""') partes.push(`${p}${c}`);
        // Formas (imágenes de fondo o máscaras), no colores.
        for (const v of [estilo.backgroundImage, estilo.maskImage])
          if (v && v !== "none" && !/gradient/.test(v)) partes.push(`${p ?? ""}img=${v}`);
      }
      for (const h of e.children) visitar(h);
    };
    visitar(el);
    // Safy al lado del nodo actual (hermano en el mismo contenedor) también cuenta.
    if (el.parentElement?.querySelector('[data-testid="safy"]')) partes.push("safy");
    partes.push((el.textContent ?? "").replace(t, "").trim());
    return partes.join("|");
  }, titulo);
}

/** Contraste WCAG entre el color del texto y el fondo efectivo. */
async function contraste(l: Locator) {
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
    const texto = rgba(getComputedStyle(el).color);
    const lum = (c: number[]) => {
      const [r, g, b] = c.slice(0, 3).map((x) => {
        const s = x / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
    };
    const [a, b] = [lum(texto), lum(fondo)].sort((x, y) => y - x);
    return ((a ?? 0) + 0.05) / ((b ?? 0) + 0.05);
  });
}

/** El elemento queda a la vista y nada (la barra fija) lo tapa. */
async function noTapado(l: Locator) {
  await l.scrollIntoViewIfNeeded();
  return l.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const arriba = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!arriba && (el === arriba || el.contains(arriba) || arriba.contains(el));
  });
}

test.describe("Historia 1: ver mi ruta", () => {
  test("sin progreso: título, los nodos en orden (el test actual y todo lo demás bloqueado), la Unidad 1 y la franja de la Unidad 2", async ({
    page,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    await anaConProgreso(page);
    await expect(tituloRuta(page)).toBeVisible();
    await focoEnTitulo(page);
    await expect(tituloRuta(page)).toBeFocused();
    await esperarNodos(page, SIN_PROGRESO);
    // Bolt 020: la Unidad 1 tiene su título y sus 4 nodos, todos bloqueados; la franja es la de la
    // Unidad 2 y la vieja de la Unidad 1 ya no está.
    await expect(tituloUnidad1(page)).toBeVisible();
    expect(await nodosEnOrden(page)).toHaveLength(LECCIONES_U0.length + LECCIONES_U1.length);
    await expect(franjaUnidad2(page)).toBeVisible();
    await expect(page.getByText(FRANJA_UNIDAD_1_VIEJA)).toHaveCount(0);
    // El título de la Unidad 1 va después de «Mi meta» y la franja después del último nodo.
    const orden = await nodo(page, "Mi meta", "bloqueada").evaluate(
      (n, textos) => {
        const buscar = (t: string) =>
          [...document.querySelectorAll("body *")].find((e) => e.textContent?.trim() === t);
        const u1 = buscar(textos.u1);
        const f = buscar(textos.franja);
        const ultimo = [...document.querySelectorAll("button, a")].find(
          (e) => e.getAttribute("aria-label") === "Capítulo guiado, bloqueada",
        );
        const sigue = (a?: Element, b?: Element) =>
          !!a && !!b && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
        return { u1: sigue(n, u1), franja: sigue(ultimo, f) };
      },
      { u1: "Unidad 1: Guía visual", franja: FRANJA_UNIDAD_2 },
    );
    expect(orden).toEqual({ u1: true, franja: true });
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });

  test("muestra 🔥, ⭐ (Bolt 023), 🎯 la meta de hoy (Bolt 024) y la barra Ruta · Logros · Perfil (Bolt 025)", async ({
    page,
  }) => {
    await anaConProgreso(page);
    await esperarNodos(page, SIN_PROGRESO);
    await expect(
      page.getByRole("img", { name: /^\d+ días? de racha$/ }).filter({ visible: true }),
    ).not.toHaveCount(0);
    await expect(
      page.getByRole("img", { name: /^\d+ XP$/ }).filter({ visible: true }),
    ).not.toHaveCount(0);
    // Bolt 024: la meta de hoy (e2e/meta-diaria.spec.ts).
    await expect(
      page
        .getByRole("img", { name: /^\d+ de \d+ minutos de tu meta de hoy$/ })
        .filter({ visible: true }),
    ).not.toHaveCount(0);
    // Bolt 025: tres pestañas, en este orden (e2e/medallas-y-logros.spec.ts).
    await expect(navPrincipal(page).getByRole("link")).toHaveCount(3);
    await expect(navPrincipal(page).getByRole("link")).toHaveText([/Ruta/, /Logros/, /Perfil/]);
    await expect(enlaceRuta(page)).toBeVisible();
    await expect(enlacePerfil(page)).toBeVisible();
  });

  test("los tres estados se distinguen sin depender del color y cada nodo dice su estado", async ({
    page,
  }) => {
    await anaConProgreso(page, ["u0-l1"]);
    await esperarNodos(page, PRIMERA_HECHA);
    await expect(nodo(page, "Test de lectura", "hecha")).toBeVisible();
    await expect(nodo(page, "Detective de hábitos", "actual")).toBeVisible();
    await expect(nodo(page, "Mi meta", "bloqueada")).toBeVisible();
    // Safy acompaña al nodo actual.
    await expect(page.getByTestId("safy").first()).toBeVisible();
    const hecha = await firmaSinColor(page, "Test de lectura");
    const actual = await firmaSinColor(page, "Detective de hábitos");
    const bloqueada = await firmaSinColor(page, "Mi meta");
    expect(hecha, "hecha frente a actual").not.toBe(actual);
    expect(hecha, "hecha frente a bloqueada").not.toBe(bloqueada);
    expect(actual, "actual frente a bloqueada").not.toBe(bloqueada);
  });

  test("tocar un nodo bloqueado muestra el aviso amable, sin sonido, y no abre nada", async ({
    page,
  }) => {
    await anaConProgreso(page);
    await esperarNodos(page, SIN_PROGRESO);
    await expect(avisoBloqueada(page)).toHaveCount(0);
    await nodo(page, "Detective de hábitos", "bloqueada").click();
    await expect(avisoBloqueada(page)).toBeVisible();
    await expect(avisoBloqueada(page)).toContainText(AVISO_BLOQUEADA);
    await expect(page).toHaveURL(/\/inicio$/);
    await expect(enPreparacion(page)).toHaveCount(0);
    // Sin castigo: la ruta queda igual.
    await esperarNodos(page, SIN_PROGRESO);
    // Sin sonido: no se crea ningún elemento de audio ni video.
    expect(await page.evaluate(() => document.querySelectorAll("audio, video").length)).toBe(0);
    // Otro bloqueado, también.
    await nodo(page, "Mi meta", "bloqueada").click();
    await expect(avisoBloqueada(page)).toBeVisible();
    await expect(page).toHaveURL(/\/inicio$/);
    expect(await leerProgreso(page)).toEqual([]);
  });

  test("con teclado: Enter sobre un bloqueado muestra el aviso y no navega", async ({ page }) => {
    await anaConProgreso(page);
    await esperarNodos(page, SIN_PROGRESO);
    await nodo(page, "Mi meta", "bloqueada").focus();
    await expect(nodo(page, "Mi meta", "bloqueada")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(avisoBloqueada(page)).toBeVisible();
    await expect(page).toHaveURL(/\/inicio$/);
  });

  test("tocar el nodo actual abre su lección (Bolt 018: la explicación del test) y «Salir» regresa", async ({
    page,
  }) => {
    await anaConProgreso(page);
    await esperarNodos(page, SIN_PROGRESO);
    await nodo(page, "Test de lectura", "actual").click();
    await expect(page).toHaveURL(/\/leccion\/u0-l1$/);
    await esperarExplicacion(page);
    await focoEnTitulo(page);
    await salirConfirmando(page);
    await esperarNodos(page, SIN_PROGRESO);
    // Abrir la lección no la completa.
    expect(await leerProgreso(page)).toEqual([]);
  });

  test("tocar un nodo hecho también abre su lección, y el actual abre la suya", async ({
    page,
  }) => {
    await anaConProgreso(page, ["u0-l1"]);
    await esperarNodos(page, PRIMERA_HECHA);
    await nodo(page, "Test de lectura", "hecha").click();
    await expect(page).toHaveURL(/\/leccion\/u0-l1$/);
    // Bolt 018: el test hecho muestra «Tu punto de partida» (aquí sin sesión sembrada).
    await expect(tituloPunto(page)).toBeVisible();
    await volverALaRuta(page).click();
    await esperarRuta(page);
    await nodo(page, "Detective de hábitos", "actual").click();
    await expect(page).toHaveURL(/\/leccion\/u0-l2$/);
    // Bolt 019: abre la explicación del detective; se sale con «Salir» y su confirmación.
    await esperarExplicacionDetective(page);
    await salirDelDetective(page);
    await esperarNodos(page, PRIMERA_HECHA);
  });

  test("con la Unidad 0 hecha, Luciérnaga es la actual y cualquiera de la Unidad 0 se abre", async ({
    page,
  }) => {
    await anaConProgreso(page, ["u0-l1", "u0-l2", "u0-l3"]);
    await esperarNodos(page, TODO_HECHO);
    await nodo(page, "Mi meta", "hecha").click();
    await expect(page).toHaveURL(/\/leccion\/u0-l3$/);
    // Bolt 019: «Mi meta» hecha se abre de nuevo para cambiar las opciones.
    await esperarMeta(page);
  });

  // Bolt 026: «Borrar este perfil» pasó a Ajustes; Perfil tiene «⚙ Ajustes».
  test("Perfil tiene apodo, avatar, «Probar el lector», «Cambiar de perfil», «Guardar un respaldo» y «Ajustes» (con «Borrar perfil»); Ruta vuelve", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana", avatar: "pulpo" }, { apodo: "Beto" }]);
    await page.goto("/");
    await tarjeta(page, "Ana").click();
    await esperarRuta(page);
    await irAPerfil(page, "Ana");
    await focoEnTitulo(page);
    await expect(tituloPerfil(page)).toBeFocused();
    await expect(page.getByTestId("avatar-inicio")).toHaveAttribute("data-avatar", "pulpo");
    await expect(accion(page, "Probar el lector (vista previa)")).toBeVisible();
    await expect(accion(page, "Cambiar de perfil")).toBeVisible();
    await expect(accion(page, /^Guardar un respaldo$/)).toBeVisible();
    await expect(accion(page, /^Borrar (este )?perfil$/)).toHaveCount(0);
    await expect(accion(page, /^(⚙\s*)?Ajustes$/)).toBeVisible();
    // La ruta ya no está aquí.
    await expect(nodoCualquiera(page, "Test de lectura")).toHaveCount(0);

    // Funcionan como hoy (borrar, desde Ajustes).
    await accion(page, /^(⚙\s*)?Ajustes$/).click();
    await expect(page).toHaveURL(/\/ajustes$/);
    await accion(page, /^Borrar (este )?perfil$/).click();
    await expect(cuadroBorrar(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(cuadroBorrar(page)).toHaveCount(0);
    await page.goBack();
    await expect(tituloPerfil(page)).toBeVisible();
    await accion(page, /^Guardar un respaldo$/).click();
    await expect(page).toHaveURL(/\/respaldo$/);
    await page.goBack();
    await expect(tituloPerfil(page)).toBeVisible();
    await accion(page, "Probar el lector (vista previa)").click();
    await expect(page).toHaveURL(/\/lector-prueba$/);
    await page.goBack();
    await expect(tituloPerfil(page)).toBeVisible();

    await irARuta(page);
    await esperarNodos(page, SIN_PROGRESO);

    await irAPerfil(page, "Ana");
    await accion(page, "Cambiar de perfil").click();
    await expect(quienEres(page)).toBeVisible();
  });

  test("la barra está también en Perfil y se puede ir y volver varias veces sin perder el perfil", async ({
    page,
  }) => {
    await anaConProgreso(page, ["u0-l1"]);
    for (let i = 0; i < 3; i++) {
      await irAPerfil(page, "Ana");
      await irARuta(page);
      await esperarNodos(page, PRIMERA_HECHA);
    }
  });

  test("sin perfil activo, /perfil y /leccion/u0-l1 siguen las reglas de entrada (nunca una pantalla vacía)", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }]);
    for (const ruta of ["/perfil", "/leccion/u0-l1"]) {
      await page.goto(ruta);
      await esperarRuta(page);
    }
    await sembrarPerfiles(page, [{ apodo: "Beto" }]);
    for (const ruta of ["/perfil", "/leccion/u0-l2"]) {
      await page.goto(ruta);
      await expect(quienEres(page)).toBeVisible();
    }
  });

  test("sin perfiles, /perfil y /leccion/u0-l1 llevan a la Bienvenida", async ({ page }) => {
    for (const ruta of ["/perfil", "/leccion/u0-l1"]) {
      await page.goto(ruta);
      await expect(bienvenida(page)).toBeVisible();
    }
  });
});

test.describe("Historia 1: diseño y accesibilidad", () => {
  for (const ancho of [320, 390, 768, 1280]) {
    test(`a ${ancho} px: ruta, lección y Perfil sin scroll horizontal, con zonas táctiles de 44 px y la barra sin tapar nada`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: 700 });
      await anaConProgreso(page, ["u0-l1"]);
      await esperarNodos(page, PRIMERA_HECHA);
      // Con el aviso de bloqueada a la vista, también.
      await nodo(page, "Mi meta", "bloqueada").click();
      await expect(avisoBloqueada(page)).toBeVisible();
      expect(await medir(page), `ruta a ${ancho}px`).toMatchObject({
        sx: false,
        chicos: [],
        fuera: [],
      });
      expect(await noTapado(franjaUnidad2(page)), "la franja no queda bajo la barra").toBe(true);
      for (const l of [...LECCIONES_U0, ...LECCIONES_U1])
        expect(await noTapado(nodoCualquiera(page, l.titulo)), l.titulo).toBe(true);

      await nodo(page, "Detective de hábitos", "actual").click();
      await esperarExplicacionDetective(page);
      expect(await medir(page), `lección a ${ancho}px`).toMatchObject({
        sx: false,
        chicos: [],
        fuera: [],
      });
      await salirDelDetective(page);

      await irAPerfil(page, "Ana");
      expect(await medir(page), `Perfil a ${ancho}px`).toMatchObject({
        sx: false,
        chicos: [],
        fuera: [],
      });
      expect(await noTapado(accion(page, /^(⚙\s*)?Ajustes$/))).toBe(true);
    });
  }

  test("en móvil (390 px) la barra va abajo, a lo ancho", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await anaConProgreso(page);
    const caja = await navPrincipal(page).boundingBox();
    expect(caja).not.toBeNull();
    if (!caja) return;
    expect(caja.y + caja.height).toBeGreaterThanOrEqual(800 - 2);
    expect(caja.width).toBeGreaterThanOrEqual(390 * 0.9);
  });

  test("en escritorio (1280 px) la barra va como menú a la izquierda del contenido", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await anaConProgreso(page);
    const nav = await navPrincipal(page).boundingBox();
    const contenido = await tituloRuta(page).boundingBox();
    expect(nav).not.toBeNull();
    expect(contenido).not.toBeNull();
    if (!nav || !contenido) return;
    expect(nav.x).toBeLessThan(1280 / 4);
    expect(nav.x + nav.width).toBeLessThanOrEqual(contenido.x + 1);
    expect(nav.height).toBeGreaterThan(nav.width);
    // Ruta y Perfil uno debajo del otro.
    const ruta = await enlaceRuta(page).boundingBox();
    const perfil = await enlacePerfil(page).boundingBox();
    expect(ruta && perfil && perfil.y > ruta.y).toBe(true);
  });

  test("con teclado se llega a cada nodo y a la barra, y el foco se ve (anillo de 2 px o más)", async ({
    page,
  }) => {
    await anaConProgreso(page, ["u0-l1"]);
    await esperarNodos(page, PRIMERA_HECHA);
    await focoEnTitulo(page);
    const vistos = new Set<string>();
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press("Tab");
      const e = await page.evaluate(() => {
        const a = document.activeElement as HTMLElement | null;
        if (!a || a === document.body) return null;
        const s = getComputedStyle(a);
        return {
          nombre: a.getAttribute("aria-label") ?? (a.textContent ?? "").trim(),
          anillo:
            /^H[1-6]$/.test(a.tagName) ||
            (s.outlineStyle !== "none" && Number.parseFloat(s.outlineWidth) >= 2),
        };
      });
      if (!e) continue;
      expect(e.anillo, `foco visible en «${e.nombre}»`).toBe(true);
      vistos.add(e.nombre);
    }
    const todo = [...vistos].join(" | ");
    for (const l of LECCIONES_U0) expect(todo).toContain(l.titulo);
    expect(todo).toMatch(/Ruta/);
    expect(todo).toMatch(/Perfil/);
  });

  test("el aviso de bloqueada se anuncia en una región viva (role=status)", async ({ page }) => {
    await anaConProgreso(page);
    await nodo(page, "Detective de hábitos", "bloqueada").click();
    const aviso = page.getByText(AVISO_BLOQUEADA);
    await expect(aviso).toBeVisible();
    expect(await aviso.evaluate((e) => !!e.closest("[role=status]"))).toBe(true);
  });

  test("modo oscuro: fondo oscuro y título, franja, barra y aviso legibles (contraste 4.5:1 o más)", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await anaConProgreso(page, ["u0-l1"]);
    await esperarNodos(page, PRIMERA_HECHA);
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
      "rgb(17, 24, 39)",
    );
    await nodo(page, "Mi meta", "bloqueada").click();
    await expect(avisoBloqueada(page)).toBeVisible();
    const piezas = {
      titulo: tituloRuta(page),
      franja: franjaUnidad2(page),
      ruta: enlaceRuta(page),
      perfil: enlacePerfil(page),
      aviso: page.getByText(AVISO_BLOQUEADA),
    };
    for (const [nombre, l] of Object.entries(piezas))
      expect(await contraste(l), nombre).toBeGreaterThanOrEqual(4.5);
    // Y en claro también.
    await page.emulateMedia({ colorScheme: "light" });
    for (const [nombre, l] of Object.entries(piezas))
      expect(await contraste(l), `${nombre} en claro`).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe("Historia 2: el progreso queda guardado", () => {
  test("con una lección completada, al recargar y al reabrir en otra pestaña la ruta sigue igual", async ({
    page,
    context,
  }) => {
    await anaConProgreso(page, ["u0-l1"]);
    await esperarNodos(page, PRIMERA_HECHA);
    await page.reload();
    await esperarRuta(page);
    await esperarNodos(page, PRIMERA_HECHA);

    await page.close();
    const otra = await context.newPage();
    await otra.goto("/");
    await esperarRuta(otra);
    await esperarNodos(otra, PRIMERA_HECHA);
  });

  test("la ruta no se guarda en localStorage ni sessionStorage", async ({ page }) => {
    await anaConProgreso(page, ["u0-l1"]);
    await esperarNodos(page, PRIMERA_HECHA);
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  });

  test("varios perfiles: cada uno ve su propio progreso", async ({ page }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await sembrarProgreso(page, idSembrado("Ana", 0), [
      { leccion_id: "u0-l1" },
      { leccion_id: "u0-l2" },
    ]);
    await page.goto("/");
    await tarjeta(page, "Ana").click();
    await esperarRuta(page);
    await esperarNodos(page, [
      "Test de lectura, hecha",
      "Detective de hábitos, hecha",
      "Mi meta, actual",
    ]);
    await irAPerfil(page, "Ana");
    await accion(page, "Cambiar de perfil").click();
    await tarjeta(page, "Beto").click();
    await esperarRuta(page);
    await esperarNodos(page, SIN_PROGRESO);
  });

  test("filas raras en la base (de lecciones que no existen, en curso o incompletas) no rompen la ruta", async ({
    page,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    // conDatos siembra filas viejas «u1l1» y «u1l2» sin estado.
    await sembrarPerfiles(page, [{ apodo: "Ana", conDatos: true }]);
    await sembrarProgreso(page, idSembrado("Ana", 0), [
      { leccion_id: "u0-l1", estado: "en_curso", completada_en: null },
      { leccion_id: "u9-l9" },
    ]);
    await page.goto("/");
    await esperarRuta(page);
    await esperarNodos(page, SIN_PROGRESO);
    await expect(page.getByText(TECNICO)).toHaveCount(0);
    expect(v.errores).toEqual([]);
  });

  test("respaldo: el progreso va en el archivo y, al importarlo en un dispositivo limpio, la ruta es la misma", async ({
    page,
    browser,
    baseURL,
  }) => {
    await simularCompartir(page, "sin");
    await sembrarPerfiles(page, [{ apodo: "Ana" }]);
    await sembrarProgreso(page, idSembrado("Ana", 0), [
      { leccion_id: "u0-l1", mejor_comprension: 90, intentos: 2 },
    ]);
    await entrarComo(page, "Ana");
    await abrirRespaldo(page);
    const { texto, archivo } = await leerDescarga(await guardarYDescargar(page));
    expect(archivo.perfiles[0]?.progreso_leccion).toEqual([
      expect.objectContaining({
        leccion_id: "u0-l1",
        estado: "completada",
        mejor_comprension: 90,
        intentos: 2,
      }),
    ]);
    await importarEnDispositivoLimpio(browser, baseURL, texto, async (destino) => {
      await esperarRuta(destino);
      await esperarNodos(destino, PRIMERA_HECHA);
      await destino.reload();
      await esperarRuta(destino);
      await esperarNodos(destino, PRIMERA_HECHA);
    });
  });

  test("borrar el perfil borra su progreso y deja el de los demás", async ({ page }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await sembrarProgreso(page, idSembrado("Ana", 0), [
      { leccion_id: "u0-l1" },
      { leccion_id: "u0-l2" },
    ]);
    await sembrarProgreso(page, idSembrado("Beto", 1), [{ leccion_id: "u0-l1" }]);
    await entrarComo(page, "Ana");
    const d = await abrirCuadroBorrar(page);
    await d.getByRole("button", { name: "Borrar", exact: true }).click();
    // Queda Beto: entra directo a su ruta, con su progreso.
    await esperarRuta(page);
    await esperarNodos(page, PRIMERA_HECHA);
    const filas = await leerProgreso(page);
    expect(filas.map((f) => `${f.perfil_id}:${f.leccion_id}`)).toEqual([
      `${idSembrado("Beto", 1)}:u0-l1`,
    ]);
  });

  test("perfil borrado en otra pestaña mientras se ve la ruta: nada se rompe ni queda progreso huérfano", async ({
    page,
    context,
  }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }, { apodo: "Carla" }]);
    await sembrarProgreso(page, idSembrado("Ana", 0), [{ leccion_id: "u0-l1" }]);
    await page.goto("/");
    await tarjeta(page, "Ana").click();
    await esperarRuta(page);
    await esperarNodos(page, PRIMERA_HECHA);

    const otra = await context.newPage();
    await entrarComo(otra, "Ana");
    const d = await abrirCuadroBorrar(otra);
    await d.getByRole("button", { name: "Borrar", exact: true }).click();
    await expect(quienEres(otra)).toBeVisible();
    await otra.close();

    // La primera pestaña sigue usable: ir a Perfil y volver muestra algo con sentido.
    await enlacePerfil(page).click();
    await expect(tituloPerfil(page).or(quienEres(page))).toBeVisible();
    if (await tituloPerfil(page).isVisible()) {
      await enlaceRuta(page).click();
      await expect(tituloRuta(page).or(quienEres(page))).toBeVisible();
    }
    await expect(page.getByText(TECNICO)).toHaveCount(0);
    await page.reload();
    await expect(quienEres(page)).toBeVisible();
    await expect(tarjeta(page, "Ana")).toHaveCount(0);
    expect((await leerProgreso(page)).filter((f) => f.perfil_id === idSembrado("Ana", 0))).toEqual(
      [],
    );
    expect(errores).toEqual([]);
  });

  test("si no se puede leer el progreso: mensaje claro, sin texto técnico ni pantalla en blanco", async ({
    page,
  }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await romperLecturaDeProgreso(page);
    await sembrarPerfiles(page, [{ apodo: "Ana" }]);
    await page.goto("/");
    await expect(page).toHaveURL(/\/inicio$/);
    const alerta = page.getByRole("alert").filter({ hasText: /\S/ }).first();
    await expect(alerta).toBeVisible();
    await expect(page.getByText(TECNICO)).toHaveCount(0);
    // No inventa estados: no muestra nodos como si no hubiera progreso.
    expect(await nodosEnOrden(page)).toEqual([]);
    // Pantalla con sentido: al menos un título visible.
    await expect(page.getByRole("main").getByRole("heading").first()).toBeVisible();
    expect(errores).toEqual([]);
  });
});

test.describe("Historia 2: modo temporal, sin conexión y CSP", () => {
  test("modo temporal: la ruta, los nodos y la barra funcionan sin guardar nada", async ({
    page,
    context,
  }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await simularSinGuardar(page, "sin_api");
    await abrirEnTemporal(page);
    await crearPrimero(page, "Ana"); // termina en la pestaña Perfil
    await irARuta(page);
    await esperarNodos(page, SIN_PROGRESO);
    await expect(franja(page)).toBeVisible();
    await nodo(page, "Detective de hábitos", "bloqueada").click();
    await expect(avisoBloqueada(page)).toBeVisible();
    await nodo(page, "Test de lectura", "actual").click();
    await esperarExplicacion(page);
    await salirConfirmando(page);
    await esperarNodos(page, SIN_PROGRESO);
    await irAPerfil(page, "Ana");
    const real = await almacenReal(context);
    expect(real.bases).not.toContain("lectura_datos");
    expect(real.local).toBe(0);
    expect(errores).toEqual([]);
  });

  test("sin conexión, tras la primera carga, la ruta y sus lecciones abren igual", async ({
    page,
    context,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    await sembrarPerfiles(page, [{ apodo: "Ana" }]);
    await sembrarProgreso(page, idSembrado("Ana", 0), [{ leccion_id: "u0-l1" }]);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    await page.goto("/");
    await esperarRuta(page);
    await esperarNodos(page, PRIMERA_HECHA);
    await nodo(page, "Detective de hábitos", "actual").click();
    await esperarExplicacionDetective(page);
    await salirDelDetective(page);
    await irAPerfil(page, "Ana");
    await irARuta(page);
    expect(v.errores).toEqual([]);
  });

  test("con las cabeceras reales (CSP): crear, ver la ruta, tocar nodos y cambiar de pestaña sin violaciones ni pedidos externos", async ({
    page,
  }) => {
    const sitio = await servirDistConCabeceras();
    try {
      const v = await vigilar(page, () => sitio.url);
      await page.goto(`${sitio.url}/`);
      await page.getByRole("link", { name: "Empezar" }).click();
      await page.getByRole("radio", { name: "Gato" }).check();
      await page.getByLabel("Tu apodo").fill("Mateo");
      await page.getByRole("button", { name: "Listo" }).click();
      await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toBeVisible();
      await accion(page, "Más tarde").click();
      await esperarRuta(page);
      await esperarNodos(page, SIN_PROGRESO);
      await expect(page.getByText(FRANJA_UNIDAD_2, { exact: true })).toBeVisible();
      await nodo(page, "Mi meta", "bloqueada").click();
      await expect(avisoBloqueada(page)).toBeVisible();
      await nodo(page, "Test de lectura", "actual").click();
      await esperarExplicacion(page);
      await salirConfirmando(page);
      await irAPerfil(page, "Mateo");
      await irARuta(page);
      expect(v.errores).toEqual([]);
      expect(v.ajenas).toEqual([]);
    } finally {
      await sitio.cerrar();
    }
  });

  test("crear un perfil nuevo lleva a su ruta sin progreso, con el título «Unidad 0: Punto de partida»", async ({
    page,
  }) => {
    await crearConLaInterfaz(page, "Luna");
    await accion(page, "Más tarde").click();
    await esperarRuta(page);
    await expect(page.getByRole("heading", { level: 2, name: TITULO_RUTA })).toBeVisible();
    await esperarNodos(page, SIN_PROGRESO);
  });
});

/** Importa el texto de un respaldo en un contexto nuevo (otro dispositivo) y entra al perfil. */
async function importarEnDispositivoLimpio(
  browser: Browser,
  baseURL: string | undefined,
  texto: string,
  revisar: (destino: Page) => Promise<void>,
) {
  const otro = await browser.newContext({ baseURL });
  try {
    const destino = await otro.newPage();
    await destino.goto("/");
    await expect(bienvenida(destino)).toBeVisible();
    await abrirImportar(destino);
    await elegirYVerResumen(destino, comoArchivo(texto, "lectura-respaldo-ana.json"), "Ana");
    await botonImportar(destino).click();
    await expect(listo(destino)).toBeVisible();
    await accion(destino, "Continuar").click();
    await revisar(destino);
  } finally {
    await otro.close();
  }
}
