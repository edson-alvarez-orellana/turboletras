// @QA Bolt 014, historia 2: pantalla «Lector de prueba». Renglones fijos en cualquier ancho, letra
// escalada, Literata desde la app, sin conexión, accesibilidad y controles de salto y letra.
// Bolt 017: «Probar el lector (vista previa)» pasó a la pestaña Perfil; /inicio es la ruta. «← Volver»
// puede regresar a la ruta o a Perfil (el plan no lo fija): se aceptan las dos.
// Bolt 018: «¡Perfil creado!» ya no tiene «Continuar»; aquí se usa el enlace «Más tarde», que lleva
// a la ruta como antes («Ir al punto de partida» abre el test).
import { expect, test } from "@playwright/test";
import {
  abrirLector,
  elegir,
  enlaceLector,
  esperado,
  esperarListo,
  esperarOtroTamano,
  estadoLiterata,
  estaElegida,
  grupoLetra,
  grupoSalto,
  irAlLector,
  leer,
  opcionLetra,
  opcionSalto,
  parrafosDePrueba,
  tituloLector,
  vigilar,
} from "./ayudas-lector";
import { accion, focoEnTitulo, leerBase, sembrarPerfiles } from "./ayudas-perfiles";
import { entrarComo } from "./ayudas-respaldo";
import { asegurarPerfil, esperarRuta, irAPerfil, volvioARutaOPerfil } from "./ayudas-ruta";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

const ANCHOS = [320, 390, 768] as const;

test.describe("entrada y salida", () => {
  test("la pestaña Perfil ofrece «Probar el lector (vista previa)», abre la pantalla con el foco en el título y ← Volver regresa", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await entrarComo(page, "Mateo");
    await expect(enlaceLector(page)).toBeVisible();
    await enlaceLector(page).click();
    await expect(tituloLector(page)).toBeVisible();
    await focoEnTitulo(page);
    await expect(tituloLector(page)).toBeFocused();
    await accion(page, "← Volver").click();
    await volvioARutaOPerfil(page);
  });
});

test.describe("renglones fijos y letra escalada", () => {
  test("a 320, 390 y 768 px los renglones son los mismos; solo cambia la letra, entre 15 y 30 px", async ({
    page,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    const { renglones, grupos } = esperado(2, "normal");
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    const tamanos: number[] = [];
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: 800 });
      await irAlLector(page);
      const l = await leer(page);
      expect(l.renglones, `${ancho} px`).toEqual(renglones);
      expect(l.grupos, `${ancho} px`).toEqual(grupos);
      expect(l.desbordados, `${ancho} px: renglones desbordados`).toEqual([]);
      expect(l.partidos, `${ancho} px: renglones en más de una línea`).toEqual([]);
      expect(l.scrollHorizontal, `${ancho} px: scroll horizontal`).toBe(false);
      // Todos los renglones con la misma letra, dentro del mínimo y el máximo.
      expect(new Set(l.tamanos).size, `${ancho} px`).toBe(1);
      const t = l.tamanos[0] as number;
      expect(t).toBeGreaterThanOrEqual(15);
      expect(t).toBeLessThanOrEqual(30);
      // El renglón más largo llena el ancho (salvo que la letra esté en un tope).
      if (t > 15 && t < 30) expect(l.llenado, `${ancho} px: llenado`).toBeGreaterThanOrEqual(0.85);
      tamanos.push(t);
    }
    const [a320, a390, a768] = tamanos as [number, number, number];
    expect(a320).toBeLessThan(a390);
    expect(a390).toBeLessThanOrEqual(a768);
    expect(a320).toBeLessThan(a768);
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });

  test("redimensionar o girar no cambia los renglones: solo se reescala la letra", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await abrirLector(page);
    const antes = await leer(page);
    expect(antes.renglones).toEqual(esperado(2, "normal").renglones);
    for (const [ancho, alto] of [
      [320, 640],
      [768, 1024],
      [800, 390], // celular girado
    ] as const) {
      const previo = (await leer(page)).tamanos[0] as number;
      await page.setViewportSize({ width: ancho, height: alto });
      if (ancho !== 800) await esperarOtroTamano(page, previo);
      else await esperarListo(page);
      const l = await leer(page);
      expect(l.renglones, `${ancho}x${alto}`).toEqual(antes.renglones);
      expect(l.grupos, `${ancho}x${alto}`).toEqual(antes.grupos);
      expect(l.desbordados, `${ancho}x${alto}`).toEqual([]);
      expect(l.partidos, `${ancho}x${alto}`).toEqual([]);
    }
  });

  test("la letra se calcula después de que carga Literata (aunque la fuente tarde)", async ({
    page,
  }) => {
    await page.route(/literata.*\.woff2(\?|$)/i, async (r) => {
      await new Promise((ok) => setTimeout(ok, 1500));
      await r.continue();
    });
    await page.setViewportSize({ width: 360, height: 760 });
    await abrirLector(page);
    expect((await estadoLiterata(page)).cargada).toBe(true);
    const l = await leer(page);
    expect(l.desbordados).toEqual([]);
    expect(l.partidos).toEqual([]);
    const t = l.tamanos[0] as number;
    if (t > 15 && t < 30) expect(l.llenado).toBeGreaterThanOrEqual(0.85);
    expect(l.llenado).toBeLessThanOrEqual(1.01);
  });
});

test.describe("controles de salto y letra", () => {
  test("tienen nombre accesible; por defecto salto 2 y letra normal", async ({ page }) => {
    await abrirLector(page);
    await expect(grupoSalto(page)).toBeVisible();
    await expect(grupoLetra(page)).toBeVisible();
    for (const s of [2, 3, 4] as const) await expect(opcionSalto(page, s)).toBeVisible();
    for (const l of ["pequena", "normal", "grande"] as const)
      await expect(opcionLetra(page, l)).toBeVisible();
    expect(await estaElegida(opcionSalto(page, 2))).toBe(true);
    expect(await estaElegida(opcionSalto(page, 3))).toBe(false);
    expect(await estaElegida(opcionSalto(page, 4))).toBe(false);
    expect(await estaElegida(opcionLetra(page, "normal"))).toBe(true);
    expect(await estaElegida(opcionLetra(page, "pequena"))).toBe(false);
    expect(await estaElegida(opcionLetra(page, "grande"))).toBe(false);
  });

  test("cambiar el salto o la letra rearma los grupos y los renglones", async ({ page }) => {
    await abrirLector(page);
    const base = esperado(2, "normal");
    expect((await leer(page)).renglones).toEqual(base.renglones);
    for (const [salto, letra] of [
      [3, "normal"],
      [4, "normal"],
      [4, "grande"],
      [2, "grande"],
      [2, "pequena"],
    ] as const) {
      await elegir(opcionSalto(page, salto));
      await elegir(opcionLetra(page, letra));
      const e = esperado(salto, letra);
      await expect.poll(async () => (await leer(page)).renglones).toEqual(e.renglones);
      await esperarListo(page);
      const l = await leer(page);
      expect(l.grupos, `salto ${salto}, ${letra}`).toEqual(e.grupos);
      expect(l.desbordados, `salto ${salto}, ${letra}`).toEqual([]);
      expect(l.partidos, `salto ${salto}, ${letra}`).toEqual([]);
      expect(await estaElegida(opcionSalto(page, salto))).toBe(true);
      expect(await estaElegida(opcionLetra(page, letra))).toBe(true);
    }
    // Sanidad: las combinaciones de verdad componen distinto.
    expect(esperado(3, "normal").grupos).not.toEqual(base.grupos);
    expect(esperado(2, "grande").renglones).not.toEqual(base.renglones);
  });

  test("la elección no se guarda en el perfil: al volver a entrar está otra vez en salto 2 y normal", async ({
    page,
  }) => {
    await abrirLector(page);
    await elegir(opcionSalto(page, 4));
    await elegir(opcionLetra(page, "grande"));
    await expect
      .poll(async () => (await leer(page)).renglones)
      .toEqual(esperado(4, "grande").renglones);
    await accion(page, "← Volver").click();
    await volvioARutaOPerfil(page);
    await asegurarPerfil(page);
    await enlaceLector(page).click();
    await expect(tituloLector(page)).toBeVisible();
    await esperarListo(page);
    expect(await estaElegida(opcionSalto(page, 2))).toBe(true);
    expect(await estaElegida(opcionLetra(page, "normal"))).toBe(true);
    expect((await leer(page)).renglones).toEqual(esperado(2, "normal").renglones);
    // El perfil guardado no cambió.
    const tamano = await page.evaluate(async () => {
      const db: IDBDatabase = await new Promise((ok, mal) => {
        const req = indexedDB.open("lectura_datos");
        req.onsuccess = () => ok(req.result);
        req.onerror = () => mal(req.error);
      });
      const perfiles: { tamano_letra: string }[] = await new Promise((ok, mal) => {
        const r = db.transaction("perfiles").objectStore("perfiles").getAll();
        r.onsuccess = () => ok(r.result);
        r.onerror = () => mal(r.error);
      });
      db.close();
      return perfiles.map((p) => p.tamano_letra);
    });
    expect(tamano).toEqual(["normal"]);
    expect((await leerBase(page)).perfiles).toHaveLength(1);
  });

  test("se usan con teclado", async ({ page }) => {
    await abrirLector(page);
    await expect(tituloLector(page)).toBeFocused();
    /** Avanza con Tab hasta que el foco quede dentro del grupo; devuelve si es un radio. */
    async function tabHasta(grupo: ReturnType<typeof grupoSalto>) {
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press("Tab");
        if (await grupo.evaluate((g) => g.contains(document.activeElement))) {
          return page.evaluate(() => (document.activeElement as HTMLInputElement).type === "radio");
        }
      }
      throw new Error("El grupo no se alcanza con Tab");
    }
    /** Lleva el foco a la opción y la activa con el teclado. */
    async function activar(
      grupo: ReturnType<typeof grupoSalto>,
      objetivo: ReturnType<typeof opcionSalto>,
    ) {
      const esRadio = await tabHasta(grupo);
      for (let i = 0; i < 6; i++) {
        if (await objetivo.evaluate((e) => e === document.activeElement)) break;
        await page.keyboard.press(esRadio ? "ArrowRight" : "Tab");
      }
      await expect(objetivo).toBeFocused();
      if (!esRadio) await page.keyboard.press("Enter");
      else if (!(await estaElegida(objetivo))) await page.keyboard.press("Space");
      expect(await estaElegida(objetivo)).toBe(true);
    }
    await activar(grupoSalto(page), opcionSalto(page, 3));
    await expect
      .poll(async () => (await leer(page)).renglones)
      .toEqual(esperado(3, "normal").renglones);
    await activar(grupoLetra(page), opcionLetra(page, "grande"));
    await expect
      .poll(async () => (await leer(page)).renglones)
      .toEqual(esperado(3, "grande").renglones);
  });
});

test.describe("accesibilidad del texto", () => {
  test("el texto se lee como párrafos normales, uno por párrafo y en orden; los grupos no tienen rol", async ({
    page,
  }) => {
    await abrirLector(page);
    const parrafos = parrafosDePrueba().map((p) => p.replace(/\s+/g, " ").trim());
    const info = await page.evaluate(() => {
      const visible = (e: Element) => e.checkVisibility({ visibilityProperty: true });
      const renglones = [...document.querySelectorAll('[data-testid="renglon"]')].filter(visible);
      const ps: HTMLElement[] = [];
      let fueraDeP = 0;
      for (const r of renglones) {
        const p = r.closest("p");
        if (!p) fueraDeP++;
        else if (!ps.includes(p)) ps.push(p);
      }
      const conRol = [
        ...document.querySelectorAll('[data-testid="grupo"], [data-testid="renglon"]'),
      ]
        .filter(visible)
        .filter((e) => e.hasAttribute("role") || e.hasAttribute("aria-label"))
        .map((e) => e.outerHTML.slice(0, 80));
      const ocultos = ps.filter((p) => p.closest('[aria-hidden="true"]')).length;
      return {
        fueraDeP,
        // biome-ignore lint/performance/useDomNodeTextContent: innerText separa las palabras de renglones en bloque, como el lector de pantalla.
        textos: ps.map((p) => p.innerText.replace(/\s+/g, " ").trim()),
        conRol,
        ocultos,
      };
    });
    expect(info.fueraDeP).toBe(0);
    expect(info.textos).toEqual(parrafos);
    expect(info.conRol).toEqual([]);
    expect(info.ocultos).toBe(0);
    // El lector de pantalla encuentra cada párrafo una sola vez (el elemento de medida no cuenta).
    const main = page.getByRole("main");
    await expect(main.getByRole("paragraph").filter({ hasText: "Mateo llegó" })).toHaveCount(1);
    await expect(main.getByRole("paragraph").filter({ hasText: "Alguien quiere" })).toHaveCount(1);
  });
});

test.describe("Literata, sin conexión y privacidad", () => {
  test("el texto usa Literata servida desde la propia app y no se pide nada a otros sitios", async ({
    page,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    await abrirLector(page);
    const f = await estadoLiterata(page);
    expect(f.check).toBe(true);
    expect(f.cargada).toBe(true);
    expect(
      f.recursos.some((u) => u.startsWith(f.origen) && /\/fonts\/.*literata.*\.woff2/i.test(u)),
    ).toBe(true);
    expect((await leer(page)).familia).toMatch(/^\s*["']?Literata/);
    await page.waitForLoadState("networkidle");
    expect(v.ajenas).toEqual([]);
    expect(v.errores).toEqual([]);
  });

  test("sin conexión, después de la primera carga, abre con Literata y sin errores", async ({
    page,
    context,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    await irAlLector(page);
    const f = await estadoLiterata(page);
    expect(f.check).toBe(true);
    expect(f.cargada).toBe(true);
    const l = await leer(page);
    expect(l.renglones).toEqual(esperado(2, "normal").renglones);
    expect(l.desbordados).toEqual([]);
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });

  test("con las cabeceras reales (CSP) no hay violaciones ni errores", async ({ page }) => {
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
      await irAPerfil(page, "Mateo");
      await enlaceLector(page).click();
      await expect(tituloLector(page)).toBeVisible();
      await esperarListo(page);
      const f = await estadoLiterata(page);
      expect(f.cargada).toBe(true);
      expect((await leer(page)).renglones).toEqual(esperado(2, "normal").renglones);
      await elegir(opcionSalto(page, 3));
      await expect
        .poll(async () => (await leer(page)).renglones)
        .toEqual(esperado(3, "normal").renglones);
      expect(v.errores).toEqual([]);
      expect(v.ajenas).toEqual([]);
    } finally {
      await sitio.cerrar();
    }
  });
});
