// @QA Bolt 022: «Capítulo guiado» (J-1.4) y el cierre de la Unidad 1, en Chromium real con la
// versión compilada. Escritas antes de implementar (D-31). Nombres de interfaz fijados en
// e2e/ayudas-capitulo.ts (y los de Luciérnaga en e2e/ayudas-luciernaga.ts). Los tiempos se
// controlan con el reloj simulado (page.clock): con el reloj detenido, los toques no gastan tiempo
// y solo cuenta lo que se deja correr con runFor.
//
// Interpretaciones fijadas:
// - El capítulo de cada intento es ORDEN[género del perfil][intentos mod 3] (ver ayudas-capitulo.ts),
//   con `intentos` de la fila de u1-l4 (0 sin fila). El cuarto intento vuelve al primer género.
// - Los perfiles sembrados empiezan con genero_preferido «mezclar» (ayudas-perfiles.ts): Misterio.
// - «¡Terminaste la Unidad 1!» solo cuando la lección no estaba completada; al practicarla otra vez,
//   «¡Lección completada!».
// - Si guardar falla, no se fija qué título de aprobado se ve; sí el aviso, los números y que nada
//   quede guardado.
// - En el modo temporal todo vive en la memoria: no aparece «No pudimos guardar» y el capítulo
//   también rota al fallar.
import { type Browser, expect, type Page, test } from "@playwright/test";
import { agrupar } from "../src/motor/agrupar";
import {
  abrirCapitulo,
  CAPITULO,
  CUANDO,
  capituloCon,
  capituloEnCurso,
  capituloHecho,
  DEDO_HECHA,
  EXPLICACION_CAPITULO,
  esperarExplicacionCapitulo,
  esperarNodos,
  FRASE_U1,
  filaCapitulo,
  GENEROS_PERFIL,
  generoCon,
  ID_CAPITULO,
  mateoConDedo,
  NOMBRE,
  necesitas,
  ORDEN,
  otraHistoria,
  prepararCapitulo,
  salirConfirmando,
  sesionesCapitulo,
  TERMINASTE_U1,
  TITULO_CAPITULO,
  tituloCapitulo,
  tituloTerminaste,
  UNIDAD_1_HECHA,
  unidad0ConLaInterfaz,
  unidad1HastaDedo,
} from "./ayudas-capitulo";
import { abrirMeta, botonGuardarMeta, radioGenero } from "./ayudas-habitos";
import {
  abrirImportar,
  botonImportar,
  comoArchivo,
  elegirYVerResumen,
  listo,
} from "./ayudas-importar";
import { leer, vigilar } from "./ayudas-lector";
import {
  esperarPuntoBajoElGrupo,
  esperarQuieto,
  otrosConColor,
  punto,
  ROJO_CLARO,
  ROJO_OSCURO,
} from "./ayudas-lectura";
import {
  AYUDA,
  aciertosDe,
  alertaGuardar,
  barraProgreso,
  botonContinuar,
  botonIntentar,
  botonPausa,
  botonSeguirPausa,
  botonTermine,
  botonVolverRuta,
  cuadroSalir,
  datosDe,
  elegidaEn,
  empezar,
  esperarExplicacion as esperarExplicacionLuciernaga,
  FACTORES,
  irAlUltimo,
  leerConRitmo,
  leerEn,
  lineaRitmo,
  main,
  NO_LLEGASTE,
  NO_SE_GUARDO,
  nuncaVelocidadSola,
  RITMO,
  responder,
  responderUna,
  seguirEnElCuadro,
  tablas,
  texto,
  textoDe,
  tituloCompletada,
  tituloNoLlegaste,
  totalDeGrupos,
  verNumeros,
} from "./ayudas-luciernaga";
import { accion, medir, sembrarPerfiles } from "./ayudas-perfiles";
import { cuotaLlena, simularCuotaLlena } from "./ayudas-recuperacion";
import {
  contraste,
  esperarExplicacionDedo,
  esperarExplicacionRenglon,
} from "./ayudas-renglon-y-papel";
import {
  abrirRespaldo,
  guardarYDescargar,
  leerDescarga,
  simularCompartir,
} from "./ayudas-respaldo";
import { conColorEnPantalla, congelarReloj, NOTA_DEMASIADO_RAPIDO } from "./ayudas-resultados";
import {
  avisoBloqueada,
  esperarRuta,
  FRANJA_UNIDAD_1_VIEJA,
  franjaUnidad2,
  idSembrado,
  nodo,
  sembrarProgreso,
  tituloUnidad1,
} from "./ayudas-ruta";
import {
  abrirEnTemporal,
  almacenReal,
  crearAqui,
  franja,
  simularSinGuardar,
} from "./ayudas-temporal";
import { esperarTestListo, navegarDentro } from "./ayudas-test-lectura";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

const M = CAPITULO.misterio;
const A = CAPITULO.aventura;
const C = CAPITULO.ciencia_ficcion;

/** Texto técnico que nunca debe verse. */
const TECNICO =
  /undefined|null|NaN|Infinity|Error:|DOMException|QuotaExceeded|IndexedDB|IDB|Dexie|cuota_llena|en_curso|lectura_guiada|ciencia_ficcion|cap1-|practica-\d|\[object/;

/** Desde la pregunta 1 hasta el resultado, sin pasar por la lectura (ya hecha). */
async function leerYResponder(page: Page, textoId: string, aciertos: number, ms = 60_000) {
  await leerEn(page, ms);
  await responder(page, textoId, aciertosDe(aciertos));
}

/** La ruta con la Unidad 1 completa: todo hecho, ninguna actual, la franja de la Unidad 2. */
async function verUnidad1Completa(page: Page) {
  await esperarRuta(page);
  await esperarNodos(page, UNIDAD_1_HECHA);
  await expect(page.getByRole("button", { name: /, actual$/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /, actual$/ })).toHaveCount(0);
  await expect(tituloUnidad1(page)).toBeVisible();
  await expect(franjaUnidad2(page)).toBeVisible();
  await expect(page.getByText(FRANJA_UNIDAD_1_VIEJA)).toHaveCount(0);
}

// ====================================================================================
// Historia 1: la ruta y la explicación
// ====================================================================================

test.describe("Historia 1: la ruta y la explicación", () => {
  test("con «Dedo y lápiz» hecha, «Capítulo guiado» es la actual y abre su explicación (ya no «En preparación»)", async ({
    page,
  }) => {
    await mateoConDedo(page);
    await esperarNodos(page, DEDO_HECHA);
    await abrirCapitulo(page, "actual", M);
    await expect(tituloCapitulo(page)).toBeFocused();
    await expect(page.getByText("En preparación")).toHaveCount(0);
    await expect(main(page).getByTestId("safy").first()).toBeVisible();
    await expect(main(page)).toContainText(EXPLICACION_CAPITULO);
    await expect(page.getByRole("button", { name: "Salir", exact: true }).first()).toBeVisible();
    const t = await textoDe(page);
    expect(t).not.toMatch(/\bPPM\b|palabras por minuto/i);
    expect(t).not.toMatch(TECNICO);
    // Todavía no se ve el texto.
    await expect(page.getByTestId("texto-lector")).toHaveCount(0);
    await expect(punto(page)).toHaveCount(0);
  });

  test("sin «Dedo y lápiz», «Capítulo guiado» está bloqueada y su dirección vuelve a la ruta, sin guardar nada", async ({
    page,
  }) => {
    await mateoConUnidad0SinDedo(page);
    await nodo(page, TITULO_CAPITULO, "bloqueada").click();
    await expect(avisoBloqueada(page)).toBeVisible();
    await expect(page).toHaveURL(/\/inicio$/);
    await navegarDentro(page, "/leccion/u1-l4");
    await esperarRuta(page);
    await expect(tituloCapitulo(page)).toHaveCount(0);
    await page.goto("/leccion/u1-l4");
    await esperarRuta(page);
    const t = await tablas(page);
    expect(t.sesiones).toEqual([]);
    expect(t.progreso.find((p) => p.leccion_id === ID_CAPITULO)).toBeUndefined();
  });

  test("«Salir» pide confirmación: «Seguir leyendo» se queda; «Salir» vuelve a la ruta sin guardar nada", async ({
    page,
  }) => {
    await mateoConDedo(page);
    await abrirCapitulo(page, "actual", M);
    await page.getByRole("button", { name: "Salir", exact: true }).first().click();
    await expect(cuadroSalir(page)).toBeVisible();
    await expect(cuadroSalir(page)).toContainText("¿Salir?");
    await seguirEnElCuadro(page).click();
    await expect(cuadroSalir(page)).toHaveCount(0);
    await esperarExplicacionCapitulo(page, M);
    await salirConfirmando(page);
    await esperarNodos(page, DEDO_HECHA);
    const t = await tablas(page);
    expect(t.sesiones).toEqual([]);
    expect(t.respuestas).toEqual([]);
    expect(await filaCapitulo(page)).toBeUndefined();
  });

  for (const genero of GENEROS_PERFIL) {
    test(`género «${genero}»: el capítulo de cada intento sigue su orden y el cuarto vuelve al primero`, async ({
      page,
    }) => {
      const id = await mateoConDedo(page, [], { genero_preferido: genero });
      // Sin fila: el del género elegido («mezclar» empieza por Misterio).
      await abrirCapitulo(page, "actual", capituloCon(genero, 0));
      const primero = texto(capituloCon(genero, 0)).genero;
      expect(primero).toBe(genero === "mezclar" ? "misterio" : genero);
      await salirConfirmando(page);
      // Con 1, 2 y 3 intentos fallidos guardados: el segundo, el tercero y otra vez el primero.
      for (const intentos of [1, 2, 3]) {
        await sembrarProgreso(page, id, [capituloEnCurso(intentos)]);
        await page.goto("/");
        await esperarRuta(page);
        await abrirCapitulo(page, "actual", capituloCon(genero, intentos));
        await salirConfirmando(page);
      }
      expect(capituloCon(genero, 3)).toBe(capituloCon(genero, 0));
      expect(new Set([0, 1, 2].map((i) => capituloCon(genero, i))).size).toBe(3);
    });
  }
});

/** Mateo con la Unidad 0, Luciérnaga y «Encuentra tu renglón» hechas, pero no «Dedo y lápiz». */
async function mateoConUnidad0SinDedo(page: Page) {
  await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
  await sembrarProgreso(page, idSembrado("Mateo", 0), [
    { leccion_id: "u0-l1" },
    { leccion_id: "u0-l2", mejor_comprension: null },
    { leccion_id: "u0-l3", mejor_comprension: null },
    { leccion_id: "u1-l1" },
    { leccion_id: "u1-l2", mejor_comprension: null },
  ]);
  await page.goto("/");
  await esperarRuta(page);
  await expect(nodo(page, TITULO_CAPITULO, "bloqueada")).toBeVisible();
}

// ====================================================================================
// Historia 1: la lectura y el mini test
// ====================================================================================

test.describe("Historia 1: la lectura y el mini test", () => {
  test("la lectura es la de Luciérnaga: renglones, grupos de salto 2 del capítulo, el punto, la barra y sin «Atrás» ni cronómetro", async ({
    page,
  }) => {
    await prepararCapitulo(page, { cambios: { genero_preferido: "aventura" }, textoId: A });
    await empezar(page);
    await esperarTestListo(page);
    expect(await totalDeGrupos(page)).toBe(agrupar(texto(A).parrafos, 2).length);
    await expect(page.getByText(texto(A).titulo).first()).toBeVisible();
    await expect(page.getByTestId("renglon").first()).toBeVisible();
    await expect(barraProgreso(page)).toBeVisible();
    await expect(barraProgreso(page)).toHaveAttribute("aria-valuenow", "1");
    await expect(page.getByRole("button", { name: "Atrás", exact: true })).toHaveCount(0);
    await esperarQuieto(page);
    await esperarPuntoBajoElGrupo(page, "capítulo");
    // Sin cronómetro: ningún m:ss a la vista mientras se lee (fuera del texto del capítulo).
    const fueraDelTexto = await main(page).evaluate((m) => {
      const copia = m.cloneNode(true) as HTMLElement;
      for (const t of copia.querySelectorAll('[data-testid="texto-lector"]')) t.remove();
      return copia.textContent ?? "";
    });
    expect(fueraDelTexto).not.toMatch(/\b\d{1,2}:\d{2}\b/);
    await nuncaVelocidadSola(page, "lectura");
  });

  test("aprobar por primera vez (4 de 5, ritmo parejo): «¡Terminaste la Unidad 1!» con su frase, los números, sin la línea del ritmo y todo guardado", async ({
    page,
  }) => {
    await prepararCapitulo(page, { cambios: { genero_preferido: "aventura" }, textoId: A });
    const ms = await leerConRitmo(page, A, FACTORES.parejo);
    await nuncaVelocidadSola(page, "preguntas");
    await responder(page, A, aciertosDe(4));
    await expect(tituloTerminaste(page)).toBeVisible();
    await expect(tituloTerminaste(page)).toBeFocused();
    await expect(main(page)).toContainText(FRASE_U1);
    await expect(main(page).getByTestId("safy").first()).toBeVisible();
    await verNumeros(page, A, ms, 4);
    await nuncaVelocidadSola(page, "resultado");
    // Sin la línea del ritmo (aunque fue parejo).
    await expect(lineaRitmo(page)).toHaveCount(0);
    for (const r of Object.values(RITMO)) await expect(main(page)).not.toContainText(r);
    await expect(tituloCompletada(page)).toHaveCount(0);
    await expect(main(page)).not.toContainText(NO_LLEGASTE);
    await expect(main(page)).not.toContainText(AYUDA);
    await expect(botonIntentar(page)).toHaveCount(0);
    expect(await textoDe(page)).not.toMatch(TECNICO);

    // La sesión, sus 5 respuestas y la lección completada.
    const d = datosDe(A);
    await expect.poll(async () => (await sesionesCapitulo(page)).length).toBe(1);
    const t = await tablas(page);
    const perfilId = t.perfiles[0]?.id as string;
    const s = (await sesionesCapitulo(page))[0] as Record<string, unknown>;
    expect(s).toMatchObject({
      perfil_id: perfilId,
      texto_id: A,
      leccion_id: ID_CAPITULO,
      palabras: d.palabras,
      comprension_pct: 80,
      modo: "manual",
      con_guia: true,
      tamano_salto: 2,
      es_test: false,
      ppm_configurada: null,
      fiable: true,
    });
    expect(Math.abs((s.tiempo_ms as number) - ms)).toBeLessThanOrEqual(5);
    expect(typeof s.palabras_por_grupo_media).toBe("number");
    const respuestas = t.respuestas.filter((x) => x.sesion_id === s.id);
    expect(respuestas).toHaveLength(5);
    const porPregunta = new Map(respuestas.map((x) => [x.pregunta_id, x]));
    texto(A).preguntas.forEach((p, i) => {
      expect(porPregunta.get(p.id), p.id).toMatchObject({
        opcion_elegida: elegidaEn(A, i, i < 4),
        correcta: i < 4,
      });
    });
    expect(await filaCapitulo(page)).toMatchObject({
      perfil_id: perfilId,
      estado: "completada",
      mejor_comprension: 80,
      intentos: 1,
    });

    // «Continuar» vuelve a la ruta: la Unidad 1 completa y la Unidad 2 «Llega pronto».
    await botonContinuar(page).click();
    await verUnidad1Completa(page);
  });

  test("en el borde: 3 de 5 en una lectura fiable termina la Unidad 1", async ({ page }) => {
    await prepararCapitulo(page, { textoId: M });
    await leerYResponder(page, M, 3);
    await expect(tituloTerminaste(page)).toBeVisible();
    await expect.poll(async () => (await filaCapitulo(page))?.estado).toBe("completada");
  });

  test("al fallar, otra historia: Misterio, Aventura y Ciencia ficción; la ayuda desde el segundo fallo; el cuarto intento vuelve a Misterio y aprobado termina la unidad", async ({
    page,
  }) => {
    // Cuatro lecturas completas del capítulo (cientos de toques): no entra en los 30 s por defecto.
    test.slow();
    await prepararCapitulo(page, { cambios: { genero_preferido: "misterio" }, textoId: M });

    // Intento 1: Misterio, 2 de 5.
    await leerYResponder(page, M, 2);
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(tituloNoLlegaste(page)).toBeFocused();
    await expect(main(page)).toContainText(necesitas("aventura"));
    await expect(main(page)).not.toContainText("Vamos con otro texto.");
    await expect(main(page)).not.toContainText(AYUDA);
    await expect(main(page)).not.toContainText(TERMINASTE_U1);
    await verNumeros(page, M, 60_000, 2);
    await nuncaVelocidadSola(page, "no llegaste");
    await expect(lineaRitmo(page)).toHaveCount(0);
    await expect(botonIntentar(page)).toBeVisible();
    await expect(botonVolverRuta(page)).toBeVisible();
    await expect(botonContinuar(page)).toHaveCount(0);
    expect(await textoDe(page)).not.toMatch(TECNICO);
    await expect.poll(async () => (await sesionesCapitulo(page)).length).toBe(1);
    expect((await sesionesCapitulo(page))[0]).toMatchObject({
      texto_id: M,
      leccion_id: ID_CAPITULO,
      comprension_pct: 40,
      fiable: true,
      con_guia: true,
      tamano_salto: 2,
      modo: "manual",
    });
    expect(await filaCapitulo(page)).toMatchObject({
      estado: "en_curso",
      intentos: 1,
      mejor_comprension: 40,
      completada_en: null,
    });

    // Intento 2: Aventura, 1 de 5 -> además, la ayuda.
    await botonIntentar(page).click();
    await esperarExplicacionCapitulo(page, A);
    await expect(tituloCapitulo(page)).toBeFocused();
    await leerYResponder(page, A, 1);
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(main(page)).toContainText(necesitas("ciencia_ficcion"));
    await expect(main(page)).toContainText(AYUDA);

    // Intento 3: Ciencia ficción, 0 de 5 -> la ayuda y de vuelta a Misterio.
    await botonIntentar(page).click();
    await esperarExplicacionCapitulo(page, C);
    await leerYResponder(page, C, 0);
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(main(page)).toContainText(necesitas("misterio"));
    await expect(main(page)).toContainText(AYUDA);
    await expect.poll(async () => (await sesionesCapitulo(page)).length).toBe(3);
    expect(await filaCapitulo(page)).toMatchObject({ estado: "en_curso", intentos: 3 });

    // Intento 4: otra vez Misterio, 5 de 5 -> termina la unidad (no estaba completada).
    await botonIntentar(page).click();
    await esperarExplicacionCapitulo(page, M);
    await leerYResponder(page, M, 5);
    await expect(tituloTerminaste(page)).toBeVisible();
    await expect(main(page)).toContainText(FRASE_U1);
    await expect(main(page)).not.toContainText(AYUDA);
    await expect.poll(async () => (await filaCapitulo(page))?.estado).toBe("completada");
    expect(await filaCapitulo(page)).toMatchObject({ intentos: 4, mejor_comprension: 100 });
    expect((await sesionesCapitulo(page)).map((s) => s.texto_id)).toEqual([M, A, C, M]);
    await botonContinuar(page).click();
    await verUnidad1Completa(page);
  });

  test("leído demasiado rápido con 5 de 5 (no fiable): no completa, dice por qué y ofrece otra historia", async ({
    page,
  }) => {
    await prepararCapitulo(page, { textoId: M });
    await leerYResponder(page, M, 5, 3_000); // mucho más de 1500 PPM
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(main(page)).toContainText(NOTA_DEMASIADO_RAPIDO);
    await expect(main(page)).toContainText(otraHistoria("aventura"));
    await expect(main(page)).not.toContainText("Necesitas 3 de 5");
    await expect(main(page)).toContainText(/Comprensión\s*5\s*de\s*5/);
    await expect.poll(async () => (await sesionesCapitulo(page)).length).toBe(1);
    expect((await sesionesCapitulo(page))[0]).toMatchObject({ fiable: false, texto_id: M });
    expect(await filaCapitulo(page)).toMatchObject({ estado: "en_curso", intentos: 1 });
    await botonIntentar(page).click();
    await esperarExplicacionCapitulo(page, A);
  });

  test("con un intento fallido ya guardado, el primer fallo de hoy ya muestra la ayuda", async ({
    page,
  }) => {
    await prepararCapitulo(page, {
      extra: [capituloEnCurso(1)],
      cambios: { genero_preferido: "ciencia_ficcion" },
      textoId: capituloCon("ciencia_ficcion", 1),
    });
    await leerYResponder(page, M, 2);
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(main(page)).toContainText(necesitas(generoCon("ciencia_ficcion", 2)));
    await expect(main(page)).toContainText(AYUDA);
  });

  test("«Volver a la ruta» tras un fallo: sigue como actual y al volver (también tras recargar) toca la historia siguiente", async ({
    page,
  }) => {
    await prepararCapitulo(page, { textoId: M });
    await leerYResponder(page, M, 0);
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await botonVolverRuta(page).click();
    await esperarRuta(page);
    await esperarNodos(page, DEDO_HECHA);
    await abrirCapitulo(page, "actual", A);
    await page.reload();
    await esperarRuta(page);
    await abrirCapitulo(page, "actual", A);
  });
});

// ====================================================================================
// Historia 1: el género de «Mi meta»
// ====================================================================================

test.describe("Historia 1: cambiar el género en «Mi meta»", () => {
  test("sin intentos: de «mezclar» (Misterio) a «Ciencia ficción»; la próxima vez se ofrece el capítulo nuevo", async ({
    page,
  }) => {
    await mateoConDedo(page);
    await abrirCapitulo(page, "actual", M);
    await salirConfirmando(page);
    await abrirMeta(page, "hecha");
    await radioGenero(page, "ciencia_ficcion").check();
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    // Cambiar la meta no rehace ni bloquea nada.
    await esperarNodos(page, DEDO_HECHA);
    expect((await tablas(page)).perfiles[0]).toMatchObject({
      genero_preferido: "ciencia_ficcion",
    });
    await abrirCapitulo(page, "actual", C);
    // Y sigue así tras recargar.
    await page.reload();
    await esperarRuta(page);
    await abrirCapitulo(page, "actual", C);
  });

  test("con los mismos intentos: con 1 fallo y «Aventura» toca Misterio; al pasar a «Misterio», Aventura (intentos sigue en 1)", async ({
    page,
  }) => {
    await mateoConDedo(page, [capituloEnCurso(1)], { genero_preferido: "aventura" });
    expect(capituloCon("aventura", 1)).toBe(M);
    await abrirCapitulo(page, "actual", M);
    await salirConfirmando(page);
    await abrirMeta(page, "hecha");
    await radioGenero(page, "misterio").check();
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    expect(capituloCon("misterio", 1)).toBe(A);
    await abrirCapitulo(page, "actual", A);
    expect(await filaCapitulo(page)).toMatchObject({ estado: "en_curso", intentos: 1 });
  });

  // Checkpoint 2 del lote B (corrección aprobada por Edson): si la última lectura de «Capítulo
  // guiado» no aprobó y, con el género nuevo, `intentos mod 3` cae justo en ese capítulo, se ofrece
  // el siguiente. El género nombrado al fallar sigue la misma regla.
  test("fallar Misterio y pasar a «Aventura»: no repite Misterio (ofrece Ciencia ficción, también tras recargar) y al fallarla nombra la que de verdad sigue", async ({
    page,
  }) => {
    test.slow();
    await prepararCapitulo(page, { cambios: { genero_preferido: "misterio" }, textoId: M });
    await leerYResponder(page, M, 2);
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(main(page)).toContainText(necesitas("aventura"));
    await expect.poll(async () => (await sesionesCapitulo(page)).length).toBe(1);
    expect((await sesionesCapitulo(page))[0]).toMatchObject({ texto_id: M, comprension_pct: 40 });
    expect(await filaCapitulo(page)).toMatchObject({ estado: "en_curso", intentos: 1 });

    await botonVolverRuta(page).click();
    await esperarRuta(page);
    await abrirMeta(page, "hecha");
    await radioGenero(page, "aventura").check();
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    await esperarNodos(page, DEDO_HECHA);
    // La trampa: con «Aventura» el orden es [aventura, misterio, ciencia ficción] y el índice 1
    // daría Misterio, el capítulo recién fallado.
    expect(ORDEN.aventura).toEqual(["aventura", "misterio", "ciencia_ficcion"]);
    expect(capituloCon("aventura", 1)).toBe(M);
    await abrirCapitulo(page, "actual", C);
    await salirConfirmando(page);
    // Tras recargar, la regla sale de lo guardado (la última sesión), no de la memoria de la pantalla.
    await page.reload();
    await esperarRuta(page);
    await abrirCapitulo(page, "actual", C);
    await congelarReloj(page);
    expect(await filaCapitulo(page)).toMatchObject({ estado: "en_curso", intentos: 1 });

    // Fallar Ciencia ficción: con intentos 2 tocaría otra vez Ciencia ficción (recién fallada), así
    // que sigue Aventura; el mensaje y el intento siguiente coinciden.
    await leerYResponder(page, C, 0);
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(main(page)).toContainText(necesitas("aventura"));
    await expect(main(page)).toContainText(AYUDA);
    await expect.poll(async () => (await sesionesCapitulo(page)).length).toBe(2);
    expect((await sesionesCapitulo(page)).map((x) => x.texto_id)).toEqual([M, C]);
    expect(await filaCapitulo(page)).toMatchObject({ estado: "en_curso", intentos: 2 });
    await botonIntentar(page).click();
    await esperarExplicacionCapitulo(page, A);
  });

  test("si la última lectura aprobó (practicar otra vez), cambiar el género no salta nada: se ofrece el mismo capítulo que toca por intentos", async ({
    page,
  }) => {
    expect(capituloCon("aventura", 3)).toBe(A);
    await prepararCapitulo(page, {
      extra: [capituloHecho(3)],
      estado: "hecha",
      cambios: { genero_preferido: "aventura" },
      textoId: A,
    });
    await leerYResponder(page, A, 5);
    await expect(tituloCompletada(page)).toBeVisible();
    await expect.poll(async () => (await filaCapitulo(page))?.intentos).toBe(4);
    expect((await sesionesCapitulo(page)).map((x) => x.texto_id)).toEqual([A]);
    await botonContinuar(page).click();
    await esperarRuta(page);
    await abrirMeta(page, "hecha");
    await radioGenero(page, "misterio").check();
    await botonGuardarMeta(page).click();
    await esperarRuta(page);
    // Con «Misterio» e intentos 4 toca Aventura, la recién aprobada: no se salta.
    expect(capituloCon("misterio", 4)).toBe(A);
    await abrirCapitulo(page, "hecha", A);
    await page.reload();
    await esperarRuta(page);
    await abrirCapitulo(page, "hecha", A);
  });
});

// ====================================================================================
// Historia 2: terminar la Unidad 1 y practicar lo hecho
// ====================================================================================

test.describe("Historia 2: la Unidad 1 completa", () => {
  test("con la Unidad 1 completa la ruta muestra todo hecho y la franja de la Unidad 2, también tras recargar", async ({
    page,
  }) => {
    await mateoConDedo(page, [capituloHecho(1)]);
    await verUnidad1Completa(page);
    await page.reload();
    await verUnidad1Completa(page);
  });

  test("cualquier lección hecha de la Unidad 1 se abre para practicar y nada vuelve a bloquearse", async ({
    page,
  }) => {
    await mateoConDedo(page, [capituloHecho(1)]);
    await verUnidad1Completa(page);
    await nodo(page, "Luciérnaga", "hecha").click();
    await esperarExplicacionLuciernaga(page);
    await salirConfirmando(page);
    await nodo(page, "Encuentra tu renglón", "hecha").click();
    await esperarExplicacionRenglon(page);
    await salirConfirmando(page);
    await nodo(page, "Dedo y lápiz", "hecha").click();
    await esperarExplicacionDedo(page);
    await salirConfirmando(page);
    // «Capítulo guiado» hecha con 1 intento: toca el segundo de «mezclar» (Aventura).
    await abrirCapitulo(page, "hecha", capituloCon("mezclar", 1));
    await salirConfirmando(page);
    // También la Unidad 0 sigue abierta.
    await abrirMeta(page, "hecha");
    await page.goto("/");
    await verUnidad1Completa(page);
    expect((await tablas(page)).sesiones).toEqual([]);
  });

  test("practicar «Capítulo guiado» ya hecha y aprobar: «¡Lección completada!» (no otra vez el fin de unidad); suma un intento y conserva la fecha", async ({
    page,
  }) => {
    await prepararCapitulo(page, {
      extra: [capituloHecho(1)],
      estado: "hecha",
      textoId: capituloCon("mezclar", 1),
    });
    const id = capituloCon("mezclar", 1);
    await leerYResponder(page, id, 5);
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(tituloTerminaste(page)).toHaveCount(0);
    await expect(main(page)).not.toContainText(FRASE_U1);
    await verNumeros(page, id, 60_000, 5);
    await expect(lineaRitmo(page)).toHaveCount(0);
    await expect.poll(async () => (await sesionesCapitulo(page)).length).toBe(1);
    expect((await sesionesCapitulo(page))[0]).toMatchObject({
      texto_id: id,
      leccion_id: ID_CAPITULO,
    });
    await expect.poll(async () => (await filaCapitulo(page))?.intentos).toBe(2);
    expect(await filaCapitulo(page)).toMatchObject({
      estado: "completada",
      mejor_comprension: 100,
      completada_en: CUANDO,
    });
    await botonContinuar(page).click();
    await verUnidad1Completa(page);
  });

  test("practicar «Capítulo guiado» ya hecha con menos de 3 de 5: no llegaste, otra historia, y sigue hecha", async ({
    page,
  }) => {
    await prepararCapitulo(page, {
      extra: [capituloHecho(1)],
      estado: "hecha",
      textoId: capituloCon("mezclar", 1),
    });
    const id = capituloCon("mezclar", 1);
    await leerYResponder(page, id, 1);
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(main(page)).toContainText(necesitas(generoCon("mezclar", 2)));
    await expect.poll(async () => (await filaCapitulo(page))?.intentos).toBe(2);
    expect(await filaCapitulo(page)).toMatchObject({
      estado: "completada",
      mejor_comprension: 80,
      completada_en: CUANDO,
    });
    await botonVolverRuta(page).click();
    await verUnidad1Completa(page);
  });
});

// ====================================================================================
// Historia 2: el respaldo con la Unidad 1 completa
// ====================================================================================

async function importarEnDispositivoLimpio(
  browser: Browser,
  baseURL: string | undefined,
  contenido: string,
  revisar: (destino: Page) => Promise<void>,
) {
  const otro = await browser.newContext({ baseURL });
  try {
    const destino = await otro.newPage();
    await abrirImportar(destino);
    await elegirYVerResumen(destino, comoArchivo(contenido, "lectura-respaldo.json"), "Mateo");
    await botonImportar(destino).click();
    await expect(listo(destino)).toBeVisible();
    await accion(destino, "Continuar").click();
    await revisar(destino);
  } finally {
    await otro.close();
  }
}

test.describe("Historia 2: el respaldo con la Unidad 1 completa", () => {
  test("terminar la Unidad 1, exportar e importar en otro equipo: la ruta queda igual y el capítulo siguiente es el mismo", async ({
    page,
    browser,
    baseURL,
  }) => {
    await simularCompartir(page, "sin");
    await prepararCapitulo(page, { cambios: { genero_preferido: "aventura" }, textoId: A });
    await leerYResponder(page, A, 4);
    await expect(tituloTerminaste(page)).toBeVisible();
    await botonContinuar(page).click();
    await verUnidad1Completa(page);
    await abrirRespaldo(page);
    const { texto: contenido, archivo } = await leerDescarga(await guardarYDescargar(page));
    const p = archivo.perfiles[0];
    expect(p?.perfil).toMatchObject({ genero_preferido: "aventura" });
    expect(p?.progreso_leccion.find((f) => f.leccion_id === ID_CAPITULO)).toMatchObject({
      estado: "completada",
      intentos: 1,
      mejor_comprension: 80,
    });
    for (const l of ["u0-l1", "u0-l2", "u0-l3", "u1-l1", "u1-l2", "u1-l3", "u1-l4"])
      expect(
        p?.progreso_leccion.find((f) => f.leccion_id === l),
        l,
      ).toMatchObject({ estado: "completada" });
    expect(p?.sesiones.filter((s) => s.leccion_id === ID_CAPITULO)).toHaveLength(1);
    expect(p?.sesiones.find((s) => s.leccion_id === ID_CAPITULO)).toMatchObject({
      texto_id: A,
      con_guia: true,
      tamano_salto: 2,
    });

    await importarEnDispositivoLimpio(browser, baseURL, contenido, async (destino) => {
      await verUnidad1Completa(destino);
      expect(await filaCapitulo(destino)).toMatchObject({ estado: "completada", intentos: 1 });
      expect(await sesionesCapitulo(destino)).toHaveLength(1);
      // Practicar otra vez: el segundo de «aventura» (Misterio), igual que en el equipo de origen.
      await abrirCapitulo(destino, "hecha", capituloCon("aventura", 1));
    });
  });
});

// ====================================================================================
// Casos borde: falla al guardar y modo temporal
// ====================================================================================

test.describe("falla al guardar y modo temporal", () => {
  test("si guardar falla (sin espacio) al aprobar: aviso claro, el resultado igual se ve y la lección sigue pendiente", async ({
    page,
  }) => {
    await simularCuotaLlena(page);
    await prepararCapitulo(page, { textoId: M });
    await leerEn(page, 60_000);
    for (let i = 0; i < 4; i++) await responderUna(page, M, i, true);
    await cuotaLlena(page, true);
    await responderUna(page, M, 4, false);
    await expect(
      tituloTerminaste(page).or(tituloCompletada(page)).or(tituloNoLlegaste(page)),
    ).toBeVisible();
    await expect(alertaGuardar(page)).toBeVisible();
    expect(await alertaGuardar(page).innerText()).not.toMatch(TECNICO);
    await verNumeros(page, M, 60_000, 4);
    await cuotaLlena(page, false);
    const t = await tablas(page);
    expect(t.sesiones).toEqual([]);
    expect(t.respuestas).toEqual([]);
    expect(await filaCapitulo(page)).toBeUndefined();
    // Nada se borra: lo anterior sigue hecho y «Capítulo guiado», actual.
    await botonContinuar(page).or(botonVolverRuta(page)).first().click();
    await esperarRuta(page);
    await esperarNodos(page, DEDO_HECHA);
  });

  test("si guardar falla al no llegar: aviso claro y «Esta vez no llegaste» igual se ve", async ({
    page,
  }) => {
    await simularCuotaLlena(page);
    await prepararCapitulo(page, { textoId: M });
    await leerEn(page, 60_000);
    for (let i = 0; i < 4; i++) await responderUna(page, M, i, i < 1);
    await cuotaLlena(page, true);
    await responderUna(page, M, 4, false);
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(alertaGuardar(page)).toBeVisible();
    await verNumeros(page, M, 60_000, 1);
    await cuotaLlena(page, false);
    expect((await tablas(page)).sesiones).toEqual([]);
    expect(await filaCapitulo(page)).toBeUndefined();
  });

  test("modo temporal: el ciclo hasta «¡Terminaste la Unidad 1!» en la memoria (un fallo con otra historia), sin guardar nada en el dispositivo", async ({
    page,
    context,
  }) => {
    // Unidad 0, tres lecciones de la Unidad 1 y dos lecturas del capítulo: no entra en 30 s.
    test.slow();
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await simularSinGuardar(page, "sin_api");
    await page.clock.install();
    await abrirEnTemporal(page);
    await accion(page, "Empezar").click();
    await crearAqui(page, "Ana");
    await unidad0ConLaInterfaz(page);
    await unidad1HastaDedo(page);
    await abrirCapitulo(page, "actual", M);
    await expect(franja(page)).toBeVisible();
    await leerYResponder(page, M, 2);
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(main(page)).toContainText(necesitas("aventura"));
    await expect(page.getByRole("alert").filter({ hasText: NO_SE_GUARDO })).toHaveCount(0);
    await botonIntentar(page).click();
    await esperarExplicacionCapitulo(page, A);
    await leerYResponder(page, A, 4);
    await expect(tituloTerminaste(page)).toBeVisible();
    await verNumeros(page, A, 60_000, 4);
    await expect(page.getByRole("alert").filter({ hasText: NO_SE_GUARDO })).toHaveCount(0);
    await botonContinuar(page).click();
    await verUnidad1Completa(page);
    await expect(franja(page)).toBeVisible();
    const real = await almacenReal(context);
    expect(real.bases).not.toContain("lectura_datos");
    expect(real.local).toBe(0);
    expect(errores).toEqual([]);
  });
});

// ====================================================================================
// Casos borde: diseño, tema oscuro, sin conexión y CSP
// ====================================================================================

test.describe("diseño, tema oscuro, sin conexión y CSP", () => {
  for (const ancho of [320, 390]) {
    test(`a ${ancho} px: explicación, lectura, preguntas y resultado sin scroll horizontal, sin desbordes y con zonas táctiles de 44 px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: 700 });
      // El nombre de género y el título más largos: Ciencia ficción, «La planta que hablaba en colores».
      await prepararCapitulo(page, {
        cambios: { genero_preferido: "ciencia_ficcion" },
        textoId: C,
      });
      expect(await medir(page), "explicación").toMatchObject({ sx: false, chicos: [], fuera: [] });
      await empezar(page);
      await esperarTestListo(page);
      const l = await leer(page);
      expect(l.desbordados).toEqual([]);
      expect(l.partidos).toEqual([]);
      expect(l.scrollHorizontal).toBe(false);
      expect(await medir(page), "lectura").toMatchObject({ sx: false, chicos: [], fuera: [] });
      await esperarQuieto(page);
      await esperarPuntoBajoElGrupo(page, `${ancho} px`);
      await botonPausa(page).click();
      expect(await medir(page), "pausa").toMatchObject({ sx: false, chicos: [], fuera: [] });
      await botonSeguirPausa(page).click();
      await irAlUltimo(page);
      await page.clock.runFor(60_000);
      await botonTermine(page).click();
      expect(await medir(page), "preguntas").toMatchObject({ sx: false, chicos: [], fuera: [] });
      // A 320 se ve el resultado de no llegar; a 390, el fin de la Unidad 1.
      await responder(page, C, aciertosDe(ancho === 320 ? 2 : 4));
      if (ancho === 320) await expect(tituloNoLlegaste(page)).toBeVisible();
      else await expect(tituloTerminaste(page)).toBeVisible();
      expect(await medir(page), "resultado").toMatchObject({ sx: false, chicos: [], fuera: [] });
      if (ancho === 390) {
        await botonContinuar(page).click();
        await verUnidad1Completa(page);
        expect(await medir(page), "ruta completa").toMatchObject({
          sx: false,
          chicos: [],
          fuera: [],
        });
      }
    });
  }

  for (const [esquema, rojo, otro] of [
    ["light", ROJO_CLARO, ROJO_OSCURO],
    ["dark", ROJO_OSCURO, ROJO_CLARO],
  ] as const) {
    test(`tema ${esquema === "light" ? "claro" : "oscuro"}: la explicación legible, el punto con su rojo, «no llegaste» sin rojo y el fin de la unidad legible`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: esquema });
      await prepararCapitulo(page, { textoId: M });
      if (esquema === "dark")
        expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
          "rgb(17, 24, 39)",
        );
      expect(await contraste(tituloCapitulo(page)), "título").toBeGreaterThanOrEqual(4.5);
      expect(
        await contraste(
          main(page).locator("strong, b").filter({ hasText: NOMBRE.misterio }).first(),
        ),
        "género en negrita",
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        await contraste(
          main(page)
            .locator("em, i")
            .filter({ hasText: texto(M).titulo })
            .first(),
        ),
        "título en cursiva",
      ).toBeGreaterThanOrEqual(4.5);
      await empezar(page);
      await expect
        .poll(() => punto(page).evaluate((p) => getComputedStyle(p).backgroundColor))
        .toBe(rojo);
      expect(await otrosConColor(page, rojo), "otros con el rojo del punto").toEqual([]);
      expect(await otrosConColor(page, otro), "el rojo del otro tema").toEqual([]);
      expect(
        await contraste(page.getByTestId("renglon").first()),
        "texto de la lectura",
      ).toBeGreaterThanOrEqual(4.5);
      await irAlUltimo(page);
      await page.clock.runFor(60_000);
      await botonTermine(page).click();
      await responder(page, M, aciertosDe(1));
      await expect(tituloNoLlegaste(page)).toBeVisible();
      expect(await conColorEnPantalla(page, rojo), "no llegaste").toEqual([]);
      expect(
        await contraste(main(page).getByText(necesitas("aventura"))),
        "por qué no llegó",
      ).toBeGreaterThanOrEqual(4.5);
      await botonIntentar(page).click();
      await esperarExplicacionCapitulo(page, A);
      await leerYResponder(page, A, 5);
      await expect(tituloTerminaste(page)).toBeVisible();
      expect(await contraste(tituloTerminaste(page)), "fin de la unidad").toBeGreaterThanOrEqual(
        4.5,
      );
      expect(
        await contraste(main(page).getByText(FRASE_U1)),
        "la frase del fin de la unidad",
      ).toBeGreaterThanOrEqual(4.5);
      expect(await conColorEnPantalla(page, rojo), "fin de la unidad").toEqual([]);
    });
  }

  test("sin conexión (la app ya instalada): un perfil nuevo hace el test, la Unidad 0 y la Unidad 1 hasta «¡Terminaste la Unidad 1!» y todo queda guardado", async ({
    page,
    context,
    baseURL,
  }) => {
    test.setTimeout(240_000);
    const v = await vigilar(page, () => baseURL ?? "");
    // Primera carga con conexión: el service worker queda a cargo.
    await page.goto("/");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    // Desde aquí, sin conexión.
    await context.setOffline(true);
    await page.clock.install();
    await page.goto("/").catch(() => undefined);
    await page.getByRole("link", { name: "Empezar" }).click();
    await page.getByRole("radio", { name: "Gato" }).check();
    await page.getByLabel("Tu apodo").fill("Mateo");
    await page.getByRole("button", { name: "Listo" }).click();
    await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toBeVisible();
    await unidad0ConLaInterfaz(page);
    await unidad1HastaDedo(page);
    await abrirCapitulo(page, "actual", M);
    await leerYResponder(page, M, 4);
    await expect(tituloTerminaste(page)).toBeVisible();
    await expect(main(page)).toContainText(FRASE_U1);
    await verNumeros(page, M, 60_000, 4);
    await expect(alertaGuardar(page)).toHaveCount(0);
    await expect.poll(async () => (await filaCapitulo(page))?.estado).toBe("completada");
    await botonContinuar(page).click();
    await verUnidad1Completa(page);
    // Todo guardado: tras recargar (sin conexión) sigue completo.
    const t = await tablas(page);
    for (const l of ["u0-l1", "u0-l2", "u0-l3", "u1-l1", "u1-l2", "u1-l3", "u1-l4"])
      expect(
        t.progreso.find((p) => p.leccion_id === l),
        l,
      ).toMatchObject({ estado: "completada" });
    expect(t.sesiones.map((s) => s.leccion_id).sort()).toEqual(["u0-l1", "u1-l1", "u1-l4"]);
    await page.reload().catch(() => undefined);
    await verUnidad1Completa(page);
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });

  test("con las cabeceras reales (CSP): crear y hacer «Capítulo guiado» con una pausa, un fallo y el fin de la unidad, sin violaciones ni pedidos externos", async ({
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
      // Lo anterior, sembrado (ya se prueba con la interfaz en sus Bolts y arriba).
      const id = (await tablas(page)).perfiles[0]?.id as string;
      await sembrarProgreso(page, id, [
        { leccion_id: "u0-l1" },
        { leccion_id: "u0-l2", mejor_comprension: null },
        { leccion_id: "u0-l3", mejor_comprension: null },
        { leccion_id: "u1-l1" },
        { leccion_id: "u1-l2", mejor_comprension: null },
        { leccion_id: "u1-l3", mejor_comprension: null },
      ]);
      await page.goto(`${sitio.url}/`);
      await esperarRuta(page);
      await esperarNodos(page, DEDO_HECHA);
      await abrirCapitulo(page, "actual", M);
      await congelarReloj(page);
      await empezar(page);
      await esperarTestListo(page);
      await page.clock.runFor(20_000);
      await botonPausa(page).click();
      await botonSeguirPausa(page).click();
      await irAlUltimo(page);
      await page.clock.runFor(40_000);
      await botonTermine(page).click();
      await responder(page, M, aciertosDe(2));
      await expect(tituloNoLlegaste(page)).toBeVisible();
      await botonIntentar(page).click();
      await esperarExplicacionCapitulo(page, A);
      await leerYResponder(page, A, 4);
      await expect(tituloTerminaste(page)).toBeVisible();
      await verNumeros(page, A, 60_000, 4);
      await botonContinuar(page).click();
      await verUnidad1Completa(page);
      await page.waitForLoadState("networkidle");
      expect(v.errores).toEqual([]);
      expect(v.ajenas).toEqual([]);
    } finally {
      await sitio.cerrar();
    }
  });
});
