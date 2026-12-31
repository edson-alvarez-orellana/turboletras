// @QA Bolt 015: modo lectura en «Lector de prueba». Punto rojo bajo el centro del grupo, avance
// manual (botón, toque, Espacio y flechas), retroceso, desplazamiento automático, redimensionar,
// movimiento reducido, modo oscuro, accesibilidad, pausa (también en segundo plano), cronómetro con
// reloj simulado, fin, «Leer otra vez», «Volver», «Salir» sin guardar nada, CSP y sin conexión.
// Escritas antes de implementar (D-31). Nombres de interfaz fijados en e2e/ayudas-lectura.ts.
// Bolt 017: el enlace al lector está en la pestaña Perfil; «Volver» puede regresar a la ruta o a
// Perfil (el plan no lo fija): se aceptan las dos.
// Bolt 018: «¡Perfil creado!» ya no tiene «Continuar»; aquí se usa el enlace «Más tarde», que lleva
// a la ruta como antes («Ir al punto de partida» abre el test).
import { expect, type Page, test } from "@playwright/test";
import {
  abrirLector,
  elegir,
  enlaceLector,
  esperado,
  esperarListo,
  estadoLiterata,
  grupoLetra,
  grupoSalto,
  irAlLector,
  leer,
  opcionLetra,
  parrafosDePrueba,
  tituloLector,
  vigilar,
} from "./ayudas-lector";
import {
  botonAtras,
  botonEmpezar,
  botonLeerOtraVez,
  botonPausa,
  botonSalir,
  botonSeguir,
  botonSiguiente,
  botonVolverFin,
  empezar,
  esperarIndice,
  esperarProgreso,
  esperarPuntoBajoElGrupo,
  esperarQuieto,
  grupoActual,
  medirPunto,
  movimientoDelPunto,
  otrosConColor,
  progreso,
  punto,
  ROJO_CLARO,
  ROJO_OSCURO,
  renglonesLegibles,
  segundoPlano,
  textoLector,
  tituloFin,
  tocarSiSeVe,
  volcarDatos,
} from "./ayudas-lectura";
import { accion, sembrarPerfiles } from "./ayudas-perfiles";
import { entrarComo } from "./ayudas-respaldo";
import { esperarRuta, irAPerfil, volvioARutaOPerfil } from "./ayudas-ruta";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

const ANCHOS = [320, 390, 768] as const;
/** Grupos del texto de prueba con la elección por defecto (salto 2, letra normal). */
const GRUPOS = esperado(2, "normal").grupos;
const N = GRUPOS.length;
/** Milisegundos que se dejan correr al reloj simulado después de cada toque (para los rAF). */
const TIC = 5;

/** Avanza con «Siguiente» desde `desde` hasta `hasta` (sin esperar entre toques). */
async function avanzarA(page: Page, desde: number, hasta: number) {
  for (let i = desde; i < hasta; i++) await botonSiguiente(page).click();
  await esperarIndice(page, hasta);
}

/** Avanza con el reloj simulado detenido hasta ver «¡Terminaste!»; deja correr TIC ms por toque. */
async function leerHastaElFinal(page: Page) {
  for (let i = 0; i <= N + 1; i++) {
    if (await tituloFin(page).isVisible()) break;
    await botonSiguiente(page).click();
    await page.clock.runFor(TIC);
  }
  await expect(tituloFin(page)).toBeVisible();
}

/** Deja el reloj simulado detenido (los tiempos solo avanzan con runFor). */
async function congelarReloj(page: Page) {
  const ahora = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(ahora + 1_000);
}

/** Un punto del texto, dentro de la ventana, fuera de cualquier «Seguir leyendo». */
async function puntoDelTexto(page: Page): Promise<{ x: number; y: number }> {
  return page.evaluate(() => {
    const t = document.querySelector('[data-testid="texto-lector"]');
    const caja = t?.getBoundingClientRect();
    // Si el texto está oculto (pausa), se usa la ventana entera.
    const r =
      caja && caja.width > 0 && caja.height > 0 ? caja : new DOMRect(0, 0, innerWidth, innerHeight);
    const arriba = Math.max(r.top, 0);
    const abajo = Math.min(r.bottom, innerHeight);
    const evitar = [...document.querySelectorAll("button")]
      .filter((b) => /Seguir leyendo/.test(b.textContent ?? "") || b.getAttribute("aria-label"))
      .map((b) => b.getBoundingClientRect());
    for (const fx of [0.5, 0.2, 0.8]) {
      for (const fy of [0.3, 0.15, 0.5, 0.7]) {
        const x = r.left + (r.right - r.left) * fx;
        const y = arriba + (abajo - arriba) * fy;
        if (!evitar.some((b) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom))
          return { x, y };
      }
    }
    return { x: r.left + 5, y: arriba + 5 };
  });
}

test.describe("empezar a leer", () => {
  test("en la vista previa no hay punto; al empezar aparece bajo el primer grupo, sin fondos ni controles, con el foco en «Siguiente»", async ({
    page,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    await page.setViewportSize({ width: 390, height: 800 });
    await abrirLector(page);
    await expect(botonEmpezar(page)).toBeVisible();
    await expect(punto(page)).toBeHidden();
    await expect(grupoSalto(page)).toBeVisible();

    await empezar(page);
    const a = await grupoActual(page);
    expect(a.indice).toBe(0);
    expect(a.marcados).toBe(1);
    expect(a.texto).toBe(GRUPOS[0]);
    await esperarProgreso(page, 0, N);
    await esperarQuieto(page);
    await esperarPuntoBajoElGrupo(page, "1");
    // Los controles de salto y letra desaparecen.
    await expect(grupoSalto(page)).toBeHidden();
    await expect(grupoLetra(page)).toBeHidden();
    // Los fondos de los grupos desaparecen.
    const fondos = await page.evaluate(() =>
      [...document.querySelectorAll('[data-testid="texto-lector"] [data-testid="grupo"]')]
        .map((g) => getComputedStyle(g))
        .filter((s) => s.backgroundColor !== "rgba(0, 0, 0, 0)" || s.boxShadow !== "none")
        .map((s) => `${s.backgroundColor} ${s.boxShadow}`),
    );
    expect(fondos).toEqual([]);
    // Foco en «Siguiente»; «Atrás» desactivado en el primer grupo.
    await expect(botonSiguiente(page)).toBeFocused();
    await expect(botonAtras(page)).toBeDisabled();
    // Los renglones son los mismos que en la vista previa.
    expect((await leer(page)).renglones).toEqual(esperado(2, "normal").renglones);
    expect(v.errores).toEqual([]);
  });
});

test.describe("punto bajo el centro del grupo", () => {
  test("a 320, 390 y 768 px, en varios grupos (incluidos uno de una palabra y el último), ±1 px", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const unaPalabra = GRUPOS.findIndex((g) => !g.includes(" "));
    const objetivos = [
      ...new Set([0, 1, 2, unaPalabra, Math.floor(N / 2), N - 1].filter((i) => i >= 0)),
    ].sort((a, b) => a - b);
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: 800 });
      await irAlLector(page);
      await empezar(page);
      let actual = 0;
      for (const i of objetivos) {
        await avanzarA(page, actual, i);
        actual = i;
        expect((await grupoActual(page)).texto, `${ancho} px, grupo ${i + 1}`).toBe(GRUPOS[i]);
        await esperarQuieto(page);
        await esperarPuntoBajoElGrupo(page, `${ancho} px, grupo ${i + 1}`);
      }
    }
  });
});

test.describe("avance y retroceso", () => {
  test("avanza con «Siguiente», tocando el texto, con Espacio y con flecha derecha; retrocede con «Atrás» y flecha izquierda", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await abrirLector(page);
    await empezar(page);
    await expect(botonSiguiente(page)).toBeFocused();

    // Teclado con el foco en «Siguiente»: un grupo por tecla (Espacio no avanza dos veces).
    await page.keyboard.press("Space");
    await esperarIndice(page, 1);
    await esperarProgreso(page, 1, N);
    await page.keyboard.press("ArrowRight");
    await esperarIndice(page, 2);
    await page.keyboard.press("ArrowLeft");
    await esperarIndice(page, 1);
    await esperarProgreso(page, 1, N);

    // Teclado sin foco en ningún botón.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Space");
    await esperarIndice(page, 2);
    await page.keyboard.press("ArrowRight");
    await esperarIndice(page, 3);
    await page.keyboard.press("ArrowLeft");
    await esperarIndice(page, 2);

    // Botón «Siguiente».
    await botonSiguiente(page).click();
    await esperarIndice(page, 3);
    await esperarProgreso(page, 3, N);

    // Tocar el texto avanza un grupo, aunque se toque un grupo lejano.
    await textoLector(page).click();
    await esperarIndice(page, 4);
    await textoLector(page).getByTestId("grupo").nth(30).click();
    await esperarIndice(page, 5);
    await esperarProgreso(page, 5, N);
    expect((await grupoActual(page)).texto).toBe(GRUPOS[5]);
    await esperarQuieto(page);
    await esperarPuntoBajoElGrupo(page, "6");

    // «Atrás» hasta el primer grupo; ahí queda desactivado y la flecha izquierda no hace nada.
    for (let i = 5; i > 0; i--) {
      await expect(botonAtras(page)).toBeEnabled();
      await botonAtras(page).click();
      await esperarIndice(page, i - 1);
    }
    await esperarProgreso(page, 0, N);
    await expect(botonAtras(page)).toBeDisabled();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await esperarIndice(page, 0);
    await esperarProgreso(page, 0, N);
    expect((await grupoActual(page)).marcados).toBe(1);
  });

  test("toques muy rápidos seguidos avanzan uno por toque, sin saltarse grupos", async ({
    page,
  }) => {
    expect(N).toBeGreaterThan(25);
    await page.setViewportSize({ width: 390, height: 800 });
    await abrirLector(page);
    await empezar(page);

    // Seis toques seguidos en «Siguiente», sin esperar entre uno y otro.
    for (let i = 0; i < 6; i++) await botonSiguiente(page).click({ delay: 0 });
    await esperarIndice(page, 6);

    // Seis toques rápidos en el mismo punto del texto (el navegador los ve como doble clic).
    const p = await puntoDelTexto(page);
    for (let i = 0; i < 6; i++) await page.mouse.click(p.x, p.y);
    await esperarIndice(page, 12);

    // Cinco toques en la misma tarea del navegador (antes de que la pantalla se vuelva a dibujar).
    await botonSiguiente(page).evaluate((b: HTMLElement) => {
      for (let i = 0; i < 5; i++) b.click();
    });
    await esperarIndice(page, 17);

    // Cinco flechas seguidas.
    for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
    await esperarIndice(page, 22);
    await esperarProgreso(page, 22, N);
    expect((await grupoActual(page)).texto).toBe(GRUPOS[22]);
  });

  test("desde el último grupo, avanzar termina: se ve «¡Terminaste!» con el tiempo y sin PPM", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await abrirLector(page);
    await empezar(page);
    await avanzarA(page, 0, N - 1);
    expect((await grupoActual(page)).texto).toBe(GRUPOS[N - 1]);
    await esperarProgreso(page, N - 1, N);
    await expect(tituloFin(page)).toBeHidden();
    await esperarQuieto(page);
    await esperarPuntoBajoElGrupo(page, "último");

    await botonSiguiente(page).click();
    await expect(tituloFin(page)).toBeVisible();
    const main = page.getByRole("main");
    await expect(main).toContainText(/Leíste el texto en \d+:\d{2}/);
    // Sin preguntas, la velocidad no se muestra (decisión 1).
    await expect(main).not.toContainText(/PPM|palabras por minuto/i);
    await expect(botonLeerOtraVez(page)).toBeVisible();
    await expect(botonVolverFin(page)).toBeVisible();
  });
});

test.describe("desplazamiento automático", () => {
  test("a 320 × 568 con letra grande, de principio a fin, el punto y el grupo actual siempre se ven", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 320, height: 568 });
    await abrirLector(page);
    await elegir(opcionLetra(page, "grande"));
    const { grupos, renglones } = esperado(2, "grande");
    await expect.poll(async () => (await leer(page)).renglones).toEqual(renglones);
    await esperarListo(page);
    await empezar(page);
    // El texto es más alto que la pantalla.
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight > innerHeight * 1.5),
    ).toBe(true);
    let maximo = 0;
    for (let i = 0; i < grupos.length; i++) {
      await esperarIndice(page, i);
      await esperarQuieto(page);
      const m = await medirPunto(page);
      const etiqueta = `grupo ${i + 1} de ${grupos.length} «${grupos[i]}»`;
      expect(m.enPantalla, `${etiqueta}: punto dentro de la ventana`).toBe(true);
      expect(m.sinTapar, `${etiqueta}: punto tapado por ${m.tapadoPor}`).toBe(true);
      expect(m.grupoVisible, `${etiqueta}: grupo a la vista`).toBe(true);
      expect(Math.abs(m.dx), `${etiqueta}: dx`).toBeLessThanOrEqual(1);
      expect(Math.abs(m.dy), `${etiqueta}: dy`).toBeLessThanOrEqual(1);
      maximo = Math.max(maximo, await page.evaluate(() => scrollY));
      // «Siguiente» queda al alcance del pulgar, sin tener que buscarlo.
      await expect(botonSiguiente(page)).toBeInViewport({ ratio: 1 });
      await botonSiguiente(page).click();
    }
    await expect(tituloFin(page)).toBeVisible();
    // La página sí se desplazó sola.
    expect(maximo).toBeGreaterThan(100);
  });

  test("con movimiento reducido, la página se desplaza de golpe y el punto salta sin animación", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 320, height: 568 });
    await abrirLector(page);
    await elegir(opcionLetra(page, "grande"));
    await expect
      .poll(async () => (await leer(page)).renglones)
      .toEqual(esperado(2, "grande").renglones);
    await esperarListo(page);
    await empezar(page);
    const estatico = await movimientoDelPunto(page);
    expect(estatico.transicion, "transición del punto").toBe(0);
    expect(estatico.animacion, "animación del punto").toBe(0);
    let desplazamientos = 0;
    let previo = await page.evaluate(() => scrollY);
    for (let i = 0; i < Math.min(N, 40); i++) {
      await botonSiguiente(page).click();
      const enCurso = (await movimientoDelPunto(page)).enCurso;
      expect(enCurso, `grupo ${i + 2}: animaciones en curso`).toBe(0);
      await page.waitForTimeout(120);
      const s1 = await page.evaluate(() => scrollY);
      await page.waitForTimeout(400);
      const s2 = await page.evaluate(() => scrollY);
      expect(s2, `grupo ${i + 2}: el desplazamiento no sigue después de saltar`).toBe(s1);
      if (s1 !== previo) desplazamientos++;
      previo = s1;
      if (desplazamientos >= 3) break;
    }
    expect(desplazamientos).toBeGreaterThan(0);
  });

  test("sin movimiento reducido, el punto salta con una pequeña animación", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 390, height: 800 });
    await abrirLector(page);
    await empezar(page);
    const estatico = await movimientoDelPunto(page);
    await botonSiguiente(page).click();
    const tras = await movimientoDelPunto(page);
    expect(estatico.transicion > 0 || estatico.animacion > 0 || tras.enCurso > 0).toBe(true);
  });
});

test.describe("redimensionar, girar y cargar la letra", () => {
  test("redimensionar o girar en medio de la lectura: mismo grupo, punto reubicado, mismos renglones", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await abrirLector(page);
    await empezar(page);
    await avanzarA(page, 0, 12);
    await esperarQuieto(page);
    await esperarPuntoBajoElGrupo(page, "390x800");
    const antes = await leer(page);
    for (const [ancho, alto] of [
      [320, 640],
      [768, 1024],
      [800, 390], // celular girado
      [390, 800],
    ] as const) {
      await page.setViewportSize({ width: ancho, height: alto });
      await esperarListo(page);
      await esperarIndice(page, 12);
      const a = await grupoActual(page);
      expect(a.texto, `${ancho}x${alto}`).toBe(GRUPOS[12]);
      expect(a.marcados, `${ancho}x${alto}`).toBe(1);
      await esperarProgreso(page, 12, N);
      await esperarQuieto(page);
      await esperarPuntoBajoElGrupo(page, `${ancho}x${alto}`);
      const l = await leer(page);
      expect(l.renglones, `${ancho}x${alto}`).toEqual(antes.renglones);
      expect(l.desbordados, `${ancho}x${alto}`).toEqual([]);
      expect(l.partidos, `${ancho}x${alto}`).toEqual([]);
    }
    // Sigue avanzando desde donde estaba.
    await botonSiguiente(page).click();
    await esperarIndice(page, 13);
  });

  test("si la letra termina de cargar después de empezar, el punto vuelve a quedar bajo el grupo", async ({
    page,
  }) => {
    await page.route(/literata.*\.woff2(\?|$)/i, async (r) => {
      await new Promise((ok) => setTimeout(ok, 1500));
      await r.continue();
    });
    await page.setViewportSize({ width: 360, height: 760 });
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await entrarComo(page, "Mateo");
    await enlaceLector(page).click();
    await expect(tituloLector(page)).toBeVisible();
    // Se empieza sin esperar la letra.
    await botonEmpezar(page).click();
    await expect(punto(page)).toBeVisible();
    await botonSiguiente(page).click();
    await esperarListo(page);
    expect((await estadoLiterata(page)).cargada).toBe(true);
    await esperarIndice(page, 1);
    await esperarQuieto(page);
    await esperarPuntoBajoElGrupo(page, "tras cargar Literata");
    expect((await leer(page)).renglones).toEqual(esperado(2, "normal").renglones);
  });
});

test.describe("color del punto", () => {
  test("en modo claro el punto usa el rojo del modo claro y nadie más lo usa", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await abrirLector(page);
    await empezar(page);
    expect(await punto(page).evaluate((p) => getComputedStyle(p).backgroundColor)).toBe(ROJO_CLARO);
    expect(await otrosConColor(page, ROJO_CLARO)).toEqual([]);
  });

  test("en modo oscuro el punto usa #FF4D5E y nadie más lo usa", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await abrirLector(page);
    await empezar(page);
    expect(await punto(page).evaluate((p) => getComputedStyle(p).backgroundColor)).toBe(
      ROJO_OSCURO,
    );
    expect(await otrosConColor(page, ROJO_OSCURO)).toEqual([]);
  });
});

test.describe("accesibilidad del modo lectura", () => {
  test("párrafos normales, punto oculto al lector de pantalla, progreso con texto y botones con nombre", async ({
    page,
  }) => {
    await abrirLector(page);
    await empezar(page);
    await avanzarA(page, 0, 2);
    const parrafos = parrafosDePrueba().map((p) => p.replace(/\s+/g, " ").trim());
    const info = await page.evaluate(() => {
      const raiz = document.querySelector('[data-testid="texto-lector"]') as HTMLElement;
      const renglones = [...raiz.querySelectorAll('[data-testid="renglon"]')];
      const ps: HTMLElement[] = [];
      let fueraDeP = 0;
      for (const r of renglones) {
        const p = r.closest("p");
        if (!p) fueraDeP++;
        else if (!ps.includes(p)) ps.push(p);
      }
      const conRol = [...raiz.querySelectorAll('[data-testid="grupo"], [data-testid="renglon"]')]
        .filter((e) => e.hasAttribute("role") || e.hasAttribute("aria-label"))
        .map((e) => e.outerHTML.slice(0, 80));
      const p = document.querySelector('[data-testid="punto"]') as HTMLElement;
      return {
        fueraDeP,
        // biome-ignore lint/performance/useDomNodeTextContent: innerText separa las palabras de renglones en bloque, como el lector de pantalla.
        textos: ps.map((x) => x.innerText.replace(/\s+/g, " ").trim()),
        conRol,
        textoOculto:
          !!raiz.closest('[aria-hidden="true"]') ||
          ps.some((x) => x.closest('[aria-hidden="true"]')),
        puntoOculto: p.getAttribute("aria-hidden") === "true",
        puntoSinTexto: (p.textContent ?? "").trim() === "" && !p.hasAttribute("aria-label"),
        puntoSinRol: !p.hasAttribute("role") && p.tabIndex < 0,
      };
    });
    expect(info.fueraDeP).toBe(0);
    expect(info.textos).toEqual(parrafos);
    expect(info.conRol).toEqual([]);
    expect(info.textoOculto).toBe(false);
    expect(info.puntoOculto).toBe(true);
    expect(info.puntoSinTexto).toBe(true);
    expect(info.puntoSinRol).toBe(true);
    // Cada párrafo se encuentra una sola vez.
    const main = page.getByRole("main");
    await expect(main.getByRole("paragraph").filter({ hasText: "Mateo llegó" })).toHaveCount(1);
    // Progreso: «3 de N».
    await expect(progreso(page)).toBeVisible();
    await esperarProgreso(page, 2, N);
    // Botones con nombre.
    for (const b of [botonSalir, botonPausa, botonSiguiente, botonAtras])
      await expect(b(page)).toBeVisible();
  });

  test("los botones se alcanzan con Tab y se usan con el teclado", async ({ page }) => {
    await abrirLector(page);
    await empezar(page);
    await avanzarA(page, 0, 2);
    // Recorrido con Tab: se llega a Salir, Pausa, Siguiente y Atrás.
    const alcanzados = new Set<string>();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      const nombre = await page.evaluate(() => {
        const e = document.activeElement;
        if (!(e instanceof HTMLButtonElement)) return "";
        return (e.getAttribute("aria-label") ?? e.textContent ?? "").replace(/[◀▶✕⏸]/g, "").trim();
      });
      if (nombre) alcanzados.add(nombre);
    }
    for (const n of ["Salir", "Pausa", "Siguiente", "Atrás"]) expect([...alcanzados]).toContain(n);
    // Al tabular no se avanzó.
    await esperarIndice(page, 2);

    await botonSiguiente(page).focus();
    await page.keyboard.press("Enter");
    await esperarIndice(page, 3);
    await botonAtras(page).focus();
    await page.keyboard.press("Enter");
    await esperarIndice(page, 2);
    await botonPausa(page).focus();
    await page.keyboard.press("Enter");
    await expect(botonSeguir(page)).toBeVisible();
    await botonSeguir(page).focus();
    await page.keyboard.press("Enter");
    await expect(botonSeguir(page)).toBeHidden();
    await botonSiguiente(page).click();
    await esperarIndice(page, 3);
    await botonSalir(page).focus();
    await page.keyboard.press("Enter");
    await expect(botonEmpezar(page)).toBeVisible();
  });
});

test.describe("pausa y cronómetro", () => {
  test("con reloj simulado, 65 s leyendo y 30 s en pausa muestran «1:05»; al terminar, el tiempo se detiene", async ({
    page,
  }) => {
    expect(N * TIC).toBeLessThan(900);
    await page.clock.install();
    await abrirLector(page);
    await congelarReloj(page);
    await empezar(page);
    await page.clock.runFor(40_000);
    for (let i = 0; i < 3; i++) {
      await botonSiguiente(page).click();
      await page.clock.runFor(TIC);
    }
    await esperarIndice(page, 3);
    await botonPausa(page).click();
    await expect(botonSeguir(page)).toBeVisible();
    await page.clock.runFor(30_000);
    await botonSeguir(page).click();
    await expect(botonSeguir(page)).toBeHidden();
    await page.clock.runFor(25_000);
    await leerHastaElFinal(page);
    const main = page.getByRole("main");
    await expect(main).toContainText("Leíste el texto en 1:05");
    // Detenido: más tiempo después de terminar no cambia lo mostrado.
    await page.clock.runFor(20_000);
    await expect(main).toContainText("Leíste el texto en 1:05");
    await expect(main).not.toContainText(/PPM|palabras por minuto/i);
  });

  test("Pausa tapa el texto y bloquea el avance; «Seguir leyendo» retoma en el mismo grupo", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await abrirLector(page);
    await empezar(page);
    await avanzarA(page, 0, 4);
    await esperarQuieto(page);
    expect((await renglonesLegibles(page)).length).toBeGreaterThan(0);

    await botonPausa(page).click();
    await expect(botonSeguir(page)).toBeVisible();
    await expect.poll(() => renglonesLegibles(page)).toEqual([]);
    // Donde estaba el texto, lejos del botón «Seguir leyendo».
    const lugar = await puntoDelTexto(page);

    // Nada avanza ni retrocede en pausa.
    await tocarSiSeVe(botonSiguiente(page));
    await tocarSiSeVe(botonAtras(page));
    await page.mouse.click(lugar.x, lugar.y);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowLeft");
    await expect(botonSeguir(page)).toBeVisible();
    await expect.poll(() => renglonesLegibles(page)).toEqual([]);

    await botonSeguir(page).click();
    await expect(botonSeguir(page)).toBeHidden();
    await esperarIndice(page, 4);
    await esperarProgreso(page, 4, N);
    expect((await renglonesLegibles(page)).length).toBeGreaterThan(0);
    await esperarQuieto(page);
    await esperarPuntoBajoElGrupo(page, "tras la pausa");
    await botonSiguiente(page).click();
    await esperarIndice(page, 5);
  });

  test("en segundo plano la lectura se pausa sola, no se reanuda sola y ese tiempo no cuenta", async ({
    page,
  }) => {
    await page.clock.install();
    await abrirLector(page);
    await congelarReloj(page);
    await empezar(page);
    await page.clock.runFor(10_000);
    for (let i = 0; i < 2; i++) {
      await botonSiguiente(page).click();
      await page.clock.runFor(TIC);
    }
    await esperarIndice(page, 2);

    await segundoPlano(page, true);
    await page.clock.runFor(60_000);
    await segundoPlano(page, false);
    // Al volver, se ve la pausa y el texto está tapado.
    await expect(botonSeguir(page)).toBeVisible();
    await expect.poll(() => renglonesLegibles(page)).toEqual([]);
    // No se reanuda sola ni avanza.
    await page.clock.runFor(5_000);
    await tocarSiSeVe(botonSiguiente(page));
    await page.keyboard.press("ArrowRight");
    await expect(botonSeguir(page)).toBeVisible();

    await botonSeguir(page).click();
    await expect(botonSeguir(page)).toBeHidden();
    await esperarIndice(page, 2);
    await page.clock.runFor(20_000);
    await leerHastaElFinal(page);
    await expect(page.getByRole("main")).toContainText("Leíste el texto en 0:30");
  });

  test("ya en pausa, pasar a segundo plano y volver no la quita", async ({ page }) => {
    await abrirLector(page);
    await empezar(page);
    await botonPausa(page).click();
    await expect(botonSeguir(page)).toBeVisible();
    await segundoPlano(page, true);
    await segundoPlano(page, false);
    await expect(botonSeguir(page)).toBeVisible();
    await expect.poll(() => renglonesLegibles(page)).toEqual([]);
  });
});

test.describe("leer otra vez, volver y salir sin guardar nada", () => {
  test("«Leer otra vez» vuelve a la vista previa con el cronómetro en cero; «Volver» regresa a Inicio; nada se guarda", async ({
    page,
  }) => {
    await page.clock.install();
    await abrirLector(page);
    const antes = await volcarDatos(page);
    await congelarReloj(page);

    await empezar(page);
    await page.clock.runFor(20_000);
    await leerHastaElFinal(page);
    await expect(page.getByRole("main")).toContainText("Leíste el texto en 0:20");
    expect(await volcarDatos(page)).toBe(antes);

    await botonLeerOtraVez(page).click();
    await expect(botonEmpezar(page)).toBeVisible();
    await expect(grupoSalto(page)).toBeVisible();
    await expect(punto(page)).toBeHidden();
    await expect(tituloFin(page)).toBeHidden();

    await empezar(page);
    await esperarIndice(page, 0);
    await esperarProgreso(page, 0, N);
    await page.clock.runFor(7_000);
    await leerHastaElFinal(page);
    await expect(page.getByRole("main")).toContainText("Leíste el texto en 0:07");
    expect(await volcarDatos(page)).toBe(antes);

    await botonVolverFin(page).click();
    await volvioARutaOPerfil(page);
  });

  test("«Salir» en medio de la lectura o en pausa vuelve a la vista previa y no guarda nada", async ({
    page,
  }) => {
    await abrirLector(page);
    const antes = await volcarDatos(page);

    await empezar(page);
    await avanzarA(page, 0, 3);
    await botonSalir(page).click();
    await expect(botonEmpezar(page)).toBeVisible();
    await expect(tituloLector(page)).toBeVisible();
    await expect(grupoSalto(page)).toBeVisible();
    await expect(punto(page)).toBeHidden();
    await expect(progreso(page)).toBeHidden();
    expect(await volcarDatos(page)).toBe(antes);

    // Al volver a empezar, arranca en el primer grupo.
    await empezar(page);
    await esperarIndice(page, 0);
    await esperarProgreso(page, 0, N);
    await botonPausa(page).click();
    await expect(botonSeguir(page)).toBeVisible();
    await botonSalir(page).click();
    await expect(botonEmpezar(page)).toBeVisible();
    await expect(punto(page)).toBeHidden();
    expect(await volcarDatos(page)).toBe(antes);

    // Y no queda en pausa.
    await empezar(page);
    await expect(botonSeguir(page)).toBeHidden();
    await botonSiguiente(page).click();
    await esperarIndice(page, 1);
    expect(await volcarDatos(page)).toBe(antes);
  });
});

test.describe("CSP, sin conexión y privacidad", () => {
  test("con las cabeceras reales (CSP), leer de principio a fin no da violaciones, errores ni pedidos externos", async ({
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
      await irAPerfil(page, "Mateo");
      await enlaceLector(page).click();
      await expect(tituloLector(page)).toBeVisible();
      await esperarListo(page);
      await empezar(page);
      await avanzarA(page, 0, 5);
      await esperarQuieto(page);
      await esperarPuntoBajoElGrupo(page, "con CSP");
      await botonPausa(page).click();
      await expect(botonSeguir(page)).toBeVisible();
      await botonSeguir(page).click();
      await avanzarA(page, 5, N - 1);
      await botonSiguiente(page).click();
      await expect(tituloFin(page)).toBeVisible();
      await page.waitForLoadState("networkidle");
      expect(v.errores).toEqual([]);
      expect(v.ajenas).toEqual([]);
    } finally {
      await sitio.cerrar();
    }
  });

  test("sin conexión, después de la primera carga, se lee de principio a fin sin errores", async ({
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
    await empezar(page);
    await esperarQuieto(page);
    await esperarPuntoBajoElGrupo(page, "sin conexión");
    await avanzarA(page, 0, N - 1);
    await botonSiguiente(page).click();
    await expect(tituloFin(page)).toBeVisible();
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });
});
