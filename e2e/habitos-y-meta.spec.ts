// @QA Bolt 019: «Detective de hábitos» (historia 1) y «Mi meta» (historia 2) en Chromium real, con la
// versión compilada. Escritas antes de implementar (D-31). Nombres de interfaz fijados en
// e2e/ayudas-habitos.ts.
//
// Interpretaciones fijadas:
// - El escenario base responde, por posición, [0, 2, 1, 1, 0, 2, 0, 0, 1]: distraccion, regresiones
//   y vocalizacion empatan en 2 y salen distraccion y regresiones (orden de la tabla).
// - «Continuar» y «Guardar» completan la lección con comprension null (no hay nota de comprensión).
// - Volver a hacer una lección hecha no cambia su completada_en (la primera vez).
// - Dos toques seguidos en «Continuar» o «Guardar» completan una sola vez (intentos 1).
// - Si el perfil se borró en otra pestaña, «Continuar» o «Guardar» muestran role="alert" con un
//   mensaje claro y no completan nada, sin romper la app.
// - Después de «Guardar», el perfil activo en memoria también cambia: «Probar el lector» y el test
//   de lectura usan el tamaño nuevo sin recargar. El lector de prueba puede cambiarlo para esa
//   lectura sin tocar el perfil.
import { type Browser, expect, type Page, test } from "@playwright/test";
import { agrupar } from "../src/motor/agrupar";
import { componerRenglones } from "../src/motor/renglones";
import {
  abrirDetective,
  abrirMeta,
  borrarPerfilPorFuera,
  borrarProgresoDe,
  botonAtrasDetective,
  botonContinuar,
  botonEmpezarDetective,
  botonGuardarMeta,
  botonSalirDetective,
  botonVolverRuta,
  COLORES_DE_ACIERTO,
  confirmarSalir,
  contador,
  cuadroSalir,
  EXPLICACION_DETECTIVE,
  enunciado,
  esperarNodos,
  esperarPregunta,
  FELICITACION,
  type Fila,
  fraseDe,
  GENEROS,
  habitos,
  hacerCuestionario,
  LETRAS,
  type Letra,
  MAX_CARACTERES,
  main,
  marcadas,
  mateoCon,
  medirVistaPrevia,
  NODOS_DOS_HECHAS,
  NODOS_TEST_HECHO,
  NODOS_TODO_HECHO,
  preguntasHabitos,
  RESPUESTAS,
  radioGenero,
  radioLetra,
  radioMinutos,
  responderHabito,
  respuesta,
  salirDelDetective,
  seguirRespondiendo,
  TEXTO_SALIR_DETECTIVE,
  tabHasta,
  textoDe,
  tituloDetective,
  tituloMeta,
  tituloResultado,
  vistaPrevia,
  volcar,
} from "./ayudas-habitos";
import {
  abrirImportar,
  botonImportar,
  comoArchivo,
  elegirYVerResumen,
  listo,
} from "./ayudas-importar";
import {
  elegir,
  enlaceLector,
  esperado,
  esperarListo,
  esperarOtroTamano,
  estaElegida,
  leer,
  opcionLetra,
  tituloLector,
  vigilar,
} from "./ayudas-lector";
import { accion, medir } from "./ayudas-perfiles";
import { cuotaLlena, simularCuotaLlena } from "./ayudas-recuperacion";
import {
  abrirRespaldo,
  guardarYDescargar,
  leerDescarga,
  simularCompartir,
} from "./ayudas-respaldo";
import { conColorEnPantalla } from "./ayudas-resultados";
import {
  esperarRuta,
  franjaUnidad2,
  irAPerfil,
  irARuta,
  nodo,
  sembrarProgreso,
} from "./ayudas-ruta";
import { abrirEnTemporal, almacenReal, crearAqui, simularSinGuardar } from "./ayudas-temporal";
import {
  empezarTest,
  esperarExplicacion,
  irAlPunto,
  leerTestEn,
  navegarDentro,
  responderTest,
  TEST_INICIAL,
} from "./ayudas-test-lectura";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

type Puntos = 0 | 1 | 2;
const ESCENARIO: Puntos[] = [0, 2, 1, 1, 0, 2, 0, 0, 1];
const TODO_CASI_NUNCA: Puntos[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
const CUATRO_DE_CINCO = [true, true, true, false, true];

/** Texto técnico que nunca debe verse. */
const TECNICO =
  /undefined|null|NaN|Infinity|Error:|DOMException|QuotaExceeded|IndexedDB|IDB|Dexie|cuota_llena|perfil_inexistente|preferencia_invalida|progreso_leccion|\[object/;

const filaDe = (filas: Fila[], leccion: string) => filas.find((f) => f.leccion_id === leccion);

/** Registra errores de la página. */
function erroresDe(page: Page): string[] {
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  return errores;
}

/** Comprueba el resultado con distraccion y regresiones, en ese orden. */
async function verResultadoEscenario(page: Page) {
  await expect(tituloResultado(page)).toBeVisible();
  await expect(tituloResultado(page)).toBeFocused();
  const t = await textoDe(page);
  const d = fraseDe("distraccion");
  const r = fraseDe("regresiones");
  expect(t).toContain(d.frase);
  expect(t).toContain(r.frase);
  expect(t.indexOf(d.frase), "distraccion va primero").toBeLessThan(t.indexOf(r.frase));
  expect(t).toMatch(/Unidad\s*1(?!\d)/);
  expect(t).toMatch(/Unidad\s*2(?!\d)/);
  for (const h of habitos())
    if (h.habito !== "distraccion" && h.habito !== "regresiones")
      expect(t, h.habito).not.toContain(h.frase);
  expect(t).not.toContain(FELICITACION);
  expect(t).not.toMatch(/PPM|palabras por minuto/i);
}

/** Dos clics en el mismo tick (más rápido que cualquier toque doble). */
async function dobleClicSeguido(page: Page, nombre: string) {
  await main(page)
    .getByRole("button", { name: nombre, exact: true })
    .evaluate((b) => {
      (b as HTMLButtonElement).click();
      (b as HTMLButtonElement).click();
    });
}

test.describe("Historia 1: la explicación y las preguntas", () => {
  test("la explicación dice que no hay respuestas buenas ni malas, con «Empezar» y «Salir»; luego «Pregunta 1 de 9»", async ({
    page,
  }) => {
    await mateoCon(page, ["u0-l1"]);
    await esperarNodos(page, NODOS_TEST_HECHO);
    await abrirDetective(page);
    await expect(tituloDetective(page)).toBeFocused();
    expect(await textoDe(page)).toContain(EXPLICACION_DETECTIVE);
    await expect(botonSalirDetective(page)).toBeVisible();
    await expect(contador(page, 1)).toHaveCount(0);
    await botonEmpezarDetective(page).click();
    await esperarPregunta(page, 0);
    for (const r of RESPUESTAS)
      await expect(page.getByRole("button", { name: r, exact: true })).toBeVisible();
  });

  test("cada pregunta muestra su número, su enunciado (con el foco) y las 3 respuestas; elegir pasa a la siguiente", async ({
    page,
  }) => {
    await mateoCon(page, ["u0-l1"]);
    await abrirDetective(page);
    await botonEmpezarDetective(page).click();
    for (let i = 0; i < 9; i++) {
      await esperarPregunta(page, i);
      const p = preguntasHabitos()[i];
      for (const r of p?.respuestas ?? [])
        await expect(page.getByRole("button", { name: r, exact: true })).toBeVisible();
      await respuesta(page, ESCENARIO[i] as Puntos).click();
    }
    await verResultadoEscenario(page);
  });

  test("«Atrás» vuelve a la anterior con la respuesta marcada y permite cambiarla; el resultado usa la nueva", async ({
    page,
  }) => {
    await mateoCon(page, ["u0-l1"]);
    await abrirDetective(page);
    await botonEmpezarDetective(page).click();
    await responderHabito(page, 0, 2);
    await responderHabito(page, 1, 2);
    await esperarPregunta(page, 2);
    await botonAtrasDetective(page).click();
    await esperarPregunta(page, 1);
    await expect(respuesta(page, 2)).toHaveAttribute("aria-pressed", "true");
    for (const p of [0, 1] as const)
      expect(await respuesta(page, p).getAttribute("aria-pressed")).not.toBe("true");
    await respuesta(page, 0).click();
    await esperarPregunta(page, 2);
    await botonAtrasDetective(page).click();
    await esperarPregunta(page, 1);
    await expect(respuesta(page, 0)).toHaveAttribute("aria-pressed", "true");
    await respuesta(page, 0).click();
    // Resto: palabra_a_palabra (pregunta 5) con «Seguido», lo demás «Casi nunca».
    for (let i = 2; i < 9; i++) await responderHabito(page, i, i === 4 ? 2 : 0);
    await expect(tituloResultado(page)).toBeVisible();
    const t = await textoDe(page);
    const perder = fraseDe("perder_renglon");
    const palabra = fraseDe("palabra_a_palabra");
    expect(t).toContain(perder.frase);
    expect(t).toContain(palabra.frase);
    expect(t.indexOf(perder.frase)).toBeLessThan(t.indexOf(palabra.frase));
    expect(t).toMatch(/Unidad\s*3(?!\d)/);
    expect(t).not.toContain(fraseDe("distraccion").frase);
  });

  test("todo con el teclado: empezar, responder, «Atrás», cambiar y «Continuar»", async ({
    page,
  }) => {
    await mateoCon(page, ["u0-l1"]);
    await abrirDetective(page);
    await tabHasta(page, botonEmpezarDetective(page));
    await page.keyboard.press("Enter");
    for (let i = 0; i < 9; i++) {
      await esperarPregunta(page, i);
      if (i === 5) {
        // Vuelve a la 5 con el teclado y la responde de nuevo.
        await tabHasta(page, botonAtrasDetective(page));
        await page.keyboard.press("Enter");
        await esperarPregunta(page, 4);
        await tabHasta(page, respuesta(page, ESCENARIO[4] as Puntos));
        await page.keyboard.press("Enter");
        await esperarPregunta(page, 5);
      }
      await tabHasta(page, respuesta(page, ESCENARIO[i] as Puntos));
      await page.keyboard.press(i % 2 ? "Space" : "Enter");
    }
    await verResultadoEscenario(page);
    await tabHasta(page, botonContinuar(page));
    await page.keyboard.press("Enter");
    await esperarRuta(page);
    await esperarNodos(page, NODOS_DOS_HECHAS);
  });

  test("con «Mi meta» bloqueada, su dirección vuelve a la ruta (también sin recargar)", async ({
    page,
  }) => {
    await mateoCon(page, ["u0-l1"]);
    await navegarDentro(page, "/leccion/u0-l3");
    await esperarRuta(page);
    await page.goto("/leccion/u0-l3");
    await esperarRuta(page);
    await esperarNodos(page, NODOS_TEST_HECHO);
  });
});

test.describe("Historia 1: el resultado y lo que se guarda", () => {
  test("flujo completo: los dos hábitos con su frase y su unidad; «Continuar» completa u0-l2 y «Mi meta» queda actual; el resultado no se guarda", async ({
    page,
  }) => {
    const id = await mateoCon(page, ["u0-l1"]);
    const antes = await volcar(page);
    await abrirDetective(page);
    await hacerCuestionario(page, ESCENARIO);
    await verResultadoEscenario(page);
    await botonContinuar(page).click();
    await esperarRuta(page);
    await esperarNodos(page, NODOS_DOS_HECHAS);
    const despues = await volcar(page);
    expect(filaDe(despues.progreso, "u0-l2")).toMatchObject({
      perfil_id: id,
      estado: "completada",
      mejor_comprension: null,
      intentos: 1,
    });
    expect(typeof filaDe(despues.progreso, "u0-l2")?.completada_en).toBe("string");
    // El resultado no se guarda (decisión 1): ni campos nuevos en el perfil ni sesiones. Solo
    // cambian los premios: la actividad del día, la XP y la racha (Bolt 023) y, si la hubiera, la
    // meta del día (Bolt 024; con duración 0 no se cumple).
    const pa = antes.perfiles[0] as Fila;
    const pd = despues.perfiles[0] as Fila;
    const DE_PREMIOS = [
      "ultima_actividad",
      "xp_total",
      "racha_actual",
      "racha_maxima",
      "gracia_usada_semana",
      "meta_cumplida_dia",
    ];
    const sinPremios = (p: Fila) =>
      Object.fromEntries(Object.entries(p).filter(([k]) => !DE_PREMIOS.includes(k)));
    expect(Object.keys(sinPremios(pd)).sort()).toEqual(Object.keys(sinPremios(pa)).sort());
    expect(sinPremios(pd)).toEqual(sinPremios(pa));
    expect(pd.xp_total).toBe((pa.xp_total as number) + 10);
    expect(pd.meta_cumplida_dia ?? null).toBeNull();
    expect(despues.sesiones).toEqual([]);
    expect(despues.respuestas).toEqual([]);
  });

  for (const [caso, puntos] of [
    ["todo «Casi nunca»", TODO_CASI_NUNCA],
    ["ningún hábito llega a 2", [1, 1, 0, 0, 1, 1, 1, 1, 1] as Puntos[]],
  ] as const)
    test(`${caso}: el mensaje de felicitación, sin inventar hábitos; «Continuar» completa igual`, async ({
      page,
    }) => {
      await mateoCon(page, ["u0-l1"]);
      await abrirDetective(page);
      await hacerCuestionario(page, [...puntos]);
      const t = await textoDe(page);
      expect(t).toContain(FELICITACION);
      await expect(tituloResultado(page)).toHaveCount(0);
      for (const h of habitos()) expect(t, h.habito).not.toContain(h.frase);
      expect(t).not.toMatch(/Unidad\s*[1-8]/);
      await botonContinuar(page).click();
      await esperarRuta(page);
      await esperarNodos(page, NODOS_DOS_HECHAS);
    });

  test("hecha se vuelve a abrir y se responde de nuevo; sigue hecha y no cambia su primera fecha", async ({
    page,
  }) => {
    await mateoCon(page, ["u0-l1", "u0-l2"]);
    await esperarNodos(page, NODOS_DOS_HECHAS);
    const antes = filaDe((await volcar(page)).progreso, "u0-l2");
    await abrirDetective(page, "hecha");
    await hacerCuestionario(page, ESCENARIO);
    await verResultadoEscenario(page);
    await botonContinuar(page).click();
    await esperarRuta(page);
    await esperarNodos(page, NODOS_DOS_HECHAS);
    const despues = filaDe((await volcar(page)).progreso, "u0-l2");
    expect(despues?.estado).toBe("completada");
    expect(despues?.completada_en).toBe(antes?.completada_en);
  });

  test("dos toques seguidos en «Continuar» completan una sola vez", async ({ page }) => {
    const errores = erroresDe(page);
    await mateoCon(page, ["u0-l1"]);
    await abrirDetective(page);
    await hacerCuestionario(page, ESCENARIO);
    await dobleClicSeguido(page, "Continuar");
    await esperarRuta(page);
    await esperarNodos(page, NODOS_DOS_HECHAS);
    const filas = (await volcar(page)).progreso.filter((f) => f.leccion_id === "u0-l2");
    expect(filas).toHaveLength(1);
    expect(filas[0]?.intentos).toBe(1);
    expect(errores).toEqual([]);
  });

  test("si completar falla (sin espacio): mensaje claro, no navega y la lección sigue pendiente", async ({
    page,
  }) => {
    await simularCuotaLlena(page);
    await mateoCon(page, ["u0-l1"]);
    await abrirDetective(page);
    await hacerCuestionario(page, ESCENARIO);
    await cuotaLlena(page, true);
    await botonContinuar(page).click();
    const alerta = page.getByRole("alert");
    await expect(alerta.first()).toBeVisible();
    expect(await alerta.first().innerText()).not.toMatch(TECNICO);
    await expect(page).toHaveURL(/\/leccion\/u0-l2$/);
    await cuotaLlena(page, false);
    expect(filaDe((await volcar(page)).progreso, "u0-l2")).toBeUndefined();
  });

  test("perfil borrado en otra pestaña: «Continuar» avisa sin romperse y no completa nada", async ({
    page,
  }) => {
    const errores = erroresDe(page);
    const id = await mateoCon(page, ["u0-l1"]);
    await abrirDetective(page);
    await hacerCuestionario(page, ESCENARIO);
    await borrarPerfilPorFuera(page, id);
    await botonContinuar(page).click();
    const alerta = page.getByRole("alert");
    await expect(alerta.first()).toBeVisible();
    expect(await alerta.first().innerText()).not.toMatch(TECNICO);
    const d = await volcar(page);
    expect(d.perfiles).toEqual([]);
    expect(filaDe(d.progreso, "u0-l2")).toBeUndefined();
    expect(errores).toEqual([]);
  });
});

test.describe("Historia 1: «Salir» a mitad", () => {
  test("pide confirmación (foco en «Seguir respondiendo»; Escape y cancelar se quedan) y al confirmar vuelve sin completar", async ({
    page,
  }) => {
    await mateoCon(page, ["u0-l1"]);
    await abrirDetective(page);
    await botonEmpezarDetective(page).click();
    for (let i = 0; i < 3; i++) await responderHabito(page, i, 2);
    await esperarPregunta(page, 3);

    await botonSalirDetective(page).click();
    await expect(cuadroSalir(page)).toBeVisible();
    await expect(cuadroSalir(page)).toContainText(TEXTO_SALIR_DETECTIVE);
    await expect(seguirRespondiendo(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(cuadroSalir(page)).toHaveCount(0);
    await expect(contador(page, 4)).toBeVisible();

    await botonSalirDetective(page).click();
    await seguirRespondiendo(page).click();
    await expect(cuadroSalir(page)).toHaveCount(0);
    await expect(contador(page, 4)).toBeVisible();
    await expect(enunciado(page, 3)).toBeVisible();

    await botonSalirDetective(page).click();
    await confirmarSalir(page).click();
    await esperarRuta(page);
    await esperarNodos(page, NODOS_TEST_HECHO);
    expect(filaDe((await volcar(page)).progreso, "u0-l2")).toBeUndefined();

    // Al entrar otra vez empieza desde la explicación y la pregunta 1.
    await abrirDetective(page);
    await botonEmpezarDetective(page).click();
    await esperarPregunta(page, 0);
  });

  test("«Salir» en la explicación también vuelve a la ruta sin completar", async ({ page }) => {
    await mateoCon(page, ["u0-l1"]);
    await abrirDetective(page);
    await salirDelDetective(page);
    await esperarNodos(page, NODOS_TEST_HECHO);
  });
});

test.describe("Historia 1: sin respuestas buenas ni malas", () => {
  for (const esquema of ["light", "dark"] as const)
    test(`ningún verde ni ámbar de acierto en el cuestionario (${esquema === "light" ? "claro" : "oscuro"})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: esquema });
      await mateoCon(page, ["u0-l1"]);
      const revisar = async (etiqueta: string) => {
        for (const c of COLORES_DE_ACIERTO[esquema])
          expect(await conColorEnPantalla(page, c), `${etiqueta} (${c})`).toEqual([]);
      };
      await abrirDetective(page);
      await revisar("explicación");
      await botonEmpezarDetective(page).click();
      await esperarPregunta(page, 0);
      await revisar("pregunta");
      await respuesta(page, 2).hover();
      await revisar("pregunta con el puntero encima");
      await respuesta(page, 2).click();
      await esperarPregunta(page, 1);
      await botonAtrasDetective(page).click();
      await esperarPregunta(page, 0);
      await revisar("respuesta elegida marcada");
      await respuesta(page, 0).click();
      for (let i = 1; i < 9; i++) await responderHabito(page, i, ESCENARIO[i] as Puntos);
      await expect(tituloResultado(page)).toBeVisible();
      await revisar("resultado");
      await botonContinuar(page).click();
      await esperarRuta(page);
      await abrirDetective(page, "hecha");
      await hacerCuestionario(page, TODO_CASI_NUNCA);
      await revisar("felicitación");
    });
});

test.describe("Historia 2: «Mi meta»", () => {
  test("al abrirla se ven marcados los valores del perfil (por defecto Mezclar, 5 minutos y Normal)", async ({
    page,
  }) => {
    await mateoCon(page, ["u0-l1", "u0-l2"]);
    await esperarNodos(page, NODOS_DOS_HECHAS);
    await abrirMeta(page);
    await expect(tituloMeta(page)).toBeFocused();
    for (const [g] of GENEROS) await expect(radioGenero(page, g)).toBeVisible();
    for (const m of [5, 10, 15, 20]) await expect(radioMinutos(page, m)).toBeVisible();
    for (const [l] of LETRAS) await expect(radioLetra(page, l)).toBeVisible();
    expect(await marcadas(page)).toEqual({ genero: ["mezclar"], minutos: [5], letra: ["normal"] });
  });

  test("con otros valores guardados, esos son los marcados", async ({ page }) => {
    await mateoCon(page, ["u0-l1", "u0-l2"], {
      genero_preferido: "aventura",
      meta_diaria_min: 15,
      tamano_letra: "pequena",
    });
    await abrirMeta(page);
    expect(await marcadas(page)).toEqual({
      genero: ["aventura"],
      minutos: [15],
      letra: ["pequena"],
    });
  });

  test("la vista previa muestra un renglón del largo de cada tamaño (40, 32 o 26 caracteres) y la letra crece", async ({
    page,
  }) => {
    await mateoCon(page, ["u0-l1", "u0-l2"]);
    await abrirMeta(page);
    await expect(vistaPrevia(page)).toBeVisible();
    const medidas: Record<string, { largo: number; tamano: number }> = {};
    for (const [l] of LETRAS) {
      await radioLetra(page, l).check();
      await expect
        .poll(async () => (await medirVistaPrevia(page)).texto.length)
        .toBeLessThanOrEqual(MAX_CARACTERES[l]);
      await page.waitForTimeout(300);
      const m = await medirVistaPrevia(page);
      expect(m.texto.length, l).toBeGreaterThan(0);
      expect(m.texto.length, l).toBeLessThanOrEqual(MAX_CARACTERES[l]);
      medidas[l] = { largo: m.texto.length, tamano: m.tamanoMax };
    }
    const { pequena, normal, grande } = medidas as Record<Letra, { largo: number; tamano: number }>;
    expect(pequena.largo).toBeGreaterThan(normal.largo);
    expect(normal.largo).toBeGreaterThan(grande.largo);
    expect(pequena.largo, "pequeña usa más de lo que cabe en normal").toBeGreaterThan(32);
    expect(normal.largo, "normal usa más de lo que cabe en grande").toBeGreaterThan(26);
    expect(grande.tamano).toBeGreaterThan(normal.tamano);
    expect(normal.tamano).toBeGreaterThan(pequena.tamano);
    // Cambiar la vista previa no guarda nada.
    expect((await volcar(page)).perfiles[0]?.tamano_letra).toBe("normal");
  });

  test("«Guardar» graba las tres preferencias, completa u0-l3 y la ruta queda con la Unidad 0 completa", async ({
    page,
  }) => {
    const id = await mateoCon(page, ["u0-l1", "u0-l2"]);
    const antes = (await volcar(page)).perfiles[0] as Fila;
    await abrirMeta(page);
    await radioGenero(page, "ciencia_ficcion").check();
    await radioMinutos(page, 20).check();
    await radioLetra(page, "grande").check();
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    await esperarNodos(page, NODOS_TODO_HECHO);
    // Bolt 020: con la Unidad 0 completa, la única actual es Luciérnaga (Unidad 1).
    await expect(page.getByRole("button", { name: /, actual$/ })).toHaveCount(1);
    await expect(
      page.getByRole("button", { name: "Luciérnaga, actual", exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /, actual$/ })).toHaveCount(0);
    await expect(franjaUnidad2(page)).toBeVisible();
    const d = await volcar(page);
    expect(d.perfiles[0]).toEqual({
      ...antes,
      genero_preferido: "ciencia_ficcion",
      meta_diaria_min: 20,
      tamano_letra: "grande",
      // completarLeccion puede anotar la actividad del día.
      ultima_actividad: d.perfiles[0]?.ultima_actividad,
      // Bolt 023: completar «Mi meta» por primera vez suma 10 XP y cuenta para la racha.
      xp_total: (antes.xp_total as number) + 10,
      racha_actual: 1,
      racha_maxima: 1,
    });
    expect(filaDe(d.progreso, "u0-l3")).toMatchObject({
      perfil_id: id,
      estado: "completada",
      mejor_comprension: null,
      intentos: 1,
    });
  });

  test("todo con el teclado: Tab entra a cada grupo, las flechas cambian la opción y Enter guarda", async ({
    page,
  }) => {
    await mateoCon(page, ["u0-l1", "u0-l2"]);
    await abrirMeta(page);
    await tabHasta(page, radioGenero(page, "mezclar"));
    await page.keyboard.press("ArrowUp");
    await expect(radioGenero(page, "ciencia_ficcion")).toBeChecked();
    await tabHasta(page, radioMinutos(page, 5));
    await page.keyboard.press("ArrowDown");
    await expect(radioMinutos(page, 10)).toBeChecked();
    await tabHasta(page, radioLetra(page, "normal"));
    await page.keyboard.press("ArrowDown");
    await expect(radioLetra(page, "grande")).toBeChecked();
    await tabHasta(page, botonGuardarMeta(page));
    await page.keyboard.press("Enter");
    await esperarRuta(page);
    await esperarNodos(page, NODOS_TODO_HECHO);
    expect((await volcar(page)).perfiles[0]).toMatchObject({
      genero_preferido: "ciencia_ficcion",
      meta_diaria_min: 10,
      tamano_letra: "grande",
    });
  });

  test("«Volver a la ruta» sale sin guardar nada", async ({ page }) => {
    await mateoCon(page, ["u0-l1", "u0-l2"]);
    const antes = await volcar(page);
    await abrirMeta(page);
    await radioLetra(page, "grande").check();
    await radioMinutos(page, 20).check();
    await botonVolverRuta(page).click();
    await esperarRuta(page);
    await esperarNodos(page, NODOS_DOS_HECHAS);
    expect(await volcar(page)).toEqual(antes);
  });

  test("ya hecha: se abre con lo guardado, el cambio se guarda y la lección sigue hecha con su primera fecha", async ({
    page,
  }) => {
    await mateoCon(page, ["u0-l1", "u0-l2"]);
    await abrirMeta(page);
    await radioLetra(page, "pequena").check();
    await radioGenero(page, "misterio").check();
    await botonGuardarMeta(page).click();
    await esperarNodos(page, NODOS_TODO_HECHO);
    const primera = filaDe((await volcar(page)).progreso, "u0-l3");

    await abrirMeta(page, "hecha");
    expect(await marcadas(page)).toEqual({
      genero: ["misterio"],
      minutos: [5],
      letra: ["pequena"],
    });
    await radioMinutos(page, 15).check();
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    await esperarNodos(page, NODOS_TODO_HECHO);
    const d = await volcar(page);
    expect(d.perfiles[0]).toMatchObject({
      genero_preferido: "misterio",
      meta_diaria_min: 15,
      tamano_letra: "pequena",
    });
    expect(filaDe(d.progreso, "u0-l3")?.estado).toBe("completada");
    expect(filaDe(d.progreso, "u0-l3")?.completada_en).toBe(primera?.completada_en);
    // Y recargando, se sigue viendo lo guardado.
    await page.goto("/");
    await esperarRuta(page);
    await abrirMeta(page, "hecha");
    expect(await marcadas(page)).toEqual({
      genero: ["misterio"],
      minutos: [15],
      letra: ["pequena"],
    });
  });

  test("dos toques seguidos en «Guardar» guardan y completan una sola vez", async ({ page }) => {
    const errores = erroresDe(page);
    await mateoCon(page, ["u0-l1", "u0-l2"]);
    await abrirMeta(page);
    await radioLetra(page, "grande").check();
    await dobleClicSeguido(page, "Guardar");
    await esperarRuta(page);
    await esperarNodos(page, NODOS_TODO_HECHO);
    const d = await volcar(page);
    const filas = d.progreso.filter((f) => f.leccion_id === "u0-l3");
    expect(filas).toHaveLength(1);
    expect(filas[0]?.intentos).toBe(1);
    expect(d.perfiles[0]?.tamano_letra).toBe("grande");
    expect(errores).toEqual([]);
  });

  test("si guardar falla (sin espacio): mensaje claro, no se completa ni cambia nada, y luego se puede reintentar", async ({
    page,
  }) => {
    await simularCuotaLlena(page);
    await mateoCon(page, ["u0-l1", "u0-l2"]);
    const antes = await volcar(page);
    await abrirMeta(page);
    await radioLetra(page, "grande").check();
    await cuotaLlena(page, true);
    await botonGuardarMeta(page).click();
    const alerta = page.getByRole("alert");
    await expect(alerta.first()).toBeVisible();
    expect(await alerta.first().innerText()).not.toMatch(TECNICO);
    await expect(page).toHaveURL(/\/leccion\/u0-l3$/);
    await expect(tituloMeta(page)).toBeVisible();
    await cuotaLlena(page, false);
    expect(await volcar(page)).toEqual(antes);
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    await esperarNodos(page, NODOS_TODO_HECHO);
    expect((await volcar(page)).perfiles[0]?.tamano_letra).toBe("grande");
  });

  test("perfil borrado en otra pestaña: «Guardar» avisa sin romperse y no completa nada", async ({
    page,
  }) => {
    const errores = erroresDe(page);
    const id = await mateoCon(page, ["u0-l1", "u0-l2"]);
    await abrirMeta(page);
    await radioLetra(page, "grande").check();
    await borrarPerfilPorFuera(page, id);
    await botonGuardarMeta(page).click();
    const alerta = page.getByRole("alert");
    await expect(alerta.first()).toBeVisible();
    expect(await alerta.first().innerText()).not.toMatch(TECNICO);
    const d = await volcar(page);
    expect(d.perfiles).toEqual([]);
    expect(filaDe(d.progreso, "u0-l3")).toBeUndefined();
    expect(errores).toEqual([]);
  });
});

test.describe("Historia 2: el lector usa el tamaño guardado", () => {
  test("«Probar el lector» empieza con el tamaño guardado; cambiarlo ahí no toca el perfil", async ({
    page,
  }) => {
    await mateoCon(page, ["u0-l1", "u0-l2"]);
    await abrirMeta(page);
    await radioLetra(page, "grande").check();
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    // Sin recargar: el perfil activo en memoria ya tiene el tamaño nuevo.
    await irAPerfil(page, "Mateo");
    await enlaceLector(page).click();
    await expect(tituloLector(page)).toBeVisible();
    await esperarListo(page);
    expect(await estaElegida(opcionLetra(page, "grande"))).toBe(true);
    expect(await estaElegida(opcionLetra(page, "normal"))).toBe(false);
    expect((await leer(page)).renglones).toEqual(esperado(2, "grande").renglones);

    const antes = (await leer(page)).tamanos[0] ?? 0;
    await elegir(opcionLetra(page, "pequena"));
    await esperarOtroTamano(page, antes);
    expect((await leer(page)).renglones).toEqual(esperado(2, "pequena").renglones);
    expect((await volcar(page)).perfiles[0]?.tamano_letra).toBe("grande");

    // Al volver a abrirlo, otra vez con el del perfil.
    await navegarDentro(page, "/perfil");
    await enlaceLector(page).click();
    await expect(tituloLector(page)).toBeVisible();
    await esperarListo(page);
    expect(await estaElegida(opcionLetra(page, "grande"))).toBe(true);
    // Y al recargar la app, también.
    await page.goto("/");
    await esperarRuta(page);
    await irAPerfil(page, "Mateo");
    await enlaceLector(page).click();
    await esperarListo(page);
    expect(await estaElegida(opcionLetra(page, "grande"))).toBe(true);
  });

  test("el test de lectura empieza con el tamaño guardado en «Mi meta» (sin recargar)", async ({
    page,
  }) => {
    const id = await mateoCon(page, ["u0-l1", "u0-l2"]);
    await abrirMeta(page);
    await radioLetra(page, "grande").check();
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    // Para poder abrir el test otra vez, se quita su fila (como un perfil sin test hecho).
    await borrarProgresoDe(page, id, "u0-l1");
    await irAPerfil(page, "Mateo");
    await irARuta(page);
    await nodo(page, "Test de lectura", "actual").click();
    await esperarExplicacion(page);
    await empezarTest(page);
    const grupos = agrupar(TEST_INICIAL.parrafos, 2);
    const grande = componerRenglones(grupos, 2, "grande").map((r) => r.texto);
    const normal = componerRenglones(grupos, 2, "normal").map((r) => r.texto);
    expect(grande).not.toEqual(normal);
    expect((await leer(page)).renglones).toEqual(grande);
  });
});

/** Importa el texto de un respaldo en un contexto nuevo (otro dispositivo). */
async function importarEnDispositivoLimpio(
  browser: Browser,
  baseURL: string | undefined,
  texto: string,
  revisar: (destino: Page) => Promise<void>,
) {
  const otro = await browser.newContext({ baseURL });
  try {
    const destino = await otro.newPage();
    await abrirImportar(destino);
    await elegirYVerResumen(destino, comoArchivo(texto, "lectura-respaldo.json"), "Mateo");
    await botonImportar(destino).click();
    await expect(listo(destino)).toBeVisible();
    await accion(destino, "Continuar").click();
    await revisar(destino);
  } finally {
    await otro.close();
  }
}

test.describe("Historia 2: respaldo con las preferencias", () => {
  test("el respaldo exportado después de guardar la meta trae el mismo género, minutos y tamaño al importarlo", async ({
    page,
    browser,
    baseURL,
  }) => {
    await simularCompartir(page, "sin");
    await mateoCon(page, ["u0-l1", "u0-l2"]);
    await abrirMeta(page);
    await radioGenero(page, "aventura").check();
    await radioMinutos(page, 15).check();
    await radioLetra(page, "pequena").check();
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    await abrirRespaldo(page);
    const { texto, archivo } = await leerDescarga(await guardarYDescargar(page));
    expect(archivo.perfiles[0]?.perfil).toMatchObject({
      genero_preferido: "aventura",
      meta_diaria_min: 15,
      tamano_letra: "pequena",
    });
    await importarEnDispositivoLimpio(browser, baseURL, texto, async (destino) => {
      await esperarRuta(destino);
      await esperarNodos(destino, NODOS_TODO_HECHO);
      expect((await volcar(destino)).perfiles[0]).toMatchObject({
        genero_preferido: "aventura",
        meta_diaria_min: 15,
        tamano_letra: "pequena",
      });
      await abrirMeta(destino, "hecha");
      expect(await marcadas(destino)).toEqual({
        genero: ["aventura"],
        minutos: [15],
        letra: ["pequena"],
      });
    });
  });
});

test.describe("modo temporal, sin conexión y CSP", () => {
  test("modo temporal: test, detective y meta en la memoria; la ruta queda completa y el lector usa el tamaño, sin guardar nada en el dispositivo", async ({
    page,
    context,
  }) => {
    const errores = erroresDe(page);
    await simularSinGuardar(page, "sin_api");
    await page.clock.install();
    await abrirEnTemporal(page);
    await accion(page, "Empezar").click();
    await crearAqui(page, "Ana");
    await irAlPunto(page).click();
    await esperarExplicacion(page);
    await leerTestEn(page, 74_000);
    await responderTest(page, CUATRO_DE_CINCO);
    await accion(page, "Continuar").click();
    await esperarRuta(page);
    await esperarNodos(page, NODOS_TEST_HECHO);
    await abrirDetective(page);
    await hacerCuestionario(page, ESCENARIO);
    await verResultadoEscenario(page);
    await botonContinuar(page).click();
    await esperarNodos(page, NODOS_DOS_HECHAS);
    await abrirMeta(page);
    expect(await marcadas(page)).toEqual({ genero: ["mezclar"], minutos: [5], letra: ["normal"] });
    await radioLetra(page, "grande").check();
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    await esperarNodos(page, NODOS_TODO_HECHO);
    await abrirMeta(page, "hecha");
    expect((await marcadas(page)).letra).toEqual(["grande"]);
    await botonVolverRuta(page).click();
    await esperarRuta(page);
    await irAPerfil(page, "Ana");
    await enlaceLector(page).click();
    await expect(tituloLector(page)).toBeVisible();
    await expect(page.getByTestId("renglon").first()).toBeVisible();
    expect(await estaElegida(opcionLetra(page, "grande"))).toBe(true);
    const real = await almacenReal(context);
    expect(real.bases).not.toContain("lectura_datos");
    expect(real.local).toBe(0);
    expect(errores).toEqual([]);
  });

  test("sin conexión, después de la primera carga, se hacen el detective y la meta y se guardan", async ({
    page,
    context,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    await mateoCon(page, ["u0-l1"]);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    await page.goto("/");
    await esperarRuta(page);
    await abrirDetective(page);
    await hacerCuestionario(page, ESCENARIO);
    await verResultadoEscenario(page);
    await botonContinuar(page).click();
    await esperarNodos(page, NODOS_DOS_HECHAS);
    await abrirMeta(page);
    await radioMinutos(page, 10).check();
    await botonGuardarMeta(page).click();
    await esperarNodos(page, NODOS_TODO_HECHO);
    expect((await volcar(page)).perfiles[0]?.meta_diaria_min).toBe(10);
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });

  test("con las cabeceras reales (CSP): detective, meta y lector sin violaciones ni pedidos externos", async ({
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
      const id = String((await volcar(page)).perfiles[0]?.id);
      await sembrarProgreso(page, id, [{ leccion_id: "u0-l1", mejor_comprension: 80 }]);
      await page.goto(`${sitio.url}/`);
      await esperarRuta(page);
      await esperarNodos(page, NODOS_TEST_HECHO);
      await abrirDetective(page);
      await hacerCuestionario(page, ESCENARIO);
      await verResultadoEscenario(page);
      await botonContinuar(page).click();
      await esperarNodos(page, NODOS_DOS_HECHAS);
      await abrirMeta(page);
      await radioLetra(page, "pequena").check();
      await expect(vistaPrevia(page)).toBeVisible();
      await botonGuardarMeta(page).click();
      await esperarNodos(page, NODOS_TODO_HECHO);
      await irAPerfil(page, "Mateo");
      await enlaceLector(page).click();
      await expect(tituloLector(page)).toBeVisible();
      await esperarListo(page);
      expect(await estaElegida(opcionLetra(page, "pequena"))).toBe(true);
      await page.waitForLoadState("networkidle");
      expect(v.errores).toEqual([]);
      expect(v.ajenas).toEqual([]);
    } finally {
      await sitio.cerrar();
    }
  });
});

test.describe("diseño: de 320 a 1280 px", () => {
  for (const ancho of [320, 390, 768, 1280])
    test(`a ${ancho} px: explicación, preguntas, resultado y «Mi meta» sin scroll horizontal y con zonas táctiles de 44 px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: 700 });
      await mateoCon(page, ["u0-l1"]);
      const sinProblemas = async (etiqueta: string) =>
        expect(await medir(page), `${etiqueta} a ${ancho}px`).toMatchObject({
          sx: false,
          chicos: [],
          fuera: [],
        });
      await abrirDetective(page);
      await sinProblemas("explicación");
      await botonEmpezarDetective(page).click();
      await responderHabito(page, 0, 1);
      await esperarPregunta(page, 1);
      await sinProblemas("pregunta");
      await botonSalirDetective(page).click();
      await expect(cuadroSalir(page)).toBeVisible();
      await sinProblemas("cuadro de salir");
      await seguirRespondiendo(page).click();
      // Al cerrar el cuadro el foco vuelve a «Salir»: se responde sin esperar el foco en el enunciado.
      await respuesta(page, ESCENARIO[1] as Puntos).click();
      for (let i = 2; i < 9; i++) await responderHabito(page, i, ESCENARIO[i] as Puntos);
      await expect(tituloResultado(page)).toBeVisible();
      await sinProblemas("resultado");
      await botonContinuar(page).click();
      await esperarRuta(page);
      await abrirMeta(page);
      for (const [l] of LETRAS) {
        await radioLetra(page, l).check();
        await page.waitForTimeout(200);
        await sinProblemas(`Mi meta con letra ${l}`);
        const caja = await vistaPrevia(page).boundingBox();
        expect(caja, "la vista previa se ve").not.toBeNull();
        if (caja) expect(caja.x + caja.width, `vista previa ${l}`).toBeLessThanOrEqual(ancho + 1);
      }
    });
});
