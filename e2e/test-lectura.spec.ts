// @QA Bolt 018: test de lectura del punto de partida (historias 1 y 2) en Chromium real, con la
// versión compilada. Escritas antes de implementar (D-31). Nombres de interfaz fijados en
// e2e/ayudas-test-lectura.ts. Los tiempos se miden con el reloj simulado (page.clock).
//
// Interpretaciones fijadas:
// - «Más tarde» es un enlace; «Ir al punto de partida» puede ser enlace o botón.
// - Al volver de segundo plano la lectura sigue en pausa (como en el lector): se sigue con
//   «Seguir leyendo».
// - «Atrás» del navegador después de «Terminé» sale de la lección (no vuelve al texto); al entrar de
//   nuevo, el test empieza de cero. Recargar a mitad vuelve a la ruta (reglas de entrada del Bolt
//   017) y al entrar de nuevo el test empieza de cero. Nada se guarda.
// - Tiempo cero (reloj detenido y «Terminé» al instante): los resultados muestran la comprensión y
//   el tiempo, sin velocidad (ppm null) y sin textos técnicos; la sesión se guarda con ppm null.
// - Con la lección hecha pero sin sesión de test guardada, «Tu punto de partida» se muestra sin
//   números y sin ofrecer repetir.
// - La fecha de «Tu punto de partida» va como «3 de enero de 2027» (día, mes en letras y año).
// - Checkpoint 2 del lote A: más de 1500 PPM no es fiable con cualquier comprensión y lleva la nota
//   «Fue tan rápido…» (en los resultados y en «Tu punto de partida»); entre 600 y 1500 PPM sigue la
//   regla de lectura superficial.
import { type Browser, expect, type Page, test } from "@playwright/test";
import {
  abrirImportar,
  actualizarPerfil,
  botonImportar,
  comoArchivo,
  elegirYVerResumen,
  listo,
} from "./ayudas-importar";
import { leer, vigilar } from "./ayudas-lector";
import {
  botonEmpezar,
  punto,
  ROJO_CLARO,
  ROJO_OSCURO,
  renglonesLegibles,
  segundoPlano,
  textoLector,
} from "./ayudas-lectura";
import {
  abrirCuadroBorrar,
  accion,
  cuadroBorrar,
  focoEnTitulo,
  medir,
  sembrarPerfiles,
  tarjeta,
} from "./ayudas-perfiles";
import { cuotaLlena, simularCuotaLlena } from "./ayudas-recuperacion";
import { entrarComo, leerDescarga, simularCompartir } from "./ayudas-respaldo";
import {
  conColorEnPantalla,
  congelarReloj,
  NOTA_DEMASIADO_RAPIDO,
  NOTA_SUPERFICIAL,
} from "./ayudas-resultados";
import {
  conUnidad1,
  esperarRuta,
  idSembrado,
  irAPerfil,
  nodo,
  nodosEnOrden,
  sembrarProgreso,
  volverALaRuta,
} from "./ayudas-ruta";
import {
  abrirEnTemporal,
  almacenReal,
  crearAqui,
  franja,
  simularSinGuardar,
} from "./ayudas-temporal";
import {
  abrirTestDesdeLaRuta,
  botonPausa,
  botonSalirTest,
  botonSeguir,
  botonTermine,
  confirmarSalir,
  crearEIrAlTest,
  cuadroSalir,
  elegidaEn,
  empezarTest,
  enPausa,
  esperadoDelTest,
  esperarExplicacion,
  esperarTestListo,
  fechaComoSeMuestra,
  irAlPunto,
  leerTestEn,
  main,
  masTarde,
  NO_SE_GUARDO,
  NOMBRE_IR,
  nadaGuardado,
  navegarDentro,
  nuncaVelocidadSola,
  opcionesDe,
  PALABRAS_TEST,
  responderTest,
  responderUna,
  salirConfirmando,
  seguirConElTest,
  TEST_INICIAL,
  TEXTO_SALIR,
  tablasDeLectura,
  textoFueraDelDom,
  tituloPunto,
  tituloResultados,
  tituloTest,
  verNumeros,
} from "./ayudas-test-lectura";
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
const CUATRO_DE_CINCO = [true, true, true, false, true];

/** Texto técnico que nunca debe verse. */
const TECNICO =
  /undefined|null|NaN|Infinity|Error:|DOMException|QuotaExceeded|IndexedDB|IDB|Dexie|cuota_llena|\[object/;

/** Los nodos de la ruta; las listas de la Unidad 0 se completan con la Unidad 1 (Bolt 020). */
async function esperarNodos(page: Page, esperado: string[]) {
  await expect.poll(() => nodosEnOrden(page)).toEqual(conUnidad1(esperado));
}

/** Siembra a Mateo, entra y abre la explicación del test desde la ruta (reloj ya instalado o no). */
async function mateoEnElTest(page: Page) {
  await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
  await abrirTestDesdeLaRuta(page);
}

/** Todo el test con el reloj simulado: `ms` de lectura activa y las respuestas dadas. */
async function hacerTest(page: Page, ms: number, aciertos: boolean[] = CUATRO_DE_CINCO) {
  await leerTestEn(page, ms);
  await responderTest(page, aciertos);
}

const texto = async (page: Page) => (await main(page).innerText()).replace(/\s+/g, " ");

test.describe("Historia 1: llegar al test desde «¡Perfil creado!»", () => {
  test("«¡Perfil creado!» ofrece «Ir al punto de partida» y el enlace «Más tarde», sin «Continuar»", async ({
    page,
  }) => {
    await page.goto("/crear");
    await page.getByLabel("Tu apodo").fill("Mateo");
    await page.getByRole("button", { name: "Listo" }).click();
    await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toBeVisible();
    await expect(irAlPunto(page)).toBeVisible();
    await expect(masTarde(page)).toBeVisible();
    await expect(
      page
        .getByRole("button", { name: "Continuar", exact: true })
        .or(page.getByRole("link", { name: "Continuar", exact: true })),
    ).toHaveCount(0);
    // «Ir al punto de partida» es la acción principal: va antes que «Más tarde».
    const orden = await page.evaluate((nombre) => {
      const todos = [...document.querySelectorAll("main a, main button")].map((e) =>
        (e.textContent ?? "").trim(),
      );
      return [todos.indexOf(nombre), todos.indexOf("Más tarde")];
    }, NOMBRE_IR);
    expect(orden[0]).toBeGreaterThanOrEqual(0);
    expect(orden[0]).toBeLessThan(orden[1] as number);
  });

  test("«Ir al punto de partida» lleva a la explicación del test con el foco en su título", async ({
    page,
  }) => {
    await crearEIrAlTest(page);
    await expect(tituloTest(page)).toBeFocused();
    await expect(main(page)).not.toContainText("En preparación");
  });

  test("«Más tarde» lleva a la ruta con el test como lección actual, sin guardar nada", async ({
    page,
  }) => {
    await page.goto("/crear");
    await page.getByLabel("Tu apodo").fill("Mateo");
    await page.getByRole("button", { name: "Listo" }).click();
    await masTarde(page).click();
    await esperarRuta(page);
    await esperarNodos(page, SIN_PROGRESO);
    await nadaGuardado(page, "Más tarde");
    // Y desde la ruta se puede ir al test cuando quiera.
    await nodo(page, "Test de lectura", "actual").click();
    await esperarExplicacion(page);
  });
});

test.describe("Historia 1: la explicación", () => {
  test("dice que no hay notas malas, que se lee como siempre y que hay 5 preguntas; sin velocidad ni apuro", async ({
    page,
  }) => {
    await crearEIrAlTest(page);
    const t = await texto(page);
    expect(t).toMatch(/no hay notas malas/i);
    expect(t).toMatch(/como siempre/i);
    expect(t).toMatch(/5 preguntas|cinco preguntas/i);
    expect(t).not.toMatch(/PPM|palabras por minuto/i);
    expect(t).not.toMatch(
      /lo más rápido|tan rápido como|rápidamente|apúrate|date prisa|\d+:\d{2}/i,
    );
    await expect(botonEmpezar(page)).toBeVisible();
    await expect(botonSalirTest(page)).toBeVisible();
    // Todavía no está el texto.
    await expect(page.getByTestId("renglon")).toHaveCount(0);
  });

  for (const [ancho, alto] of [
    [390, 844],
    [1280, 800],
  ] as const) {
    test(`a ${ancho} × ${alto} cabe en una pantalla, sin scroll horizontal y con zonas táctiles de 44 px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await crearEIrAlTest(page);
      await page.evaluate(() => document.fonts.ready);
      const alturas = await page.evaluate(() => ({
        documento: document.documentElement.scrollHeight,
        ventana: innerHeight,
      }));
      expect(alturas.documento, "la explicación se desplaza").toBeLessThanOrEqual(
        alturas.ventana + 1,
      );
      expect(await medir(page)).toMatchObject({ sx: false, chicos: [], fuera: [] });
    });
  }
});

test.describe("Historia 1: la lectura", () => {
  test("el texto completo en renglones fijos con Literata, sin punto, sin grupo marcado, sin progreso y con «Terminé», «Pausa» y «Salir»", async ({
    page,
  }) => {
    await crearEIrAlTest(page);
    await empezarTest(page);
    await expect(main(page)).toContainText(TEST_INICIAL.titulo);
    await esperarTestListo(page);
    const l = await leer(page);
    expect(l.renglones.join(" ")).toBe(TEST_INICIAL.parrafos.join(" "));
    expect(l.familia).toMatch(/Literata/);
    expect(l.desbordados).toEqual([]);
    expect(l.partidos).toEqual([]);
    expect(l.scrollHorizontal).toBe(false);
    // Un párrafo del documento por cada párrafo del texto.
    expect(await textoLector(page).locator("p").count()).toBe(TEST_INICIAL.parrafos.length);
    await expect(punto(page)).toHaveCount(0);
    await expect(page.locator('[data-actual="true"]')).toHaveCount(0);
    await expect(page.getByRole("progressbar")).toHaveCount(0);
    await expect(botonTermine(page)).toBeVisible();
    await expect(botonPausa(page)).toBeVisible();
    await expect(botonSalirTest(page)).toBeVisible();
    // Sin los controles del lector guiado.
    await expect(page.getByRole("button", { name: "Siguiente", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Atrás", exact: true })).toHaveCount(0);
  });

  test("sin cronómetro a la vista: ningún tiempo en pantalla y nada cambia mientras corre el reloj", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await empezarTest(page);
    const antes = await page.locator("body").innerText();
    await page.clock.runFor(65_000);
    const despues = await page.locator("body").innerText();
    expect(despues).toBe(antes);
    expect(despues).not.toMatch(/\b\d{1,2}:\d{2}\b/);
    expect(despues).not.toMatch(/segundos|PPM|palabras por minuto/i);
    await expect(page.getByRole("timer")).toHaveCount(0);
  });

  test("los renglones dependen del tamaño de letra del perfil: con «grande» hay más que con «pequeña»", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    const id = idSembrado("Mateo", 0);
    const contar = async (tamano: string) => {
      await actualizarPerfil(page, id, { tamano_letra: tamano });
      await abrirTestDesdeLaRuta(page);
      await empezarTest(page);
      await esperarTestListo(page);
      const l = await leer(page);
      expect(l.renglones.join(" "), tamano).toBe(TEST_INICIAL.parrafos.join(" "));
      expect(l.partidos, tamano).toEqual([]);
      return l.renglones.length;
    };
    const pequena = await contar("pequena");
    const grande = await contar("grande");
    expect(grande).toBeGreaterThan(pequena);
  });

  test("«Pausa» tapa el texto y detiene el tiempo; «Seguir leyendo» lo continúa (solo cuenta la lectura activa)", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await congelarReloj(page);
    await empezarTest(page);
    await page.clock.runFor(40_000);
    await botonPausa(page).click();
    await enPausa(page);
    expect(await renglonesLegibles(page)).toEqual([]);
    await page.clock.runFor(30_000); // en pausa: no cuenta
    await botonSeguir(page).click();
    await expect(botonSeguir(page)).toBeHidden();
    expect((await renglonesLegibles(page)).length).toBeGreaterThan(0);
    await page.clock.runFor(34_000);
    await botonTermine(page).click();
    await responderTest(page, CUATRO_DE_CINCO);
    await verNumeros(page, 74_000, 4);
  });

  test("el foco: al empezar a leer va a «Terminé»; al pausar, a «Seguir leyendo»", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await congelarReloj(page);
    await empezarTest(page);
    await expect(botonTermine(page)).toBeFocused();
    await botonPausa(page).click();
    await enPausa(page);
    await expect(botonSeguir(page)).toBeFocused();
  });

  test("«Salir» durante la lectura detiene el tiempo; «Seguir con el test» reanuda solo si no estaba en pausa; no cuenta lo que el cuadro estuvo abierto (ni en segundo plano)", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await congelarReloj(page);
    await empezarTest(page);
    await page.clock.runFor(20_000); // cuenta: 20 s

    // 1) Leyendo: el cuadro abierto no cuenta y al cancelar se sigue leyendo.
    await botonSalirTest(page).click();
    await expect(cuadroSalir(page)).toBeVisible();
    await page.clock.runFor(30_000); // no cuenta
    await seguirConElTest(page).click();
    await expect(cuadroSalir(page)).toHaveCount(0);
    await expect(botonSeguir(page)).toBeHidden();
    expect((await renglonesLegibles(page)).length).toBeGreaterThan(0);
    await page.clock.runFor(10_000); // cuenta: 30 s

    // 2) En pausa: abrir y cancelar el cuadro la deja en pausa.
    await botonPausa(page).click();
    await enPausa(page);
    await botonSalirTest(page).click();
    await expect(cuadroSalir(page)).toBeVisible();
    await page.clock.runFor(15_000); // no cuenta
    await seguirConElTest(page).click();
    await expect(cuadroSalir(page)).toHaveCount(0);
    await enPausa(page);
    expect(await renglonesLegibles(page)).toEqual([]);
    await page.clock.runFor(5_000); // en pausa: no cuenta
    await botonSeguir(page).click();
    await expect(botonSeguir(page)).toBeHidden();

    // 3) Con el cuadro abierto pasa a segundo plano: tampoco cuenta.
    await botonSalirTest(page).click();
    await expect(cuadroSalir(page)).toBeVisible();
    await segundoPlano(page, true);
    await page.clock.runFor(40_000); // no cuenta
    await segundoPlano(page, false);
    await seguirConElTest(page).click();
    await expect(cuadroSalir(page)).toHaveCount(0);
    // Volver de segundo plano no tiene por qué seguir solo: si quedó en pausa, se sigue a mano.
    if (await botonSeguir(page).isVisible()) await botonSeguir(page).click();
    await expect(botonSeguir(page)).toBeHidden();
    await page.clock.runFor(14_000); // cuenta: 44 s
    await botonTermine(page).click();
    await responderTest(page, CUATRO_DE_CINCO);
    await verNumeros(page, 44_000, 4);
  });

  test("la tecla Espacio pausa y sigue (fuera de un botón)", async ({ page }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await congelarReloj(page);
    await empezarTest(page);
    await page.clock.runFor(10_000);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Space");
    await enPausa(page);
    expect(await renglonesLegibles(page)).toEqual([]);
    await page.clock.runFor(20_000); // no cuenta
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Space");
    await expect(botonSeguir(page)).toBeHidden();
    await page.clock.runFor(50_000);
    await botonTermine(page).click();
    await responderTest(page, [true, true, true, true, true]);
    await verNumeros(page, 60_000, 5);
  });

  test("pasar a segundo plano pausa y el tiempo no corre; al volver sigue en pausa hasta «Seguir leyendo»", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await congelarReloj(page);
    await empezarTest(page);
    await page.clock.runFor(30_000);
    await segundoPlano(page, true);
    await page.clock.runFor(120_000); // en otra app: no cuenta
    await segundoPlano(page, false);
    await enPausa(page);
    expect(await renglonesLegibles(page)).toEqual([]);
    await botonSeguir(page).click();
    await page.clock.runFor(60_000);
    await botonTermine(page).click();
    await responderTest(page, CUATRO_DE_CINCO);
    await verNumeros(page, 90_000, 4);
  });
});

test.describe("Historia 1: «Terminé»", () => {
  test("el texto sale de la página, no hay forma de volver a él y se ve «Pregunta 1 de 5»", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await leerTestEn(page, 30_000);
    const p = TEST_INICIAL.preguntas[0];
    if (!p) throw new Error("Falta la pregunta 1");
    await expect(page.getByRole("heading", { name: p.enunciado, exact: true })).toBeFocused();
    await textoFueraDelDom(page);
    for (const nombre of ["Volver al texto", "Leer otra vez", "Atrás", "Ver el texto", "Pausa"])
      await expect(page.getByRole("button", { name: nombre, exact: true })).toHaveCount(0);
    await expect(botonTermine(page)).toHaveCount(0);
    // Tampoco al responder.
    await responderUna(page, 0, true);
    await textoFueraDelDom(page);
  });

  test("«Atrás» del navegador después de «Terminé» no vuelve al texto ni guarda; al entrar otra vez empieza de nuevo", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await leerTestEn(page, 30_000);
    await page.goBack();
    await expect(page.getByText("Pregunta 1 de 5", { exact: true })).toHaveCount(0);
    await expect(page.getByTestId("renglon")).toHaveCount(0);
    await nadaGuardado(page, "atrás");
    await page.goto("/");
    await esperarRuta(page);
    await esperarNodos(page, SIN_PROGRESO);
    await nodo(page, "Test de lectura", "actual").click();
    await esperarExplicacion(page);
  });
});

test.describe("Historia 1: «Salir» pide confirmación y no guarda nada", () => {
  test("en la explicación: el cuadro con el foco en «Seguir con el test», Escape y «Seguir con el test» se quedan; «Salir» vuelve a la ruta", async ({
    page,
  }) => {
    await mateoEnElTest(page);
    await botonSalirTest(page).click();
    await expect(cuadroSalir(page)).toBeVisible();
    await expect(cuadroSalir(page)).toContainText(TEXTO_SALIR);
    await expect(seguirConElTest(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(cuadroSalir(page)).toHaveCount(0);
    await esperarExplicacion(page);
    await botonSalirTest(page).click();
    await seguirConElTest(page).click();
    await expect(cuadroSalir(page)).toHaveCount(0);
    await esperarExplicacion(page);
    await salirConfirmando(page);
    await esperarNodos(page, SIN_PROGRESO);
    await nadaGuardado(page, "salir en la explicación");
  });

  test("en la lectura: «Seguir con el test» deja el texto como estaba; «Salir» vuelve a la ruta sin guardar", async ({
    page,
  }) => {
    await mateoEnElTest(page);
    await empezarTest(page);
    await botonSalirTest(page).click();
    await expect(cuadroSalir(page)).toContainText(TEXTO_SALIR);
    await expect(confirmarSalir(page)).toBeVisible();
    await seguirConElTest(page).click();
    await expect(cuadroSalir(page)).toHaveCount(0);
    await expect(textoLector(page)).toBeVisible();
    await expect(botonTermine(page)).toBeVisible();
    await salirConfirmando(page);
    await esperarNodos(page, SIN_PROGRESO);
    await nadaGuardado(page, "salir en la lectura");
    // Al volver, empieza de nuevo por la explicación.
    await nodo(page, "Test de lectura", "actual").click();
    await esperarExplicacion(page);
  });

  test("en las preguntas (tras responder dos): «Salir» vuelve a la ruta sin guardar y el test empieza de nuevo", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await leerTestEn(page, 30_000);
    await responderUna(page, 0, true);
    await responderUna(page, 1, false);
    await expect(page.getByText("Pregunta 3 de 5", { exact: true })).toBeVisible();
    await botonSalirTest(page).click();
    await seguirConElTest(page).click();
    await expect(page.getByText("Pregunta 3 de 5", { exact: true })).toBeVisible();
    await salirConfirmando(page);
    await esperarNodos(page, SIN_PROGRESO);
    await nadaGuardado(page, "salir en las preguntas");
    await nodo(page, "Test de lectura", "actual").click();
    await esperarExplicacion(page);
  });
});

test.describe("Historia 1: recargar a mitad y lecciones bloqueadas", () => {
  test("recargar en la lectura o en las preguntas vuelve a la ruta sin guardar nada y el test empieza de nuevo", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await empezarTest(page);
    await page.reload();
    await esperarRuta(page);
    await esperarNodos(page, SIN_PROGRESO);
    await nadaGuardado(page, "recargar en la lectura");
    await nodo(page, "Test de lectura", "actual").click();
    await esperarExplicacion(page);
    await leerTestEn(page, 30_000);
    await responderUna(page, 0, true);
    await page.reload();
    await esperarRuta(page);
    await esperarNodos(page, SIN_PROGRESO);
    await nadaGuardado(page, "recargar en las preguntas");
    await nodo(page, "Test de lectura", "actual").click();
    await esperarExplicacion(page);
  });

  test("las lecciones bloqueadas abiertas por su dirección vuelven a la ruta: el test no se puede saltar", async ({
    page,
  }) => {
    await page.clock.install();
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    // Escribiendo la dirección (recarga la app).
    for (const ruta of ["/leccion/u0-l2", "/leccion/u0-l3"]) {
      await page.goto(ruta);
      await esperarRuta(page);
      await esperarNodos(page, SIN_PROGRESO);
    }
    // Dentro de la app ya abierta, sin recargar.
    for (const ruta of ["/leccion/u0-l2", "/leccion/u0-l3"]) {
      await navegarDentro(page, ruta);
      await esperarRuta(page);
      await expect(page.getByText("En preparación")).toHaveCount(0);
    }
    await nadaGuardado(page, "lecciones bloqueadas");
    // Con el test hecho, la siguiente se abre y la otra sigue cerrada.
    await nodo(page, "Test de lectura", "actual").click();
    await esperarExplicacion(page);
    await hacerTest(page, 60_000);
    await accion(page, "Continuar").click();
    await esperarNodos(page, PRIMERA_HECHA);
    await navegarDentro(page, "/leccion/u0-l3");
    await esperarRuta(page);
    await navegarDentro(page, "/leccion/u0-l2");
    await expect(page).toHaveURL(/\/leccion\/u0-l2$/);
    await expect(
      page.getByRole("heading", { level: 2, name: "Detective de hábitos" }),
    ).toBeVisible();
  });
});

test.describe("Historia 2: resultados y lo que se guarda", () => {
  test("flujo completo: resultados con los números de calcularResultado (libre), guardado en una sesión, 5 respuestas y la lección completada", async ({
    page,
  }) => {
    await page.clock.install();
    await crearEIrAlTest(page);
    await nuncaVelocidadSola(page, "explicación");
    await congelarReloj(page);
    await empezarTest(page);
    await nuncaVelocidadSola(page, "lectura");
    await page.clock.runFor(74_000);
    await botonTermine(page).click();
    await nuncaVelocidadSola(page, "preguntas");
    await responderTest(page, CUATRO_DE_CINCO);
    await expect(tituloResultados(page)).toBeFocused();
    await verNumeros(page, 74_000, 4);
    await nuncaVelocidadSola(page, "resultados");
    await expect(main(page)).not.toContainText(NOTA_SUPERFICIAL);
    await expect(main(page)).not.toContainText(NOTA_DEMASIADO_RAPIDO);
    await expect(page.getByRole("button", { name: "Leer otra vez", exact: true })).toHaveCount(0);
    expect(await texto(page)).not.toMatch(TECNICO);

    // Al verse los resultados, ya quedó guardado.
    const r = esperadoDelTest(74_000, 4);
    await expect.poll(async () => (await tablasDeLectura(page)).sesiones.length).toBe(1);
    const t = await tablasDeLectura(page);
    const perfilId = t.perfiles[0]?.id as string;
    const s = t.sesiones[0] as Record<string, unknown>;
    expect(s).toMatchObject({
      perfil_id: perfilId,
      texto_id: "test-inicial",
      leccion_id: "u0-l1",
      palabras: PALABRAS_TEST,
      comprension_pct: 80,
      modo: "libre",
      tamano_salto: null,
      palabras_por_grupo_media: null,
      con_guia: false,
      ppm_configurada: null,
      es_test: true,
      fiable: true,
    });
    expect(typeof s.id).toBe("string");
    expect(Math.abs((s.tiempo_ms as number) - 74_000)).toBeLessThanOrEqual(5);
    expect(Math.abs((s.ppm as number) - (r.ppm as number))).toBeLessThanOrEqual(0.5);
    expect(Math.abs((s.ppm_efectiva as number) - (r.ppmEfectiva as number))).toBeLessThanOrEqual(
      0.5,
    );
    expect(Number.isNaN(Date.parse(s.creado_en as string))).toBe(false);

    expect(t.respuestas).toHaveLength(5);
    const porPregunta = new Map(t.respuestas.map((x) => [x.pregunta_id, x]));
    TEST_INICIAL.preguntas.forEach((p, i) => {
      expect(porPregunta.get(p.id), p.id).toMatchObject({
        sesion_id: s.id,
        opcion_elegida: elegidaEn(i, CUATRO_DE_CINCO[i] as boolean),
        correcta: CUATRO_DE_CINCO[i],
      });
    });
    expect(new Set(t.respuestas.map((x) => x.id)).size).toBe(5);

    expect(t.progreso).toHaveLength(1);
    expect(t.progreso[0]).toMatchObject({
      perfil_id: perfilId,
      leccion_id: "u0-l1",
      estado: "completada",
      mejor_comprension: 80,
      intentos: 1,
    });
    // La actividad del día, en el día local de la sesión.
    const dia = await page.evaluate((iso) => {
      const d = new Date(iso);
      const dos = (n: number) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
    }, s.creado_en as string);
    // Bolt 023: el test de lectura es una lección sin mini test: 10 XP la primera vez y racha 1.
    expect(t.perfiles[0]).toMatchObject({ ultima_actividad: dia, xp_total: 10, racha_actual: 1 });

    // «Continuar» vuelve a la ruta con el test hecho y «Detective de hábitos» como actual.
    await accion(page, "Continuar").click();
    await esperarRuta(page);
    await esperarNodos(page, PRIMERA_HECHA);
  });

  test("lectura superficial (más de 600 PPM con menos del 60 %): la nota aparece y la sesión queda con fiable = false", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await hacerTest(page, 20_000, [true, true, false, false, false]);
    const r = esperadoDelTest(20_000, 2);
    expect(r.ppm as number).toBeLessThanOrEqual(1500);
    expect(r.fiable).toBe(false);
    await verNumeros(page, 20_000, 2);
    await expect(main(page)).toContainText(NOTA_SUPERFICIAL);
    await expect(main(page)).not.toContainText(NOTA_DEMASIADO_RAPIDO);
    await expect.poll(async () => (await tablasDeLectura(page)).sesiones.length).toBe(1);
    expect((await tablasDeLectura(page)).sesiones[0]).toMatchObject({
      fiable: false,
      comprension_pct: 40,
    });
  });

  test("tiempo cero («Terminé» al instante): la comprensión y el tiempo, sin velocidad ni textos técnicos, y se guarda", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await hacerTest(page, 0, [true, false, true, false, true]);
    const t = await texto(page);
    expect(t).toMatch(/Comprensión\s*3\s*de\s*5/);
    expect(t).toMatch(/Tiempo\s*0:00/);
    expect(t).not.toMatch(TECNICO);
    await nuncaVelocidadSola(page, "tiempo cero");
    await expect.poll(async () => (await tablasDeLectura(page)).sesiones.length).toBe(1);
    expect((await tablasDeLectura(page)).sesiones[0]).toMatchObject({
      tiempo_ms: 0,
      ppm: null,
      ppm_efectiva: null,
      comprension_pct: 60,
    });
  });

  test("tiempo casi cero (0,3 s): números enteros y finitos, y la nota «Fue tan rápido…» (más de 1500 PPM), no la superficial", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await hacerTest(page, 300, [true, false, false, false, false]);
    expect(esperadoDelTest(300, 1).ppm as number).toBeGreaterThan(1500);
    await verNumeros(page, 300, 1);
    await expect(main(page)).toContainText(NOTA_DEMASIADO_RAPIDO);
    await expect(main(page)).not.toContainText(NOTA_SUPERFICIAL);
    expect(await texto(page)).not.toMatch(TECNICO);
  });

  test("leído demasiado rápido (10 s, más de 1500 PPM) con 5 de 5: la nota «Fue tan rápido…», la sesión con fiable = false y la nota también en «Tu punto de partida»", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    const cinco = [true, true, true, true, true];
    await hacerTest(page, 10_000, cinco);
    const r = esperadoDelTest(10_000, 5);
    expect(r.ppm as number).toBeGreaterThan(1500);
    expect(r.comprensionPct).toBe(100);
    expect(r.fiable).toBe(false);
    await verNumeros(page, 10_000, 5);
    await expect(main(page)).toContainText(NOTA_DEMASIADO_RAPIDO);
    await expect(main(page)).not.toContainText(NOTA_SUPERFICIAL);
    await nuncaVelocidadSola(page, "demasiado rápido");
    expect(await texto(page)).not.toMatch(TECNICO);
    await expect.poll(async () => (await tablasDeLectura(page)).sesiones.length).toBe(1);
    expect((await tablasDeLectura(page)).sesiones[0]).toMatchObject({
      fiable: false,
      comprension_pct: 100,
      modo: "libre",
      es_test: true,
    });
    // La lección se completa igual (la nota mínima de comprensión no depende de la velocidad).
    await accion(page, "Continuar").click();
    await esperarRuta(page);
    await esperarNodos(page, PRIMERA_HECHA);
    await nodo(page, "Test de lectura", "hecha").click();
    await expect(tituloPunto(page)).toBeVisible();
    await verNumeros(page, 10_000, 5);
    await expect(main(page)).toContainText(NOTA_DEMASIADO_RAPIDO);
    await expect(main(page)).not.toContainText(NOTA_SUPERFICIAL);
  });

  test("si guardar falla (sin espacio): mensaje claro, los resultados igual se ven y el test sigue pendiente", async ({
    page,
  }) => {
    await page.clock.install();
    await simularCuotaLlena(page);
    await mateoEnElTest(page);
    await leerTestEn(page, 74_000);
    for (let i = 0; i < 4; i++) await responderUna(page, i, CUATRO_DE_CINCO[i] as boolean);
    await cuotaLlena(page, true);
    await responderUna(page, 4, true);
    await expect(tituloResultados(page)).toBeVisible();
    const alerta = page.getByRole("alert").filter({ hasText: NO_SE_GUARDO });
    await expect(alerta).toBeVisible();
    expect(await alerta.innerText()).not.toMatch(TECNICO);
    await verNumeros(page, 74_000, 4);
    await cuotaLlena(page, false);
    await nadaGuardado(page, "cuota llena");
    await accion(page, "Continuar").click();
    await esperarRuta(page);
    await esperarNodos(page, SIN_PROGRESO);
  });
});

test.describe("Historia 2: «Tu punto de partida»", () => {
  test("el test hecho muestra la fecha y los mismos números, sin repetirlo; también después de recargar la app", async ({
    page,
  }) => {
    await page.clock.install();
    await mateoEnElTest(page);
    await hacerTest(page, 74_000);
    await accion(page, "Continuar").click();
    await esperarNodos(page, PRIMERA_HECHA);
    const s = (await tablasDeLectura(page)).sesiones[0] as Record<string, unknown>;
    const fecha = await fechaComoSeMuestra(page, s.creado_en as string);
    expect(fecha).toMatch(/^\d{1,2} de \p{L}+ de \d{4}$/u);

    for (const vuelta of ["desde la ruta", "tras recargar la app"]) {
      if (vuelta !== "desde la ruta") {
        // Recargar sigue las reglas de entrada (vuelve a la ruta); lo guardado sigue ahí.
        await page.reload();
        await esperarRuta(page);
        await esperarNodos(page, PRIMERA_HECHA);
      }
      await nodo(page, "Test de lectura", "hecha").click();
      await expect(page).toHaveURL(/\/leccion\/u0-l1$/);
      await expect(tituloPunto(page)).toBeVisible();
      await focoEnTitulo(page);
      await expect(main(page)).toContainText(fecha);
      await verNumeros(page, 74_000, 4);
      await nuncaVelocidadSola(page, `punto de partida ${vuelta}`);
      await expect(botonEmpezar(page)).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Leer otra vez", exact: true })).toHaveCount(0);
      await expect(tituloTest(page)).toHaveCount(0);
      if (vuelta === "desde la ruta") {
        await volverALaRuta(page).click();
        await esperarRuta(page);
      }
    }
    await volverALaRuta(page).click();
    await esperarRuta(page);
    await esperarNodos(page, PRIMERA_HECHA);
    // Nada nuevo se guardó al mirarlo.
    const t = await tablasDeLectura(page);
    expect(t.sesiones).toHaveLength(1);
    expect(t.progreso[0]).toMatchObject({ intentos: 1 });
  });

  test("lección hecha sin sesión guardada (respaldo viejo): «Tu punto de partida» sin números y sin repetir", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await sembrarProgreso(page, idSembrado("Mateo", 0), [{ leccion_id: "u0-l1" }]);
    await page.goto("/");
    await esperarRuta(page);
    await nodo(page, "Test de lectura", "hecha").click();
    await expect(tituloPunto(page)).toBeVisible();
    const t = await texto(page);
    expect(t).not.toMatch(/PPM|palabras por minuto/i);
    expect(t).not.toMatch(TECNICO);
    await expect(botonEmpezar(page)).toHaveCount(0);
    await volverALaRuta(page).click();
    await esperarRuta(page);
  });

  test("varios perfiles: el punto de partida es de cada uno", async ({ page }) => {
    await page.clock.install();
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await page.goto("/");
    await tarjeta(page, "Ana").click();
    await esperarRuta(page);
    await nodo(page, "Test de lectura", "actual").click();
    await esperarExplicacion(page);
    await hacerTest(page, 74_000);
    await accion(page, "Continuar").click();
    await esperarNodos(page, PRIMERA_HECHA);

    await irAPerfil(page, "Ana");
    await accion(page, "Cambiar de perfil").click();
    await tarjeta(page, "Beto").click();
    await esperarRuta(page);
    await esperarNodos(page, SIN_PROGRESO);
    await nodo(page, "Test de lectura", "actual").click();
    await esperarExplicacion(page);
    const t = await tablasDeLectura(page);
    expect(t.sesiones.map((x) => x.perfil_id)).toEqual([idSembrado("Ana", 0)]);
  });
});

/** Importa el texto de un respaldo en un contexto nuevo (otro dispositivo). */
async function importarEnOtroDispositivo(
  browser: Browser,
  baseURL: string | undefined,
  textoArchivo: string,
  apodo: string,
  revisar: (destino: Page) => Promise<void>,
) {
  const otro = await browser.newContext({ baseURL });
  try {
    const destino = await otro.newPage();
    await abrirImportar(destino);
    await elegirYVerResumen(destino, comoArchivo(textoArchivo, "lectura-respaldo.json"), apodo);
    await botonImportar(destino).click();
    await expect(listo(destino)).toBeVisible();
    await accion(destino, "Continuar").click();
    await revisar(destino);
  } finally {
    await otro.close();
  }
}

test.describe("Historia 2: borrar con el test hecho y el respaldo", () => {
  test("borrar ofrece el respaldo antes; el archivo trae la sesión y sus respuestas, y al importarlo el punto de partida es el mismo", async ({
    page,
    browser,
    baseURL,
  }) => {
    await simularCompartir(page, "sin");
    await page.clock.install();
    await mateoEnElTest(page);
    await hacerTest(page, 74_000);
    await accion(page, "Continuar").click();
    await esperarNodos(page, PRIMERA_HECHA);
    const guardado = await tablasDeLectura(page);

    await entrarComo(page, "Mateo");
    await abrirCuadroBorrar(page);
    const oferta = cuadroBorrar(page).getByRole("button", { name: "Guardar un respaldo antes" });
    await expect(oferta).toBeVisible();
    const [descarga] = await Promise.all([page.waitForEvent("download"), oferta.click()]);
    const { texto: textoArchivo, archivo } = await leerDescarga(descarga);
    const p = archivo.perfiles[0];
    if (!p) throw new Error("El respaldo no trae el perfil");
    expect(p.sesiones).toEqual(guardado.sesiones);
    expect(p.sesiones[0]).toMatchObject({ es_test: true, modo: "libre", tamano_salto: null });
    const orden = (xs: Record<string, unknown>[]) =>
      [...xs].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    expect(orden(p.respuestas)).toEqual(orden(guardado.respuestas));
    expect(p.progreso_leccion).toEqual(guardado.progreso);

    await importarEnOtroDispositivo(browser, baseURL, textoArchivo, "Mateo", async (destino) => {
      await esperarRuta(destino);
      await esperarNodos(destino, PRIMERA_HECHA);
      await nodo(destino, "Test de lectura", "hecha").click();
      await expect(tituloPunto(destino)).toBeVisible();
      await verNumeros(destino, 74_000, 4);
      await expect(botonEmpezar(destino)).toHaveCount(0);
    });
  });
});

test.describe("modo temporal, sin conexión, CSP y sin rojo", () => {
  test("modo temporal: el test se hace, la ruta avanza y el punto de partida se ve, sin guardar nada en el dispositivo", async ({
    page,
    context,
  }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await simularSinGuardar(page, "sin_api");
    await page.clock.install();
    await abrirEnTemporal(page);
    await accion(page, "Empezar").click();
    await crearAqui(page, "Ana");
    await irAlPunto(page).click();
    await esperarExplicacion(page);
    await expect(franja(page)).toBeVisible();
    await leerTestEn(page, 74_000);
    await responderTest(page, CUATRO_DE_CINCO);
    await verNumeros(page, 74_000, 4);
    await expect(page.getByRole("alert").filter({ hasText: NO_SE_GUARDO })).toHaveCount(0);
    await accion(page, "Continuar").click();
    await esperarRuta(page);
    await esperarNodos(page, PRIMERA_HECHA);
    await nodo(page, "Test de lectura", "hecha").click();
    await expect(tituloPunto(page)).toBeVisible();
    await verNumeros(page, 74_000, 4);
    const real = await almacenReal(context);
    expect(real.bases).not.toContain("lectura_datos");
    expect(real.local).toBe(0);
    expect(errores).toEqual([]);
  });

  test("sin conexión, después de la primera carga, se hace el test completo y se guarda", async ({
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
    await abrirTestDesdeLaRuta(page);
    await empezarTest(page);
    await botonTermine(page).click();
    await responderTest(page, CUATRO_DE_CINCO);
    await expect(main(page)).toContainText(/Comprensión\s*4\s*de\s*5/);
    await expect.poll(async () => (await tablasDeLectura(page)).sesiones.length).toBe(1);
    await accion(page, "Continuar").click();
    await esperarNodos(page, PRIMERA_HECHA);
    await nodo(page, "Test de lectura", "hecha").click();
    await expect(tituloPunto(page)).toBeVisible();
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });

  test("con las cabeceras reales (CSP): crear, hacer el test y ver el punto de partida sin violaciones ni pedidos externos", async ({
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
      await irAlPunto(page).click();
      await expect(tituloTest(page)).toBeVisible();
      await congelarReloj(page);
      await empezarTest(page);
      await page.clock.runFor(30_000);
      await botonPausa(page).click();
      await botonSeguir(page).click();
      await page.clock.runFor(44_000);
      await botonTermine(page).click();
      await responderTest(page, CUATRO_DE_CINCO);
      await verNumeros(page, 74_000, 4);
      await accion(page, "Continuar").click();
      await esperarRuta(page);
      await nodo(page, "Test de lectura", "hecha").click();
      await expect(tituloPunto(page)).toBeVisible();
      await page.waitForLoadState("networkidle");
      expect(v.errores).toEqual([]);
      expect(v.ajenas).toEqual([]);
    } finally {
      await sitio.cerrar();
    }
  });

  for (const [esquema, rojo] of [
    ["light", ROJO_CLARO],
    ["dark", ROJO_OSCURO],
  ] as const) {
    test(`sin el rojo del punto en ninguna pantalla del test (${esquema === "light" ? "claro" : "oscuro"})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: esquema });
      await page.clock.install();
      await mateoEnElTest(page);
      expect(await conColorEnPantalla(page, rojo), "explicación").toEqual([]);
      await congelarReloj(page);
      await empezarTest(page);
      // Mientras se lee, el encabezado de la app (con el punto de la marca) se oculta, como en el
      // lector: no hay ningún rojo del punto en TODA la página, no solo en `main`.
      await expect(page.locator("html")).toHaveAttribute("data-modo-lectura", "");
      await expect(page.locator("header").first()).toBeHidden();
      expect(await conColorEnPantalla(page, rojo, "html"), "lectura (toda la página)").toEqual([]);
      await botonPausa(page).click();
      expect(await conColorEnPantalla(page, rojo, "html"), "pausa (toda la página)").toEqual([]);
      await botonSeguir(page).click();
      await page.clock.runFor(74_000);
      await botonTermine(page).click();
      // Una respuesta mal: el «Casi» tampoco usa rojo.
      await opcionesDe(page, 0)[elegidaEn(0, false)]?.click();
      expect(await conColorEnPantalla(page, rojo), "pregunta fallada").toEqual([]);
      await page.getByRole("button", { name: "Continuar", exact: true }).click();
      for (let i = 1; i < 5; i++) await responderUna(page, i, true);
      await expect(tituloResultados(page)).toBeVisible();
      expect(await conColorEnPantalla(page, rojo), "resultados").toEqual([]);
      await accion(page, "Continuar").click();
      await nodo(page, "Test de lectura", "hecha").click();
      await expect(tituloPunto(page)).toBeVisible();
      expect(await conColorEnPantalla(page, rojo), "punto de partida").toEqual([]);
    });
  }

  test("Bolt 020: al cambiar el ancho de la ventana durante la lectura (390 → 320, girar y volver), la letra se reajusta y ningún renglón se desborda", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.clock.install();
    await mateoEnElTest(page);
    await congelarReloj(page);
    await empezarTest(page);
    await esperarTestListo(page);
    const antes = await leer(page);
    expect(antes.desbordados).toEqual([]);
    for (const [ancho, alto] of [
      [320, 800],
      [800, 390], // teléfono girado
      [320, 640],
      [390, 800],
    ] as const) {
      await page.setViewportSize({ width: ancho, height: alto });
      await esperarTestListo(page);
      // El ResizeObserver vuelve a calcular la letra: se espera a que no quede ningún desborde.
      await expect
        .poll(async () => (await leer(page)).desbordados, { message: `${ancho}x${alto}` })
        .toEqual([]);
      const l = await leer(page);
      expect(l.partidos, `${ancho}x${alto}`).toEqual([]);
      expect(l.scrollHorizontal, `${ancho}x${alto}`).toBe(false);
      // Los renglones son fijos: el mismo texto en los mismos renglones.
      expect(l.renglones, `${ancho}x${alto}`).toEqual(antes.renglones);
    }
    // Y el test sigue: el tiempo y los resultados no se ven afectados.
    await page.clock.runFor(74_000);
    await botonTermine(page).click();
    await responderTest(page, CUATRO_DE_CINCO);
    await verNumeros(page, 74_000, 4);
  });

  for (const ancho of [320, 390]) {
    test(`a ${ancho} px: lectura sin desbordes y resultados sin scroll horizontal, con zonas táctiles de 44 px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: 700 });
      await page.clock.install();
      await mateoEnElTest(page);
      await congelarReloj(page);
      await empezarTest(page);
      await esperarTestListo(page);
      const l = await leer(page);
      expect(l.desbordados).toEqual([]);
      expect(l.partidos).toEqual([]);
      expect(l.scrollHorizontal).toBe(false);
      expect(await medir(page)).toMatchObject({ sx: false, chicos: [], fuera: [] });
      await page.clock.runFor(74_000);
      await botonTermine(page).click();
      expect(await medir(page), "preguntas").toMatchObject({ sx: false, chicos: [], fuera: [] });
      await responderTest(page, CUATRO_DE_CINCO);
      expect(await medir(page), "resultados").toMatchObject({ sx: false, chicos: [], fuera: [] });
    });
  }
});
