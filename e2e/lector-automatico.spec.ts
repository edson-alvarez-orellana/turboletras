// @QA Bolt 016, historia 1: modo automático en «Lector de prueba». Control Modo y Velocidad, avance
// solo con los tiempos de tiemposDelTexto (reloj simulado), duración total, barra de progreso y
// desplazamiento, «Atrás» y flecha izquierda, tocar el texto no avanza, pausa (botón, Espacio y
// segundo plano) con el grupo contando su tiempo completo al seguir, fin sin PPM, «Salir» y «Volver»
// a mitad sin temporizadores vivos, nada guardado, CSP y sin conexión. Escritas antes de implementar
// (D-31). Nombres de interfaz fijados en e2e/ayudas-resultados.ts.
//
// Interpretaciones fijadas:
// - El primer grupo empieza a contar al tocar «Empezar a leer».
// - «Atrás» y la flecha izquierda vuelven un grupo y ese grupo cuenta su tiempo completo.
// - Tocar el texto no cambia nada, ni el grupo ni el tiempo que le queda.
// - En pausa, Espacio (sin foco en un botón) sigue la lectura.
//
// Bolt 017: el enlace al lector está en la pestaña Perfil; «atrás» del navegador vuelve a /perfil.
// Bolt 018: «¡Perfil creado!» ya no tiene «Continuar»; aquí se usa el enlace «Más tarde», que lleva
// a la ruta como antes («Ir al punto de partida» abre el test).
import { expect, type Page, test } from "@playwright/test";
import {
  abrirLector,
  elegir,
  enlaceLector,
  esperarListo,
  grupoLetra,
  grupoSalto,
  irAlLector,
  opcionLetra,
  opcionSalto,
  tituloLector,
  vigilar,
} from "./ayudas-lector";
import {
  boton,
  botonAtras,
  botonEmpezar,
  botonPausa,
  botonSalir,
  botonSeguir,
  botonSiguiente,
  esperarIndice,
  esperarProgreso,
  esperarPuntoBajoElGrupo,
  esperarQuieto,
  grupoActual,
  medirPunto,
  progreso,
  punto,
  renglonesLegibles,
  segundoPlano,
  textoLector,
  tituloFin,
  volcarDatos,
} from "./ayudas-lectura";
import { accion, sembrarPerfiles } from "./ayudas-perfiles";
import {
  botonResponder,
  congelarReloj,
  correrHastaElFin,
  cumplirTiempo,
  datosDelTexto,
  deslizadorVelocidad,
  elegirAutomatico,
  grupoModo,
  opcionAutomatico,
  opcionManual,
  rastrearTemporizadores,
  temporizadoresPendientes,
} from "./ayudas-resultados";
import { esperarRuta, irAPerfil } from "./ayudas-ruta";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

/** Texto de prueba con la elección por defecto (salto 2, letra normal) a 200 PPM. */
const D200 = datosDelTexto(2, "normal", 200);
const N = D200.grupos.length;
const t = (i: number) => D200.tiempos[i] as number;

/** Abre el lector con reloj simulado detenido, elige «Automático» y empieza. */
async function empezarAutomatico(page: Page, ppm = 200) {
  await page.clock.install();
  await abrirLector(page);
  await congelarReloj(page);
  await elegirAutomatico(page, ppm);
  await botonEmpezar(page).click();
  await expect(punto(page)).toBeVisible();
  await expect(textoLector(page)).toBeVisible();
  await esperarIndice(page, 0);
}

/** Cumple el tiempo de los grupos desde `desde` hasta `hasta` (sin incluirlo). */
async function cumplirHasta(page: Page, desde: number, hasta: number) {
  for (let i = desde; i < hasta; i++) await cumplirTiempo(page, i, t(i));
  await esperarIndice(page, hasta);
}

/** Quita el foco de cualquier botón (para probar las teclas sobre la página). */
const sinFoco = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

test.describe("control Modo y Velocidad en la vista previa", () => {
  test("«Manual» va marcado; con «Automático» aparece «Velocidad» en 200 PPM, de 100 a 500 de 25 en 25, con teclado; con «Manual» desaparece", async ({
    page,
  }) => {
    await abrirLector(page);
    await expect(grupoModo(page)).toBeVisible();
    await expect(opcionManual(page)).toBeChecked();
    await expect(opcionAutomatico(page)).not.toBeChecked();
    await expect(deslizadorVelocidad(page)).toHaveCount(0);
    await expect(page.locator('input[type="range"]')).toHaveCount(0);

    await opcionAutomatico(page).check();
    await expect(opcionManual(page)).not.toBeChecked();
    const d = deslizadorVelocidad(page);
    await expect(d).toBeVisible();
    await expect(d).toHaveAttribute("type", "range");
    await expect(d).toHaveAttribute("min", "100");
    await expect(d).toHaveAttribute("max", "500");
    await expect(d).toHaveAttribute("step", "25");
    await expect(d).toHaveValue("200");
    await expect(d).toHaveAttribute("aria-valuetext", "200 PPM");

    // Teclado: de 25 en 25, sin pasar de los bordes.
    await d.focus();
    await page.keyboard.press("ArrowRight");
    await expect(d).toHaveValue("225");
    await expect(d).toHaveAttribute("aria-valuetext", "225 PPM");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(d).toHaveValue("175");
    await expect(d).toHaveAttribute("aria-valuetext", "175 PPM");
    await page.keyboard.press("End");
    await expect(d).toHaveValue("500");
    await expect(d).toHaveAttribute("aria-valuetext", "500 PPM");
    await page.keyboard.press("ArrowRight");
    await expect(d).toHaveValue("500");
    await page.keyboard.press("Home");
    await expect(d).toHaveValue("100");
    await expect(d).toHaveAttribute("aria-valuetext", "100 PPM");
    await page.keyboard.press("ArrowLeft");
    await expect(d).toHaveValue("100");

    // Los radios de Modo también se usan con el teclado.
    await opcionManual(page).check();
    await expect(deslizadorVelocidad(page)).toHaveCount(0);
    await opcionManual(page).focus();
    await page.keyboard.press("ArrowDown");
    await expect(opcionAutomatico(page)).toBeChecked();
    await expect(deslizadorVelocidad(page)).toBeVisible();
    await opcionManual(page).check();
    await expect(deslizadorVelocidad(page)).toHaveCount(0);

    // Salto y letra siguen ahí.
    await expect(grupoSalto(page)).toBeVisible();
    await expect(grupoLetra(page)).toBeVisible();
  });

  test("al empezar a leer, los controles de Modo y Velocidad desaparecen", async ({ page }) => {
    await abrirLector(page);
    await elegirAutomatico(page);
    await botonEmpezar(page).click();
    await expect(punto(page)).toBeVisible();
    await expect(grupoModo(page)).toBeHidden();
    await expect(deslizadorVelocidad(page)).toHaveCount(0);
  });
});

test.describe("controles de la lectura automática", () => {
  test("arriba «Salir» y el progreso; abajo «Atrás» y «Pausa»; un solo «Pausa» y ningún «Siguiente»", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await empezarAutomatico(page);
    await expect(botonSalir(page)).toBeVisible();
    await expect(progreso(page)).toBeVisible();
    await esperarProgreso(page, 0, N);
    await expect(page.getByRole("button", { name: "Pausa", exact: true })).toHaveCount(1);
    await expect(botonPausa(page)).toBeVisible();
    await expect(botonAtras(page)).toBeVisible();
    await expect(page.getByRole("button", { name: /Siguiente/ })).toHaveCount(0);
    // «Pausa» y «Atrás» van abajo: debajo de la barra de progreso y de «Salir».
    const cajaProgreso = await progreso(page).boundingBox();
    const cajaSalir = await botonSalir(page).boundingBox();
    const cajaPausa = await botonPausa(page).boundingBox();
    const cajaAtras = await botonAtras(page).boundingBox();
    if (!cajaProgreso || !cajaSalir || !cajaPausa || !cajaAtras)
      throw new Error("Falta un control");
    for (const c of [cajaPausa, cajaAtras]) {
      expect(c.y).toBeGreaterThan(cajaProgreso.y + cajaProgreso.height);
      expect(c.y).toBeGreaterThan(cajaSalir.y + cajaSalir.height);
    }
    // Al alcance del pulgar.
    await expect(botonPausa(page)).toBeInViewport({ ratio: 1 });
    await expect(botonAtras(page)).toBeInViewport({ ratio: 1 });
  });

  test("en manual, todo sigue como en el Bolt 015 («Siguiente» abajo y «Pausa» arriba)", async ({
    page,
  }) => {
    await abrirLector(page);
    await expect(opcionManual(page)).toBeChecked();
    await botonEmpezar(page).click();
    await expect(botonSiguiente(page)).toBeVisible();
    await expect(botonSiguiente(page)).toBeFocused();
    await expect(botonPausa(page)).toBeVisible();
    // Sin reloj: en manual el punto no avanza solo.
    await page.waitForTimeout(1_500);
    expect((await grupoActual(page)).indice).toBe(0);
  });
});

test.describe("avance automático con reloj simulado", () => {
  test("a 200 PPM, cada grupo cambia a su tiempo (ni antes ni después); el texto dura palabras ÷ 200 × 60 000 ms y termina sin PPM", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 390, height: 800 });
    await empezarAutomatico(page);
    let corrido = 0;
    for (let i = 0; i < N; i++) {
      await esperarProgreso(page, i, N);
      expect((await grupoActual(page)).texto, `grupo ${i + 1}`).toBe(D200.grupos[i]);
      corrido += await cumplirTiempo(page, i, t(i));
    }
    await expect(tituloFin(page)).toBeVisible();
    // Duración total: palabras ÷ 200 × 60 000 ms, con un grupo de margen.
    const unGrupo = Math.max(...D200.tiempos);
    expect(Math.abs(corrido - D200.total)).toBeLessThanOrEqual(unGrupo);
    // Fin: el tiempo, «Responder preguntas» y nada de PPM (la velocidad es la configurada).
    const main = page.getByRole("main");
    await expect(main).toContainText(/Leíste el texto en \d+:\d{2}/);
    await expect(main).not.toContainText(/PPM|palabras por minuto/i);
    await expect(botonResponder(page)).toBeVisible();
    await expect(boton(page, "Leer otra vez")).toBeVisible();
    // Después de terminar, el reloj sigue y nada cambia.
    await page.clock.runFor(30_000);
    await expect(tituloFin(page)).toBeVisible();
    await expect(main).not.toContainText(/PPM|palabras por minuto/i);
  });

  test("a 500 PPM los tiempos son los de tiemposDelTexto a 500", async ({ page }) => {
    const d500 = datosDelTexto(2, "normal", 500);
    await empezarAutomatico(page, 500);
    for (let i = 0; i < 6; i++) await cumplirTiempo(page, i, d500.tiempos[i] as number);
    await esperarIndice(page, 6);
  });

  test("con salto 3 y letra grande se usan los tiempos de esa composición", async ({ page }) => {
    const d = datosDelTexto(3, "grande", 200);
    await page.clock.install();
    await abrirLector(page);
    await congelarReloj(page);
    await elegir(opcionSalto(page, 3));
    await elegir(opcionLetra(page, "grande"));
    await esperarListo(page);
    await elegirAutomatico(page);
    await botonEmpezar(page).click();
    await esperarIndice(page, 0);
    expect((await grupoActual(page)).total).toBe(d.grupos.length);
    for (let i = 0; i < 6; i++) {
      expect((await grupoActual(page)).texto).toBe(d.grupos[i]);
      await cumplirTiempo(page, i, d.tiempos[i] as number);
    }
  });

  test("a 320 × 568 con letra grande, de principio a fin, la página se desplaza sola y el punto y el grupo siempre se ven", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const d = datosDelTexto(2, "grande", 500);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.clock.install();
    await abrirLector(page);
    await congelarReloj(page);
    await elegir(opcionLetra(page, "grande"));
    await esperarListo(page);
    await elegirAutomatico(page, 500);
    await botonEmpezar(page).click();
    await esperarIndice(page, 0);
    let maximo = 0;
    for (let i = 0; i < d.grupos.length; i++) {
      await esperarProgreso(page, i, d.grupos.length);
      await esperarQuieto(page);
      const m = await medirPunto(page);
      const etiqueta = `grupo ${i + 1} de ${d.grupos.length} «${d.grupos[i]}»`;
      expect(m.enPantalla, `${etiqueta}: punto dentro de la ventana`).toBe(true);
      expect(m.sinTapar, `${etiqueta}: punto tapado por ${m.tapadoPor}`).toBe(true);
      expect(m.grupoVisible, `${etiqueta}: grupo a la vista`).toBe(true);
      expect(Math.abs(m.dx), `${etiqueta}: dx`).toBeLessThanOrEqual(1);
      expect(Math.abs(m.dy), `${etiqueta}: dy`).toBeLessThanOrEqual(1);
      maximo = Math.max(maximo, await page.evaluate(() => scrollY));
      await expect(botonPausa(page)).toBeInViewport({ ratio: 1 });
      await cumplirTiempo(page, i, d.tiempos[i] as number, etiqueta);
    }
    await expect(tituloFin(page)).toBeVisible();
    expect(maximo).toBeGreaterThan(100);
  });
});

test.describe("retroceder y tocar el texto", () => {
  test("«Atrás» vuelve un grupo y sigue desde ahí, con el tiempo completo de ese grupo", async ({
    page,
  }) => {
    await empezarAutomatico(page);
    await cumplirHasta(page, 0, 3);
    // A mitad del grupo 4, «Atrás».
    await page.clock.runFor(Math.floor(t(3) / 2));
    await botonAtras(page).click();
    await esperarIndice(page, 2);
    await esperarProgreso(page, 2, N);
    await esperarQuieto(page);
    await esperarPuntoBajoElGrupo(page, "tras «Atrás»");
    await cumplirTiempo(page, 2, t(2), "grupo 3 tras «Atrás»");
    await cumplirTiempo(page, 3, t(3), "grupo 4 tras «Atrás»");
    await esperarIndice(page, 4);
  });

  test("la flecha izquierda vuelve un grupo y sigue desde ahí", async ({ page }) => {
    await empezarAutomatico(page);
    await cumplirHasta(page, 0, 4);
    await page.clock.runFor(Math.floor(t(4) / 3));
    await sinFoco(page);
    await page.keyboard.press("ArrowLeft");
    await esperarIndice(page, 3);
    await cumplirTiempo(page, 3, t(3), "grupo 4 tras la flecha");
    await esperarIndice(page, 4);
    // Con el foco en «Pausa» también funciona (la flecha no es de ese botón).
    await botonPausa(page).focus();
    await page.clock.runFor(Math.floor(t(4) / 3));
    await page.keyboard.press("ArrowLeft");
    await esperarIndice(page, 3);
    await expect(botonSeguir(page)).toBeHidden();
    await cumplirTiempo(page, 3, t(3), "grupo 4 tras la flecha con foco en Pausa");
  });

  test("tocar el texto no avanza ni cambia el tiempo que le queda al grupo", async ({ page }) => {
    await empezarAutomatico(page);
    await cumplirHasta(page, 0, 2);
    const tercio = Math.floor(t(2) / 3);
    await page.clock.runFor(tercio);
    await textoLector(page).click();
    await textoLector(page).getByTestId("grupo").nth(30).click();
    await textoLector(page).getByTestId("grupo").nth(1).click();
    await page.waitForTimeout(200);
    expect((await grupoActual(page)).indice).toBe(2);
    await esperarProgreso(page, 2, N);
    // Le queda lo mismo que si no se hubiera tocado.
    await cumplirTiempo(page, 2, t(2) - tercio, "grupo 3 tras tocar el texto");
    await esperarIndice(page, 3);
  });
});

test.describe("pausa en automático", () => {
  test("«Pausa» detiene el punto y tapa el texto; al seguir, el grupo cuenta su tiempo completo", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await empezarAutomatico(page);
    await cumplirHasta(page, 0, 2);
    await page.clock.runFor(Math.floor(t(2) / 2));
    await botonPausa(page).click();
    await expect(botonSeguir(page)).toBeVisible();
    await expect.poll(() => renglonesLegibles(page)).toEqual([]);
    // Un minuto en pausa: nada avanza.
    await page.clock.runFor(60_000);
    await expect(botonSeguir(page)).toBeVisible();
    expect((await grupoActual(page)).indice).toBe(2);
    await expect(tituloFin(page)).toBeHidden();

    await botonSeguir(page).click();
    await expect(botonSeguir(page)).toBeHidden();
    expect((await renglonesLegibles(page)).length).toBeGreaterThan(0);
    await cumplirTiempo(page, 2, t(2), "grupo 3 después de la pausa");
    await cumplirTiempo(page, 3, t(3));
  });

  test("Espacio pausa y sigue (sin foco en un botón y con el foco en «Pausa»)", async ({
    page,
  }) => {
    await empezarAutomatico(page);
    await cumplirHasta(page, 0, 1);
    // Sin foco en ningún botón.
    await page.clock.runFor(Math.floor(t(1) / 2));
    await sinFoco(page);
    await page.keyboard.press("Space");
    await expect(botonSeguir(page)).toBeVisible();
    await expect.poll(() => renglonesLegibles(page)).toEqual([]);
    await page.clock.runFor(30_000);
    expect((await grupoActual(page)).indice).toBe(1);
    await sinFoco(page);
    await page.keyboard.press("Space");
    await expect(botonSeguir(page)).toBeHidden();
    await cumplirTiempo(page, 1, t(1), "grupo 2 tras Espacio");

    // Con el foco en «Pausa»: un Espacio pausa una sola vez (no pausa y sigue a la vez).
    await page.clock.runFor(Math.floor(t(2) / 2));
    await botonPausa(page).focus();
    await page.keyboard.press("Space");
    await expect(botonSeguir(page)).toBeVisible();
    await page.clock.runFor(10_000);
    await page.waitForTimeout(200);
    await expect(botonSeguir(page)).toBeVisible();
    expect((await grupoActual(page)).indice).toBe(2);
    // Con el foco en «Seguir leyendo», Espacio sigue.
    await botonSeguir(page).focus();
    await page.keyboard.press("Space");
    await expect(botonSeguir(page)).toBeHidden();
    await cumplirTiempo(page, 2, t(2), "grupo 3 tras Espacio en los botones");
  });

  test("en segundo plano se pausa sola, no avanza ni se reanuda sola; al seguir, el grupo cuenta su tiempo completo", async ({
    page,
  }) => {
    await empezarAutomatico(page);
    await cumplirHasta(page, 0, 3);
    await page.clock.runFor(Math.floor(t(3) / 2));
    await segundoPlano(page, true);
    await page.clock.runFor(60_000);
    await segundoPlano(page, false);
    await expect(botonSeguir(page)).toBeVisible();
    await expect.poll(() => renglonesLegibles(page)).toEqual([]);
    await page.clock.runFor(5_000);
    await expect(botonSeguir(page)).toBeVisible();
    expect((await grupoActual(page)).indice).toBe(3);

    await botonSeguir(page).click();
    await expect(botonSeguir(page)).toBeHidden();
    await cumplirTiempo(page, 3, t(3), "grupo 4 tras el segundo plano");
    await cumplirTiempo(page, 4, t(4));
  });
});

test.describe("salir a mitad sin dejar temporizadores", () => {
  test("«Salir» a mitad detiene el avance: ningún temporizador sigue y no se guarda nada", async ({
    page,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    await empezarAutomatico(page);
    const antes = await volcarDatos(page);
    await rastrearTemporizadores(page);
    await cumplirHasta(page, 0, 2);
    await page.clock.runFor(Math.floor(t(2) / 2));
    await botonSalir(page).click();
    await expect(botonEmpezar(page)).toBeVisible();
    await expect(tituloLector(page)).toBeVisible();
    await expect(punto(page)).toBeHidden();
    await expect(progreso(page)).toBeHidden();
    expect(await temporizadoresPendientes(page)).toEqual([]);
    // Dos minutos después, todo sigue igual.
    await page.clock.runFor(120_000);
    await expect(botonEmpezar(page)).toBeVisible();
    await expect(tituloFin(page)).toBeHidden();
    expect(await volcarDatos(page)).toBe(antes);

    // Al empezar otra vez, arranca en el primer grupo con su tiempo completo (nada viejo lo mueve).
    await elegirAutomatico(page);
    await botonEmpezar(page).click();
    await esperarIndice(page, 0);
    await esperarProgreso(page, 0, N);
    await cumplirTiempo(page, 0, t(0), "grupo 1 al empezar otra vez");
    await cumplirTiempo(page, 1, t(1));
    expect(v.errores).toEqual([]);
  });

  test("«Salir» en pausa tampoco deja temporizadores", async ({ page }) => {
    await empezarAutomatico(page);
    await rastrearTemporizadores(page);
    await cumplirHasta(page, 0, 1);
    await botonPausa(page).click();
    await expect(botonSeguir(page)).toBeVisible();
    await botonSalir(page).click();
    await expect(botonEmpezar(page)).toBeVisible();
    expect(await temporizadoresPendientes(page)).toEqual([]);
    await page.clock.runFor(60_000);
    await expect(botonEmpezar(page)).toBeVisible();
  });

  test("«Volver» del navegador a mitad de la lectura detiene el avance, sin errores", async ({
    page,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    await empezarAutomatico(page);
    await rastrearTemporizadores(page);
    await cumplirHasta(page, 0, 2);
    await page.goBack();
    await expect(page).toHaveURL(/\/perfil$/);
    await expect(page.getByRole("heading", { name: "Tu perfil" })).toBeVisible();
    expect(await temporizadoresPendientes(page)).toEqual([]);
    await page.clock.runFor(120_000);
    await expect(page).toHaveURL(/\/perfil$/);
    expect(v.errores).toEqual([]);
  });

  test("leer en automático hasta el final no guarda nada", async ({ page }) => {
    await empezarAutomatico(page, 500);
    const antes = await volcarDatos(page);
    await correrHastaElFin(page);
    expect(await volcarDatos(page)).toBe(antes);
    await boton(page, "Leer otra vez").click();
    await expect(botonEmpezar(page)).toBeVisible();
    expect(await volcarDatos(page)).toBe(antes);
  });
});

test.describe("CSP y sin conexión en automático", () => {
  test("con las cabeceras reales (CSP), leer en automático de principio a fin no da violaciones, errores ni pedidos externos", async ({
    page,
  }) => {
    const sitio = await servirDistConCabeceras();
    try {
      const v = await vigilar(page, () => sitio.url);
      await page.clock.install();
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
      await congelarReloj(page);
      await elegirAutomatico(page, 500);
      await botonEmpezar(page).click();
      await esperarIndice(page, 0);
      await page.clock.runFor(3_000);
      await botonPausa(page).click();
      await expect(botonSeguir(page)).toBeVisible();
      await botonSeguir(page).click();
      await botonAtras(page).click();
      await correrHastaElFin(page);
      await page.waitForLoadState("networkidle");
      expect(v.errores).toEqual([]);
      expect(v.ajenas).toEqual([]);
    } finally {
      await sitio.cerrar();
    }
  });

  test("sin conexión, después de la primera carga, se lee en automático sin errores", async ({
    page,
    context,
    baseURL,
  }) => {
    test.setTimeout(90_000);
    const v = await vigilar(page, () => baseURL ?? "");
    // Reloj simulado que corre a la par del real; se detiene antes de medir el punto (a 500 PPM
    // salta cada 100-200 ms y «quieto» dependería de la suerte).
    await page.clock.install();
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    await irAlLector(page);
    await elegirAutomatico(page, 500);
    await botonEmpezar(page).click();
    await expect(punto(page)).toBeVisible();
    // Con el reloj de verdad: a 500 PPM el punto avanza solo en pocos segundos.
    await expect
      .poll(async () => (await grupoActual(page)).indice, { timeout: 10_000 })
      .toBeGreaterThanOrEqual(3);
    await congelarReloj(page);
    await expect(tituloFin(page)).toBeHidden();
    const quieto = (await grupoActual(page)).indice;
    await esperarQuieto(page);
    await esperarPuntoBajoElGrupo(page, "sin conexión");
    // Con el reloj detenido, el punto no se movió mientras se medía.
    expect((await grupoActual(page)).indice).toBe(quieto);
    await botonSalir(page).click();
    await expect(botonEmpezar(page)).toBeVisible();
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });
});
