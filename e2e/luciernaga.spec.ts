// @QA Bolt 020: «Luciérnaga» (J-1.1), la nota mínima (P-08) y el ritmo parejo, en Chromium real con
// la versión compilada. Escritas antes de implementar (D-31). Nombres de interfaz fijados en
// e2e/ayudas-luciernaga.ts. Los tiempos se controlan con el reloj simulado (page.clock): con el reloj
// detenido, los toques no gastan tiempo y solo cuenta lo que se deja correr con runFor.
//
// Interpretaciones fijadas:
// - La Unidad 1 está siempre en la ruta (sus nodos bloqueados mientras la Unidad 0 no esté completa).
// - El texto de cada intento es textos[intentos mod 3], con `intentos` de la fila de progreso de la
//   lección (0 sin fila). Así, después de un fallo toca el siguiente, y una lección hecha con 1 intento
//   se reabre con el segundo texto.
// - En el modo temporal todo se guarda en la memoria: no aparece el aviso de «No pudimos guardar» y
//   la franja del modo temporal sigue a la vista.
// - En pausa, Espacio sigue (como en el test de lectura) y no avanza un grupo.
// - Con «Salir» abierto, cancelar («Seguir leyendo») deja la lectura como estaba (sin pausa si no
//   estaba en pausa).
import { expect, type Locator, type Page, test } from "@playwright/test";
import { agrupar } from "../src/motor/agrupar";
import { componerRenglones } from "../src/motor/renglones";
import type { PreferenciaLetra } from "../src/motor/tipos";
import {
  abrirDetective,
  abrirMeta,
  botonGuardarMeta,
  botonContinuar as continuarDetective,
  hacerCuestionario,
} from "./ayudas-habitos";
import { esperarListo, leer, vigilar } from "./ayudas-lector";
import {
  botonSiguiente,
  esperarIndice,
  esperarProgreso,
  esperarPuntoBajoElGrupo,
  esperarQuieto,
  grupoActual,
  otrosConColor,
  punto,
  ROJO_CLARO,
  ROJO_OSCURO,
  renglonesLegibles,
  segundoPlano,
  textoLector,
  tocarSiSeVe,
} from "./ayudas-lectura";
import {
  AYUDA,
  abrirLuciernaga,
  aciertosDe,
  alertaGuardar,
  avisoPausa,
  barraProgreso,
  botonContinuar,
  botonIntentar,
  botonPausa,
  botonSalir,
  botonSeguirPausa,
  botonTermine,
  botonVolverRuta,
  COMPLETADA,
  confirmarSalir,
  cuadroSalir,
  datosDe,
  elegidaEn,
  empezar,
  esperado,
  esperarExplicacion,
  FACTORES,
  filaLuciernaga,
  ID_LUCIERNAGA,
  irAlUltimo,
  LISTA,
  leerConRitmo,
  leerEn,
  lineaRitmo,
  main,
  mateoConUnidad0,
  NECESITAS,
  NO_LLEGASTE,
  NO_SE_GUARDO,
  nuncaVelocidadSola,
  OTRO_TEXTO,
  RITMO,
  type Ritmo,
  responder,
  responderUna,
  ritmoDebajoDeLosNumeros,
  seguirEnElCuadro,
  sesionesLuciernaga,
  tablas,
  texto,
  textoConIntentos,
  textoDe,
  tituloCompletada,
  tituloLuciernaga,
  tituloNoLlegaste,
  totalDeGrupos,
  verNumeros,
} from "./ayudas-luciernaga";
import { accion, medir, sembrarPerfiles } from "./ayudas-perfiles";
import { cuotaLlena, simularCuotaLlena } from "./ayudas-recuperacion";
import { conColorEnPantalla, congelarReloj, NOTA_DEMASIADO_RAPIDO } from "./ayudas-resultados";
import {
  AVISO_BLOQUEADA,
  avisoBloqueada,
  conUnidad1,
  esperarRuta,
  FRANJA_UNIDAD_1_VIEJA,
  franjaUnidad2,
  idSembrado,
  nodo,
  nodosEnOrden,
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
import {
  esperarExplicacion as esperarExplicacionTest,
  esperarTestListo,
  irAlPunto,
  leerTestEn,
  navegarDentro,
  responderTest,
} from "./ayudas-test-lectura";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

const U0_HECHA = ["Test de lectura, hecha", "Detective de hábitos, hecha", "Mi meta, hecha"];
/** Unidad 0 hecha y Luciérnaga actual. */
const LUCIERNAGA_ACTUAL = conUnidad1(U0_HECHA);
/** Unidad 0 y Luciérnaga hechas: «Encuentra tu renglón» es la actual. */
const LUCIERNAGA_HECHA = [
  ...U0_HECHA,
  "Luciérnaga, hecha",
  "Encuentra tu renglón, actual",
  "Dedo y lápiz, bloqueada",
  "Capítulo guiado, bloqueada",
];

const P1 = LISTA[0] as string;
const P2 = LISTA[1] as string;
const P3 = LISTA[2] as string;

/** Texto técnico que nunca debe verse. */
const TECNICO =
  /undefined|null|NaN|Infinity|Error:|DOMException|QuotaExceeded|IndexedDB|IDB|Dexie|cuota_llena|en_curso|lectura_guiada|practica-\d|\[object/;

async function esperarNodos(page: Page, esperadoNodos: string[]) {
  await expect.poll(() => nodosEnOrden(page)).toEqual(esperadoNodos);
}

/** Reloj instalado, Mateo con la Unidad 0 hecha y la explicación de Luciérnaga abierta y detenida. */
async function prepararLuciernaga(
  page: Page,
  extra: Parameters<typeof mateoConUnidad0>[1] = [],
  cambios?: Record<string, unknown>,
) {
  await page.clock.install();
  await mateoConUnidad0(page, extra, cambios);
  await abrirLuciernaga(page);
  await congelarReloj(page);
}

/** Coeficiente de variación (desviación poblacional): la referencia de la prueba. */
function cv(xs: number[]): number {
  const m = xs.reduce((s, x) => s + x, 0) / xs.length;
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length) / m;
}

/** La clase de ritmo que deberían dar esos factores para ese texto (sin el grupo 0). */
function ritmoDeReferencia(textoId: string, factor: (i: number) => number, msPorPeso = 300): Ritmo {
  const d = datosDe(textoId);
  const normalizados: number[] = [];
  d.pesos.forEach((p, i) => {
    if (i === 0 || p <= 0) return;
    normalizados.push(Math.max(1, Math.round(msPorPeso * p * factor(i))) / p);
  });
  const c = cv(normalizados);
  return c <= 0.35 ? "parejo" : c <= 0.6 ? "algo_irregular" : "irregular";
}

/** Contraste entre el color del texto y el fondo que tiene detrás (WCAG). */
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
    const color = rgba(getComputedStyle(el).color);
    const lum = (c: number[]) => {
      const [r, g, b] = c.slice(0, 3).map((x) => {
        const s = x / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
    };
    const [a, b] = [lum(color), lum(fondo)].sort((x, y) => y - x);
    return ((a ?? 0) + 0.05) / ((b ?? 0) + 0.05);
  });
}

/**
 * Desde «¡Perfil creado!», hace la Unidad 0 completa con la interfaz (test, detective y meta) y
 * termina en la ruta con Luciérnaga como actual. Necesita el reloj simulado instalado.
 */
async function unidad0ConLaInterfaz(page: Page) {
  await irAlPunto(page).click();
  await esperarExplicacionTest(page);
  await leerTestEn(page, 74_000);
  await responderTest(page, [true, true, true, false, true]);
  await accion(page, "Continuar").click();
  await esperarRuta(page);
  await abrirDetective(page);
  await hacerCuestionario(page, [1, 1, 1, 1, 1, 1, 1, 1, 1]);
  await continuarDetective(page).click();
  await esperarRuta(page);
  await abrirMeta(page);
  await botonGuardarMeta(page).click();
  await esperarRuta(page);
  await esperarNodos(page, LUCIERNAGA_ACTUAL);
}

test.describe("Historia 1: la ruta con la Unidad 1", () => {
  test("con la Unidad 0 completa: la Unidad 1 con sus 4 lecciones, Luciérnaga actual y la franja de la Unidad 2", async ({
    page,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    await mateoConUnidad0(page);
    await esperarNodos(page, LUCIERNAGA_ACTUAL);
    await expect(tituloUnidad1(page)).toBeVisible();
    await expect(nodo(page, "Luciérnaga", "actual")).toBeVisible();
    for (const t of ["Encuentra tu renglón", "Dedo y lápiz", "Capítulo guiado"] as const)
      await expect(nodo(page, t, "bloqueada")).toBeVisible();
    await expect(franjaUnidad2(page)).toBeVisible();
    await expect(page.getByText(FRANJA_UNIDAD_1_VIEJA)).toHaveCount(0);
    // Una sola actual en toda la ruta, y Safy la acompaña.
    await expect(page.getByRole("button", { name: /, actual$/ })).toHaveCount(1);
    await expect(page.getByTestId("safy").first()).toBeVisible();
    // Tocar una bloqueada de la Unidad 1 muestra el aviso amable y no abre nada.
    await nodo(page, "Encuentra tu renglón", "bloqueada").click();
    await expect(avisoBloqueada(page)).toContainText(AVISO_BLOQUEADA);
    await expect(page).toHaveURL(/\/inicio$/);
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });

  test("sin la Unidad 0 completa, Luciérnaga está bloqueada y su dirección vuelve a la ruta, sin guardar nada", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await sembrarProgreso(page, idSembrado("Mateo", 0), [
      { leccion_id: "u0-l1" },
      { leccion_id: "u0-l2" },
    ]);
    await page.goto("/");
    await esperarRuta(page);
    await esperarNodos(
      page,
      conUnidad1(["Test de lectura, hecha", "Detective de hábitos, hecha", "Mi meta, actual"]),
    );
    await nodo(page, "Luciérnaga", "bloqueada").click();
    await expect(avisoBloqueada(page)).toBeVisible();
    await expect(page).toHaveURL(/\/inicio$/);
    // Dentro de la app ya abierta, sin recargar.
    await navegarDentro(page, "/leccion/u1-l1");
    await esperarRuta(page);
    await expect(tituloLuciernaga(page)).toHaveCount(0);
    // Y escribiendo la dirección (reglas de entrada): también a la ruta.
    await page.goto("/leccion/u1-l1");
    await esperarRuta(page);
    const t = await tablas(page);
    expect(t.sesiones).toEqual([]);
    expect(t.progreso.find((p) => p.leccion_id === ID_LUCIERNAGA)).toBeUndefined();
  });

  // Bolt 021: «Encuentra tu renglón» y «Dedo y lápiz» ya abren su explicación (se sale con «Salir» y
  // su confirmación; ver e2e/renglon-y-papel.spec.ts). Bolt 022: «Capítulo guiado» también (ver
  // e2e/capitulo-guiado.spec.ts); ninguna lección de la Unidad 1 muestra ya «En preparación».
  test("«Encuentra tu renglón», «Dedo y lápiz» y «Capítulo guiado» abren su explicación; todas vuelven a la ruta", async ({
    page,
  }) => {
    await mateoConUnidad0(page, [
      { leccion_id: "u1-l1" },
      { leccion_id: "u1-l2" },
      { leccion_id: "u1-l3" },
    ]);
    await esperarNodos(page, [
      ...U0_HECHA,
      "Luciérnaga, hecha",
      "Encuentra tu renglón, hecha",
      "Dedo y lápiz, hecha",
      "Capítulo guiado, actual",
    ]);
    for (const [titulo, estado, id] of [
      ["Encuentra tu renglón", "hecha", "u1-l2"],
      ["Dedo y lápiz", "hecha", "u1-l3"],
      ["Capítulo guiado", "actual", "u1-l4"],
    ] as const) {
      await nodo(page, titulo, estado).click();
      await expect(page).toHaveURL(new RegExp(`/leccion/${id}$`));
      await expect(
        page.getByRole("heading", { level: 2, name: titulo, exact: true }),
      ).toBeVisible();
      await expect(page.getByText("En preparación")).toHaveCount(0);
      // «Capítulo guiado» usa el esquema de Luciérnaga («Empezar a leer»); las otras, «Empezar».
      await expect(
        page.getByRole("button", {
          name: id === "u1-l4" ? "Empezar a leer" : "Empezar",
          exact: true,
        }),
      ).toBeVisible();
      await botonSalir(page).click();
      await confirmarSalir(page).click();
      await esperarRuta(page);
    }
  });
});

test.describe("Historia 1: la explicación", () => {
  test("título con el foco, Safy, «Toca Siguiente» y el texto que vas a leer; sin velocidad; «Empezar a leer» y «Salir»", async ({
    page,
  }) => {
    await mateoConUnidad0(page);
    await abrirLuciernaga(page, "actual", P1);
    await expect(tituloLuciernaga(page)).toBeFocused();
    await expect(main(page).getByTestId("safy").first()).toBeVisible();
    await expect(main(page)).toContainText(/Toca\s*Siguiente/);
    await expect(main(page)).toContainText(texto(P1).titulo);
    await expect(botonSalir(page)).toBeVisible();
    const t = await textoDe(page);
    expect(t).not.toMatch(/\bPPM\b|palabras por minuto/i);
    expect(t).not.toMatch(TECNICO);
    // Todavía no se ve el texto.
    await expect(page.getByTestId("texto-lector")).toHaveCount(0);
    await expect(punto(page)).toHaveCount(0);
  });

  test("«Salir» pide confirmación: «Seguir leyendo» se queda; «Salir» vuelve a la ruta sin guardar nada", async ({
    page,
  }) => {
    await mateoConUnidad0(page);
    await abrirLuciernaga(page);
    await botonSalir(page).click();
    await expect(cuadroSalir(page)).toBeVisible();
    await expect(cuadroSalir(page)).toContainText("¿Salir?");
    await seguirEnElCuadro(page).click();
    await expect(cuadroSalir(page)).toHaveCount(0);
    await esperarExplicacion(page);
    await botonSalir(page).click();
    await confirmarSalir(page).click();
    await esperarRuta(page);
    await esperarNodos(page, LUCIERNAGA_ACTUAL);
    const t = await tablas(page);
    expect(t.sesiones).toEqual([]);
    expect(t.respuestas).toEqual([]);
    expect(await filaLuciernaga(page)).toBeUndefined();
  });
});

test.describe("Historia 1: la lectura con el punto rojo", () => {
  test("renglones fijos con Literata, grupos de salto 2, el punto bajo el primer grupo, la barra de progreso y sin cronómetro", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await prepararLuciernaga(page);
    await empezar(page);
    await esperarTestListo(page);
    const d = datosDe(P1);
    const l = await leer(page);
    expect(l.grupos).toEqual(d.grupos);
    expect(l.renglones).toEqual(
      componerRenglones(agrupar(d.texto.parrafos, 2), 2, "normal").map((r) => r.texto),
    );
    expect(l.familia).toMatch(/Literata/);
    expect(l.desbordados).toEqual([]);
    expect(l.partidos).toEqual([]);
    expect(l.scrollHorizontal).toBe(false);
    // El título del texto, arriba del texto.
    const titulo = main(page).getByText(d.texto.titulo, { exact: true }).first();
    await expect(titulo).toBeVisible();
    expect(
      await titulo.evaluate((t) => {
        const lector = document.querySelector('[data-testid="texto-lector"]');
        return !!lector && !!(t.compareDocumentPosition(lector) & Node.DOCUMENT_POSITION_FOLLOWING);
      }),
    ).toBe(true);
    // El punto, bajo el primer grupo (y oculto al lector de pantalla).
    const a = await grupoActual(page);
    expect(a).toMatchObject({ indice: 0, marcados: 1, total: d.grupos.length });
    await expect(punto(page)).toHaveAttribute("aria-hidden", "true");
    await esperarQuieto(page);
    await esperarPuntoBajoElGrupo(page, "primer grupo");
    // La barra con su nombre y el avance.
    await expect(barraProgreso(page)).toBeVisible();
    await esperarProgreso(page, 0, d.grupos.length);
    // Los botones: «Salir», «Pausa» y «Siguiente»; sin «Atrás» ni «Terminé» todavía.
    await expect(botonSalir(page)).toBeVisible();
    await expect(botonPausa(page)).toBeVisible();
    await expect(botonSiguiente(page)).toBeVisible();
    await expect(page.getByRole("button", { name: "Atrás", exact: true })).toHaveCount(0);
    await expect(botonTermine(page)).toHaveCount(0);
    // Sin cronómetro: nada cambia mientras corre el reloj y no hay tiempos ni velocidades.
    const antes = await page.locator("body").innerText();
    await page.clock.runFor(65_000);
    const despues = await page.locator("body").innerText();
    expect(despues).toBe(antes);
    // Tiempos y velocidades se buscan en la interfaz, no en el texto que se lee (practica-1 dice
    // «contar los segundos»).
    const lectura = await textoLector(page).innerText();
    expect(despues).toContain(lectura);
    const interfaz = despues.replace(lectura, "");
    expect(interfaz).not.toMatch(/\b\d{1,2}:\d{2}\b/);
    expect(interfaz).not.toMatch(/segundos|PPM|palabras por minuto/i);
    await expect(page.getByRole("timer")).toHaveCount(0);
  });

  for (const letra of ["pequena", "grande"] as PreferenciaLetra[]) {
    test(`los renglones son los del tamaño de letra del perfil (${letra})`, async ({ page }) => {
      await prepararLuciernaga(page, [], { tamano_letra: letra });
      await empezar(page);
      await esperarTestListo(page);
      const d = datosDe(P1);
      const l = await leer(page);
      expect(l.renglones).toEqual(
        componerRenglones(agrupar(d.texto.parrafos, 2), 2, letra).map((r) => r.texto),
      );
      expect(l.partidos).toEqual([]);
      expect(l.desbordados).toEqual([]);
    });
  }

  test("avanzan «Siguiente», Espacio, la flecha derecha y tocar el texto (uno por vez); la flecha izquierda no retrocede", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await prepararLuciernaga(page);
    await empezar(page);
    const N = await totalDeGrupos(page);

    await botonSiguiente(page).click();
    await esperarIndice(page, 1);
    await esperarProgreso(page, 1, N);
    // Espacio con el foco en «Siguiente»: un solo grupo.
    await botonSiguiente(page).focus();
    await page.keyboard.press("Space");
    await esperarIndice(page, 2);
    // Sin foco en un control.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Space");
    await esperarIndice(page, 3);
    await page.keyboard.press("ArrowRight");
    await esperarIndice(page, 4);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await esperarIndice(page, 4);
    // Tocar el texto avanza un grupo, aunque se toque uno lejano.
    await page.getByTestId("texto-lector").click();
    await esperarIndice(page, 5);
    await page.getByTestId("texto-lector").getByTestId("grupo").nth(20).click();
    await esperarIndice(page, 6);
    await esperarProgreso(page, 6, N);
    expect((await grupoActual(page)).texto).toBe(datosDe(P1).grupos[6]);
    await esperarQuieto(page);
    await esperarPuntoBajoElGrupo(page, "grupo 7");

    // En el último grupo «Siguiente» se llama «Terminé».
    await irAlUltimo(page);
    await expect(botonSiguiente(page)).toHaveCount(0);
    await esperarProgreso(page, N - 1, N);
    // La flecha derecha en el último grupo lleva al mini test; el texto sale de la página.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("ArrowRight");
    await expect(page.getByText("Pregunta 1 de 5", { exact: true })).toBeVisible();
    await expect(page.getByTestId("texto-lector")).toHaveCount(0);
    await expect(page.getByTestId("renglon")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Siguiente", exact: true })).toHaveCount(0);
  });

  test("redimensionar o girar en medio de la lectura: mismo grupo, el punto bajo él y sin renglones desbordados", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await prepararLuciernaga(page);
    await empezar(page);
    await esperarTestListo(page);
    for (let i = 0; i < 12; i++) await botonSiguiente(page).click();
    await esperarIndice(page, 12);
    const grupo12 = datosDe(P1).grupos[12];
    for (const [ancho, alto] of [
      [320, 640],
      [800, 390],
      [390, 800],
    ] as const) {
      await page.setViewportSize({ width: ancho, height: alto });
      await esperarListo(page);
      await expect
        .poll(async () => (await leer(page)).desbordados, { message: `${ancho}x${alto}` })
        .toEqual([]);
      const a = await grupoActual(page);
      expect(a.texto, `${ancho}x${alto}`).toBe(grupo12);
      expect(a.marcados, `${ancho}x${alto}`).toBe(1);
      await esperarQuieto(page);
      await esperarPuntoBajoElGrupo(page, `${ancho}x${alto}`);
    }
    await botonSiguiente(page).click();
    await esperarIndice(page, 13);
  });
});

test.describe("Historia 1: pausa, segundo plano y «Salir» (el tiempo no corre)", () => {
  test("«Pausa» tapa el texto, avisa «Lectura en pausa» y bloquea el avance; «Seguir leyendo» y Espacio siguen en el mismo grupo; solo cuenta la lectura activa", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await prepararLuciernaga(page);
    await empezar(page);
    await page.clock.runFor(10_000); // cuenta
    await botonSiguiente(page).click();
    await esperarIndice(page, 1);

    await botonPausa(page).click();
    await expect(avisoPausa(page)).toBeVisible();
    await expect(botonSeguirPausa(page)).toBeVisible();
    await expect.poll(() => renglonesLegibles(page)).toEqual([]);
    await page.clock.runFor(30_000); // en pausa: no cuenta
    // Nada avanza en pausa.
    await tocarSiSeVe(botonSiguiente(page));
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("ArrowRight");
    await expect(avisoPausa(page)).toBeVisible();
    await esperarIndice(page, 1);

    await botonSeguirPausa(page).click();
    await expect(avisoPausa(page)).toHaveCount(0);
    await esperarIndice(page, 1);
    expect((await renglonesLegibles(page)).length).toBeGreaterThan(0);
    await page.clock.runFor(5_000); // cuenta

    // Espacio en pausa sigue (y no avanza).
    await botonPausa(page).click();
    await expect(avisoPausa(page)).toBeVisible();
    await page.clock.runFor(20_000); // no cuenta
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Space");
    await expect(avisoPausa(page)).toHaveCount(0);
    await esperarIndice(page, 1);

    await irAlUltimo(page);
    await page.clock.runFor(45_000); // cuenta
    await botonTermine(page).click();
    await responder(page, P1, aciertosDe(4));
    await verNumeros(page, P1, 60_000, 4);
  });

  test("pasar a segundo plano pausa, el tiempo no corre y al volver sigue en pausa hasta «Seguir leyendo»", async ({
    page,
  }) => {
    await prepararLuciernaga(page);
    await empezar(page);
    await page.clock.runFor(20_000);
    await segundoPlano(page, true);
    await page.clock.runFor(120_000); // en otra app: no cuenta
    await segundoPlano(page, false);
    await expect(avisoPausa(page)).toBeVisible();
    expect(await renglonesLegibles(page)).toEqual([]);
    await botonSeguirPausa(page).click();
    await expect(avisoPausa(page)).toHaveCount(0);
    await irAlUltimo(page);
    await page.clock.runFor(40_000);
    await botonTermine(page).click();
    await responder(page, P1, aciertosDe(5));
    await verNumeros(page, P1, 60_000, 5);
  });

  test("«Salir» durante la lectura: con el cuadro abierto el tiempo no corre; «Seguir leyendo» deja todo como estaba", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await prepararLuciernaga(page);
    await empezar(page);
    await page.clock.runFor(20_000); // cuenta
    for (let i = 0; i < 3; i++) await botonSiguiente(page).click();
    await esperarIndice(page, 3);
    await botonSalir(page).click();
    await expect(cuadroSalir(page)).toBeVisible();
    await expect(cuadroSalir(page)).toContainText("¿Salir?");
    await page.clock.runFor(40_000); // no cuenta
    await seguirEnElCuadro(page).click();
    await expect(cuadroSalir(page)).toHaveCount(0);
    await esperarIndice(page, 3);
    await expect(avisoPausa(page)).toHaveCount(0);
    expect((await renglonesLegibles(page)).length).toBeGreaterThan(0);
    await irAlUltimo(page);
    await page.clock.runFor(40_000); // cuenta
    await botonTermine(page).click();
    await responder(page, P1, aciertosDe(3));
    await verNumeros(page, P1, 60_000, 3);
  });

  test("«Salir» y confirmar en medio de la lectura vuelve a la ruta sin guardar; al entrar otra vez empieza desde la explicación con el mismo texto", async ({
    page,
  }) => {
    await prepararLuciernaga(page);
    await empezar(page);
    await page.clock.runFor(10_000);
    for (let i = 0; i < 5; i++) await botonSiguiente(page).click();
    await botonSalir(page).click();
    await confirmarSalir(page).click();
    await esperarRuta(page);
    await esperarNodos(page, LUCIERNAGA_ACTUAL);
    const t = await tablas(page);
    expect(t.sesiones).toEqual([]);
    expect(await filaLuciernaga(page)).toBeUndefined();
    await abrirLuciernaga(page, "actual", P1);
    await empezar(page);
    expect((await grupoActual(page)).indice).toBe(0);
  });
});

test.describe("Historia 1 y 2: aprobar con la nota mínima y ver el ritmo", () => {
  test("flujo aprobado (4 de 5, ritmo parejo): «¡Lección completada!», los números, «Tu ritmo fue parejo.» debajo, todo guardado y la siguiente abierta", async ({
    page,
  }) => {
    await prepararLuciernaga(page);
    await nuncaVelocidadSola(page, "explicación");
    expect(ritmoDeReferencia(P1, FACTORES.parejo), "control de la prueba").toBe("parejo");
    const ms = await leerConRitmo(page, P1, FACTORES.parejo);
    await nuncaVelocidadSola(page, "preguntas");
    await responder(page, P1, aciertosDe(4));
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(tituloCompletada(page)).toBeFocused();
    await verNumeros(page, P1, ms, 4);
    await nuncaVelocidadSola(page, "resultado");
    await expect(lineaRitmo(page)).toContainText(RITMO.parejo);
    await expect(main(page)).not.toContainText(RITMO.irregular);
    await expect(main(page)).not.toContainText(RITMO.algo_irregular);
    expect(await ritmoDebajoDeLosNumeros(page), "el ritmo va debajo de los números").toBe(true);
    await expect(main(page)).not.toContainText(NO_LLEGASTE);
    await expect(main(page)).not.toContainText(AYUDA);
    await expect(botonIntentar(page)).toHaveCount(0);
    expect(await textoDe(page)).not.toMatch(TECNICO);

    // En una transacción: la sesión, sus 5 respuestas y la lección completada.
    const r = esperado(P1, ms, 4);
    const d = datosDe(P1);
    await expect.poll(async () => (await sesionesLuciernaga(page)).length).toBe(1);
    const t = await tablas(page);
    const perfilId = t.perfiles[0]?.id as string;
    const s = (await sesionesLuciernaga(page))[0] as Record<string, unknown>;
    expect(s).toMatchObject({
      perfil_id: perfilId,
      texto_id: P1,
      leccion_id: ID_LUCIERNAGA,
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
    expect(Math.abs((s.ppm as number) - (r.ppm as number))).toBeLessThanOrEqual(0.5);
    expect(Math.abs((s.ppm_efectiva as number) - (r.ppmEfectiva as number))).toBeLessThanOrEqual(
      0.5,
    );
    expect(typeof s.palabras_por_grupo_media).toBe("number");
    expect(Number.isFinite(s.palabras_por_grupo_media)).toBe(true);
    expect(s.palabras_por_grupo_media as number).toBeCloseTo(d.palabras / d.grupos.length, 1);
    const respuestas = t.respuestas.filter((x) => x.sesion_id === s.id);
    expect(respuestas).toHaveLength(5);
    const porPregunta = new Map(respuestas.map((x) => [x.pregunta_id, x]));
    texto(P1).preguntas.forEach((p, i) => {
      expect(porPregunta.get(p.id), p.id).toMatchObject({
        opcion_elegida: elegidaEn(P1, i, i < 4),
        correcta: i < 4,
      });
    });
    expect(await filaLuciernaga(page)).toMatchObject({
      perfil_id: perfilId,
      estado: "completada",
      mejor_comprension: 80,
      intentos: 1,
    });
    const dia = await page.evaluate((iso) => {
      const f = new Date(iso);
      const dos = (n: number) => String(n).padStart(2, "0");
      return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
    }, s.creado_en as string);
    expect(t.perfiles[0]).toMatchObject({ ultima_actividad: dia });

    // «Continuar» vuelve a la ruta con «Encuentra tu renglón» abierta.
    await botonContinuar(page).click();
    await esperarRuta(page);
    await esperarNodos(page, LUCIERNAGA_HECHA);
  });

  for (const ritmo of ["algo_irregular", "irregular"] as const) {
    test(`a tirones (${ritmo}): «${RITMO[ritmo]}» debajo de los números`, async ({ page }) => {
      await prepararLuciernaga(page);
      expect(ritmoDeReferencia(P1, FACTORES[ritmo]), "control de la prueba").toBe(ritmo);
      const ms = await leerConRitmo(page, P1, FACTORES[ritmo]);
      await responder(page, P1, aciertosDe(5));
      await expect(tituloCompletada(page)).toBeVisible();
      await verNumeros(page, P1, ms, 5);
      await expect(lineaRitmo(page)).toContainText(RITMO[ritmo]);
      for (const otro of Object.keys(RITMO) as Ritmo[])
        if (otro !== ritmo) await expect(main(page)).not.toContainText(RITMO[otro]);
      expect(await ritmoDebajoDeLosNumeros(page)).toBe(true);
      // Las palabras, sin porcentajes ni números del ritmo.
      expect(await lineaRitmo(page).innerText()).not.toMatch(/\d|%/);
    });
  }

  test("sin intervalos suficientes (todos los toques de golpe) no se muestra la línea del ritmo", async ({
    page,
  }) => {
    await prepararLuciernaga(page);
    await leerEn(page, 60_000);
    await responder(page, P1, aciertosDe(4));
    await expect(tituloCompletada(page)).toBeVisible();
    await verNumeros(page, P1, 60_000, 4);
    await expect(lineaRitmo(page)).toHaveCount(0);
  });

  test("en el borde: 3 de 5 en una lectura fiable completa la lección", async ({ page }) => {
    await prepararLuciernaga(page);
    await leerEn(page, 60_000);
    await responder(page, P1, aciertosDe(3));
    await expect(tituloCompletada(page)).toBeVisible();
    await verNumeros(page, P1, 60_000, 3);
    await expect.poll(async () => (await filaLuciernaga(page))?.estado).toBe("completada");
    expect(await filaLuciernaga(page)).toMatchObject({ mejor_comprension: 60, intentos: 1 });
  });
});

test.describe("Historia 1: no llegar a la nota mínima", () => {
  test("2 de 5: «Esta vez no llegaste» con el porqué, se guarda en curso y «Intentar otra vez» trae otro texto; al segundo fallo, la ayuda; con el tercer texto aprueba y el cuarto intento vuelve al primero", async ({
    page,
  }) => {
    await prepararLuciernaga(page);
    await esperarExplicacion(page, P1);

    // Intento 1: practica-1, 2 de 5.
    await leerEn(page, 60_000);
    await responder(page, P1, aciertosDe(2));
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(tituloNoLlegaste(page)).toBeFocused();
    await expect(main(page)).toContainText(NECESITAS);
    await expect(main(page)).not.toContainText(AYUDA);
    await expect(main(page)).not.toContainText(COMPLETADA);
    await verNumeros(page, P1, 60_000, 2);
    await nuncaVelocidadSola(page, "no llegaste");
    await expect(botonIntentar(page)).toBeVisible();
    await expect(botonVolverRuta(page)).toBeVisible();
    await expect(botonContinuar(page)).toHaveCount(0);
    expect(await textoDe(page)).not.toMatch(TECNICO);
    await expect.poll(async () => (await sesionesLuciernaga(page)).length).toBe(1);
    expect((await sesionesLuciernaga(page))[0]).toMatchObject({
      texto_id: P1,
      comprension_pct: 40,
      fiable: true,
      con_guia: true,
    });
    expect((await tablas(page)).respuestas).toHaveLength(5);
    expect(await filaLuciernaga(page)).toMatchObject({
      estado: "en_curso",
      intentos: 1,
      mejor_comprension: 40,
      completada_en: null,
    });

    // Intento 2: otro texto (practica-2), 1 de 5 -> además, la ayuda.
    await botonIntentar(page).click();
    await esperarExplicacion(page, P2);
    await expect(tituloLuciernaga(page)).toBeFocused();
    await expect(main(page)).not.toContainText(texto(P1).titulo);
    await leerEn(page, 60_000);
    await responder(page, P2, aciertosDe(1));
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(main(page)).toContainText(NECESITAS);
    await expect(main(page)).toContainText(AYUDA);
    await expect.poll(async () => (await sesionesLuciernaga(page)).length).toBe(2);
    expect((await sesionesLuciernaga(page)).map((s) => s.texto_id)).toEqual([P1, P2]);
    expect(await filaLuciernaga(page)).toMatchObject({
      estado: "en_curso",
      intentos: 2,
      mejor_comprension: 40,
    });

    // Intento 3: practica-3, 5 de 5 -> completada.
    await botonIntentar(page).click();
    await esperarExplicacion(page, P3);
    await leerEn(page, 60_000);
    await responder(page, P3, aciertosDe(5));
    await expect(tituloCompletada(page)).toBeVisible();
    await expect(main(page)).not.toContainText(AYUDA);
    await expect.poll(async () => (await filaLuciernaga(page))?.estado).toBe("completada");
    expect(await filaLuciernaga(page)).toMatchObject({ intentos: 3, mejor_comprension: 100 });
    expect((await sesionesLuciernaga(page)).map((s) => s.texto_id)).toEqual([P1, P2, P3]);
    await botonContinuar(page).click();
    await esperarRuta(page);
    await esperarNodos(page, LUCIERNAGA_HECHA);

    // La lección hecha se puede volver a abrir: el cuarto intento repite el primer texto.
    await abrirLuciernaga(page, "hecha", P1);
  });

  test("«Volver a la ruta» tras un fallo: Luciérnaga sigue como actual y al volver (también tras recargar) toca el texto siguiente", async ({
    page,
  }) => {
    await prepararLuciernaga(page);
    await leerEn(page, 60_000);
    await responder(page, P1, aciertosDe(0));
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await botonVolverRuta(page).click();
    await esperarRuta(page);
    await esperarNodos(page, LUCIERNAGA_ACTUAL);
    await abrirLuciernaga(page, "actual", P2);
    await page.reload();
    await esperarRuta(page);
    await abrirLuciernaga(page, "actual", P2);
  });

  test("leído demasiado rápido con 5 de 5 (no fiable): no completa, dice por qué y ofrece otro texto", async ({
    page,
  }) => {
    await prepararLuciernaga(page);
    await leerEn(page, 3_000); // más de 1500 PPM
    await responder(page, P1, aciertosDe(5));
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(main(page)).toContainText(NOTA_DEMASIADO_RAPIDO);
    await expect(main(page)).toContainText(OTRO_TEXTO);
    await expect(main(page)).not.toContainText(NECESITAS);
    await expect(main(page)).toContainText(/Comprensión\s*5\s*de\s*5/);
    await expect.poll(async () => (await sesionesLuciernaga(page)).length).toBe(1);
    expect((await sesionesLuciernaga(page))[0]).toMatchObject({
      fiable: false,
      comprension_pct: 100,
    });
    expect(await filaLuciernaga(page)).toMatchObject({ estado: "en_curso", intentos: 1 });
    await botonIntentar(page).click();
    await esperarExplicacion(page, P2);
  });

  test("con un intento fallido ya guardado, el primer fallo de hoy ya muestra la ayuda (son dos)", async ({
    page,
  }) => {
    await prepararLuciernaga(page, [
      {
        leccion_id: ID_LUCIERNAGA,
        estado: "en_curso",
        intentos: 1,
        mejor_comprension: 40,
        completada_en: null,
      },
    ]);
    await esperarExplicacion(page, textoConIntentos(1).id);
    await leerEn(page, 60_000);
    await responder(page, P2, aciertosDe(2));
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(main(page)).toContainText(AYUDA);
  });

  test("la lección hecha se repite con menos de 3 de 5 y sigue hecha: el completado nunca se pierde", async ({
    page,
  }) => {
    const CUANDO = "2026-12-31T10:00:00.000Z";
    await page.clock.install();
    await mateoConUnidad0(page, [
      { leccion_id: ID_LUCIERNAGA, mejor_comprension: 80, intentos: 1, completada_en: CUANDO },
    ]);
    await esperarNodos(page, LUCIERNAGA_HECHA);
    await abrirLuciernaga(page, "hecha", textoConIntentos(1).id);
    await congelarReloj(page);
    await leerEn(page, 60_000);
    await responder(page, P2, aciertosDe(1));
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect.poll(async () => (await sesionesLuciernaga(page)).length).toBe(1);
    expect(await filaLuciernaga(page)).toMatchObject({
      estado: "completada",
      intentos: 2,
      mejor_comprension: 80,
      completada_en: CUANDO,
    });
    await botonVolverRuta(page).click();
    await esperarRuta(page);
    await esperarNodos(page, LUCIERNAGA_HECHA);
  });
});

test.describe("Historia 1: falla al guardar y modo temporal", () => {
  test("si guardar falla (sin espacio) al aprobar: aviso claro, el resultado igual se ve y la lección sigue pendiente", async ({
    page,
  }) => {
    await simularCuotaLlena(page);
    await prepararLuciernaga(page);
    await leerEn(page, 60_000);
    for (let i = 0; i < 4; i++) await responderUna(page, P1, i, true);
    await cuotaLlena(page, true);
    await responderUna(page, P1, 4, false);
    await expect(tituloCompletada(page).or(tituloNoLlegaste(page))).toBeVisible();
    await expect(alertaGuardar(page)).toBeVisible();
    expect(await alertaGuardar(page).innerText()).not.toMatch(TECNICO);
    await verNumeros(page, P1, 60_000, 4);
    await cuotaLlena(page, false);
    const t = await tablas(page);
    expect(t.sesiones).toEqual([]);
    expect(t.respuestas).toEqual([]);
    expect(await filaLuciernaga(page)).toBeUndefined();
    // Nada se borra: la Unidad 0 sigue hecha y Luciérnaga, actual.
    await botonContinuar(page).or(botonVolverRuta(page)).first().click();
    await esperarRuta(page);
    await esperarNodos(page, LUCIERNAGA_ACTUAL);
  });

  test("si guardar falla al no llegar: aviso claro y el resultado («Esta vez no llegaste») igual se ve", async ({
    page,
  }) => {
    await simularCuotaLlena(page);
    await prepararLuciernaga(page);
    await leerEn(page, 60_000);
    for (let i = 0; i < 4; i++) await responderUna(page, P1, i, i < 1);
    await cuotaLlena(page, true);
    await responderUna(page, P1, 4, false);
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(alertaGuardar(page)).toBeVisible();
    await verNumeros(page, P1, 60_000, 1);
    await cuotaLlena(page, false);
    expect((await tablas(page)).sesiones).toEqual([]);
    expect(await filaLuciernaga(page)).toBeUndefined();
  });

  test("modo temporal: Unidad 0 y Luciérnaga en la memoria (un fallo con otro texto y luego aprobada), sin guardar nada en el dispositivo", async ({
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
    await unidad0ConLaInterfaz(page);
    await abrirLuciernaga(page, "actual", P1);
    await expect(franja(page)).toBeVisible();
    await leerEn(page, 60_000);
    await responder(page, P1, aciertosDe(2));
    await expect(tituloNoLlegaste(page)).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: NO_SE_GUARDO })).toHaveCount(0);
    await botonIntentar(page).click();
    await esperarExplicacion(page, P2);
    await leerEn(page, 60_000);
    await responder(page, P2, aciertosDe(4));
    await expect(tituloCompletada(page)).toBeVisible();
    await verNumeros(page, P2, 60_000, 4);
    await expect(page.getByRole("alert").filter({ hasText: NO_SE_GUARDO })).toHaveCount(0);
    await botonContinuar(page).click();
    await esperarRuta(page);
    await esperarNodos(page, LUCIERNAGA_HECHA);
    const real = await almacenReal(context);
    expect(real.bases).not.toContain("lectura_datos");
    expect(real.local).toBe(0);
    expect(errores).toEqual([]);
  });
});

test.describe("diseño, tema oscuro, sin conexión y CSP", () => {
  for (const ancho of [320, 390]) {
    test(`a ${ancho} px: explicación, lectura, preguntas y resultado sin scroll horizontal, sin desbordes y con zonas táctiles de 44 px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: 700 });
      await prepararLuciernaga(page);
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
      // A 320 se ve el resultado de no llegar; a 390, el aprobado.
      await responder(page, P1, aciertosDe(ancho === 320 ? 2 : 4));
      expect(await medir(page), "resultado").toMatchObject({ sx: false, chicos: [], fuera: [] });
    });
  }

  for (const [esquema, rojo, otro] of [
    ["light", ROJO_CLARO, ROJO_OSCURO],
    ["dark", ROJO_OSCURO, ROJO_CLARO],
  ] as const) {
    test(`tema ${esquema === "light" ? "claro" : "oscuro"}: el punto con su rojo y nadie más lo usa; el resultado de no llegar sin rojo y legible`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: esquema });
      await prepararLuciernaga(page);
      if (esquema === "dark")
        expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
          "rgb(17, 24, 39)",
        );
      expect(await contraste(tituloLuciernaga(page)), "título").toBeGreaterThanOrEqual(4.5);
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
      await responder(page, P1, aciertosDe(1));
      await expect(tituloNoLlegaste(page)).toBeVisible();
      // Sin castigo: el «no llegaste» no usa el rojo del punto.
      expect(await conColorEnPantalla(page, rojo), "no llegaste").toEqual([]);
      expect(
        await contraste(tituloNoLlegaste(page)),
        "título del resultado",
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        await contraste(main(page).getByText(NECESITAS)),
        "por qué no llegó",
      ).toBeGreaterThanOrEqual(4.5);
    });
  }

  test("sin conexión, después de la primera carga, se hace Luciérnaga completa y se guarda", async ({
    page,
    context,
    baseURL,
  }) => {
    const v = await vigilar(page, () => baseURL ?? "");
    await mateoConUnidad0(page);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    await page.goto("/").catch(() => undefined);
    await esperarRuta(page);
    await abrirLuciernaga(page, "actual", P1);
    await empezar(page);
    await esperarTestListo(page);
    await irAlUltimo(page);
    await botonTermine(page).click();
    await responder(page, P1, aciertosDe(4));
    await expect(main(page)).toContainText(/Comprensión\s*4\s*de\s*5/);
    await expect.poll(async () => (await sesionesLuciernaga(page)).length).toBe(1);
    expect(v.errores).toEqual([]);
    expect(v.ajenas).toEqual([]);
  });

  test("con las cabeceras reales (CSP): crear, hacer la Unidad 0 y Luciérnaga sin violaciones ni pedidos externos", async ({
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
      await unidad0ConLaInterfaz(page);
      await abrirLuciernaga(page, "actual", P1);
      await empezar(page);
      await esperarTestListo(page);
      await page.clock.runFor(20_000);
      await botonPausa(page).click();
      await botonSeguirPausa(page).click();
      await irAlUltimo(page);
      await page.clock.runFor(40_000);
      await botonTermine(page).click();
      await responder(page, P1, aciertosDe(4));
      await expect(tituloCompletada(page)).toBeVisible();
      await verNumeros(page, P1, 60_000, 4);
      await botonContinuar(page).click();
      await esperarRuta(page);
      await esperarNodos(page, LUCIERNAGA_HECHA);
      await page.waitForLoadState("networkidle");
      expect(v.errores).toEqual([]);
      expect(v.ajenas).toEqual([]);
    } finally {
      await sitio.cerrar();
    }
  });
});
