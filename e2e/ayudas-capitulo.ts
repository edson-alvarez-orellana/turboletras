// @QA Bolt 022: ayudas de las pruebas E2E de «Capítulo guiado» (J-1.4) y el cierre de la Unidad 1
// (no es una prueba). Plan: docs/bolts/022-capitulo-guiado.md. Reutiliza las de Luciérnaga
// (e2e/ayudas-luciernaga.ts) y las de los Bolts 017 a 021.
//
// Nombres de interfaz fijados para @Builder (texto exacto; los íconos van con aria-hidden):
// - /leccion/u1-l4 (se abre con u1-l3 completada) abre la EXPLICACIÓN: h2 «Capítulo guiado» (con el
//   foco), Safy, un párrafo con «Vas a leer con el punto rojo, igual que en Luciérnaga» y la línea
//   «Capítulo 1 de tu historia de <Género>: <título>», con el género en negrita (<strong>) y el
//   título en cursiva (<em>). Botones «Empezar a leer» y «Salir» (con su cuadro «¿Salir?», como en
//   Luciérnaga). No aparece «Vas a leer: <título>» (es solo de Luciérnaga).
// - El capítulo que toca es capitulosEnOrden(perfil.genero_preferido, capítulos)[intentos mod 3],
//   con `intentos` de la fila de progreso de u1-l4 (0 sin fila). Orden: primero el del género
//   elegido («mezclar» empieza por misterio) y después los otros en el orden fijo misterio, aventura,
//   ciencia_ficcion. Se escribe aparte aquí (ORDEN) para no depender del código.
// - LECTURA y MINI TEST: iguales que en Luciérnaga (salto 2, manual, sin cronómetro a la vista), pero
//   SIN la línea del ritmo. La sesión: leccion_id "u1-l4", texto_id del capítulo leído, modo
//   "manual", con_guia true, tamano_salto 2, es_test false, ppm_configurada null.
// - NO APROBADO: h2 «Esta vez no llegaste», los números y «Necesitas 3 de 5 para completar la
//   lección. Vamos con otra historia: <Género siguiente>.» (el género del capítulo del intento
//   siguiente). Si la lectura no fue fiable: la nota de no fiable más «Vamos con otra historia:
//   <Género>.». Desde el segundo fallo, la ayuda de Luciérnaga. «Intentar otra vez» muestra la
//   explicación del capítulo siguiente; «Volver a la ruta».
// - APROBADO por primera vez (u1-l4 es la última de la Unidad 1): h2 «¡Terminaste la Unidad 1!»,
//   Safy, los números y el párrafo «Ya sabes seguir una guía. En la Unidad 2 vas a dejar de volver
//   atrás sin necesidad.». Si la lección ya estaba completada (practicar otra vez): h2 «¡Lección
//   completada!». En los dos casos «Continuar» lleva a /inicio.
// - RUTA con la Unidad 1 completa: las 4 lecciones «hecha», ninguna «actual», y la franja «Unidad 2:
//   Adiós a las regresiones. Llega pronto». Una lección hecha se abre y se puede practicar otra vez.
import { expect, type Page } from "@playwright/test";
import {
  abrirDetective,
  abrirMeta,
  botonGuardarMeta,
  botonContinuar as continuarDetective,
  hacerCuestionario,
} from "./ayudas-habitos";
import { botonEmpezar } from "./ayudas-lectura";
import {
  aciertosDe,
  botonContinuar,
  botonSalir,
  confirmarSalir,
  esperarExplicacion as esperarExplicacionLuciernaga,
  type FilaCruda,
  leerEn,
  main,
  mateoConUnidad0,
  responder,
  tablas,
  texto,
  textoDe,
} from "./ayudas-luciernaga";
import { accion } from "./ayudas-perfiles";
import {
  botonSinCuenta,
  botonTermineAntes,
  botonContinuar as continuarRenglon,
  datosRenglon,
  empezarDedo,
  empezarRenglon,
  esperarExplicacionDedo,
  esperarExplicacionRenglon,
  type Jugada,
  jugarRenglon,
  tituloCompletada as tituloCompletadaRenglon,
  tituloLineas,
} from "./ayudas-renglon-y-papel";
import { congelarReloj } from "./ayudas-resultados";
import { esperarRuta, type FilaProgresoSembrada, nodo, nodosEnOrden } from "./ayudas-ruta";
import {
  esperarExplicacion as esperarExplicacionTest,
  irAlPunto,
  leerTestEn,
  responderTest,
} from "./ayudas-test-lectura";

export const ID_CAPITULO = "u1-l4";
export const TITULO_CAPITULO = "Capítulo guiado";
export const EXPLICACION_CAPITULO = "Vas a leer con el punto rojo, igual que en Luciérnaga";
export const TERMINASTE_U1 = "¡Terminaste la Unidad 1!";
export const FRASE_U1 =
  "Ya sabes seguir una guía. En la Unidad 2 vas a dejar de volver atrás sin necesidad.";

export type GeneroHistoria = "misterio" | "aventura" | "ciencia_ficcion";
export type GeneroPerfil = GeneroHistoria | "mezclar";
export const GENEROS_PERFIL: GeneroPerfil[] = [
  "misterio",
  "aventura",
  "ciencia_ficcion",
  "mezclar",
];

/** El capítulo 1 de cada género (src/contenido/textos.json). */
export const CAPITULO: Record<GeneroHistoria, string> = {
  misterio: "cap1-misterio",
  aventura: "cap1-aventura",
  ciencia_ficcion: "cap1-ciencia-ficcion",
};
export const NOMBRE: Record<GeneroHistoria, string> = {
  misterio: "Misterio",
  aventura: "Aventura",
  ciencia_ficcion: "Ciencia ficción",
};
/** El orden en que se ofrecen los géneros según la preferencia del perfil (escrito aparte). */
export const ORDEN: Record<GeneroPerfil, GeneroHistoria[]> = {
  misterio: ["misterio", "aventura", "ciencia_ficcion"],
  aventura: ["aventura", "misterio", "ciencia_ficcion"],
  ciencia_ficcion: ["ciencia_ficcion", "misterio", "aventura"],
  mezclar: ["misterio", "aventura", "ciencia_ficcion"],
};
/** El género del capítulo que toca con esa preferencia y esos intentos guardados. */
export const generoCon = (g: GeneroPerfil, intentos: number): GeneroHistoria =>
  ORDEN[g][intentos % 3] as GeneroHistoria;
/** El id del capítulo que toca con esa preferencia y esos intentos guardados. */
export const capituloCon = (g: GeneroPerfil, intentos: number) => CAPITULO[generoCon(g, intentos)];

export const otraHistoria = (g: GeneroHistoria) => `Vamos con otra historia: ${NOMBRE[g]}.`;
export const necesitas = (g: GeneroHistoria) =>
  `Necesitas 3 de 5 para completar la lección. ${otraHistoria(g)}`;

const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ---------- Nodos de la ruta ----------

export const U0_HECHA = ["Test de lectura, hecha", "Detective de hábitos, hecha", "Mi meta, hecha"];
/** «Dedo y lápiz» hecha: «Capítulo guiado» es la actual. */
export const DEDO_HECHA = [
  ...U0_HECHA,
  "Luciérnaga, hecha",
  "Encuentra tu renglón, hecha",
  "Dedo y lápiz, hecha",
  "Capítulo guiado, actual",
];
/** La Unidad 1 completa: todo hecho, ninguna actual. */
export const UNIDAD_1_HECHA = [
  ...U0_HECHA,
  "Luciérnaga, hecha",
  "Encuentra tu renglón, hecha",
  "Dedo y lápiz, hecha",
  "Capítulo guiado, hecha",
];

export async function esperarNodos(page: Page, esperado: string[]) {
  await expect.poll(() => nodosEnOrden(page)).toEqual(esperado);
}

// ---------- Selectores ----------

export const tituloCapitulo = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TITULO_CAPITULO, exact: true });
export const tituloTerminaste = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TERMINASTE_U1, exact: true });
/** El género en negrita en la línea del capítulo. */
export const generoEnNegrita = (page: Page, g: GeneroHistoria) =>
  main(page)
    .locator("strong, b")
    .filter({ hasText: new RegExp(`^\\s*${escapar(NOMBRE[g])}\\s*$`) });
/** El título del capítulo en cursiva. */
export const tituloEnCursiva = (page: Page, id: string) =>
  main(page)
    .locator("em, i")
    .filter({ hasText: new RegExp(`^\\s*${escapar(texto(id).titulo)}\\s*$`) });

// ---------- Llegar ----------

/**
 * Siembra a Mateo con la Unidad 0, Luciérnaga, «Encuentra tu renglón» y «Dedo y lápiz» hechas (más
 * las filas `extra`, por ejemplo la de u1-l4), aplica `cambios` al perfil y entra a la ruta.
 */
export async function mateoConDedo(
  page: Page,
  extra: FilaProgresoSembrada[] = [],
  cambios?: Record<string, unknown>,
): Promise<string> {
  return mateoConUnidad0(
    page,
    [
      { leccion_id: "u1-l1", mejor_comprension: 80 },
      { leccion_id: "u1-l2", mejor_comprension: null },
      { leccion_id: "u1-l3", mejor_comprension: null },
      ...extra,
    ],
    cambios,
  );
}

/** La fila de u1-l4 ya completada (con `intentos`). */
export const CUANDO = "2026-12-31T10:00:00.000Z";
export const capituloHecho = (intentos = 1): FilaProgresoSembrada => ({
  leccion_id: ID_CAPITULO,
  mejor_comprension: 80,
  intentos,
  completada_en: CUANDO,
});
/** La fila de u1-l4 en curso (falló `intentos` veces). */
export const capituloEnCurso = (intentos: number): FilaProgresoSembrada => ({
  leccion_id: ID_CAPITULO,
  estado: "en_curso",
  intentos,
  mejor_comprension: 40,
  completada_en: null,
});

/**
 * Está en la explicación de «Capítulo guiado»; si se da, con el capítulo `textoId` anunciado (la
 * línea con el género en negrita y el título en cursiva) y sin la línea de Luciérnaga.
 */
export async function esperarExplicacionCapitulo(page: Page, textoId?: string) {
  await expect(page).toHaveURL(/\/leccion\/u1-l4$/);
  await expect(tituloCapitulo(page)).toBeVisible();
  await expect(botonEmpezar(page)).toBeVisible();
  await expect(main(page)).toContainText(EXPLICACION_CAPITULO);
  if (!textoId) return;
  const t = texto(textoId);
  const g = t.genero as GeneroHistoria;
  await expect(main(page)).toContainText(
    new RegExp(
      `Capítulo 1 de tu historia de\\s*${escapar(NOMBRE[g])}\\s*:\\s*${escapar(t.titulo)}`,
    ),
  );
  await expect(generoEnNegrita(page, g).first()).toBeVisible();
  await expect(tituloEnCursiva(page, textoId).first()).toBeVisible();
  // Los otros capítulos no se anuncian.
  for (const otro of Object.values(CAPITULO))
    if (otro !== textoId) await expect(main(page)).not.toContainText(texto(otro).titulo);
  expect(await textoDe(page)).not.toMatch(/Vas a leer:/);
}

/** Desde la ruta: toca «Capítulo guiado» (actual o hecha) y espera la explicación. */
export async function abrirCapitulo(
  page: Page,
  estado: "actual" | "hecha" = "actual",
  textoId?: string,
) {
  await nodo(page, TITULO_CAPITULO, estado).click();
  await esperarExplicacionCapitulo(page, textoId);
}

/**
 * Reloj instalado, Mateo con «Dedo y lápiz» hecha (más `extra`), los `cambios` al perfil y la
 * explicación de «Capítulo guiado» abierta, con el reloj detenido.
 */
export async function prepararCapitulo(
  page: Page,
  opciones: {
    extra?: FilaProgresoSembrada[];
    cambios?: Record<string, unknown>;
    estado?: "actual" | "hecha";
    textoId?: string;
  } = {},
): Promise<string> {
  await page.clock.install();
  const id = await mateoConDedo(page, opciones.extra ?? [], opciones.cambios);
  await abrirCapitulo(page, opciones.estado ?? "actual", opciones.textoId);
  await congelarReloj(page);
  return id;
}

/** Sale de una explicación con «Salir» y su confirmación, y espera la ruta. */
export async function salirConfirmando(page: Page) {
  await botonSalir(page).click();
  await confirmarSalir(page).click();
  await esperarRuta(page);
}

// ---------- Datos ----------

export async function filaCapitulo(page: Page): Promise<FilaCruda | undefined> {
  return (await tablas(page)).progreso.find((p) => p.leccion_id === ID_CAPITULO);
}

export async function sesionesCapitulo(page: Page): Promise<FilaCruda[]> {
  return (await tablas(page)).sesiones
    .filter((s) => s.leccion_id === ID_CAPITULO)
    .sort((a, b) => String(a.creado_en).localeCompare(String(b.creado_en)));
}

// ---------- El ciclo con la interfaz ----------

/**
 * Desde «¡Perfil creado!», hace la Unidad 0 completa con la interfaz (test, detective y meta) y
 * termina en la ruta con Luciérnaga como actual. Necesita el reloj simulado instalado; lo deja
 * detenido.
 */
export async function unidad0ConLaInterfaz(page: Page) {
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
}

const RAPIDAS: Jugada[] = Array.from({ length: 8 }, () => ({ acierta: true, ms: 500 }));

/**
 * Con la Unidad 0 hecha y el reloj detenido: Luciérnaga (4 de 5), «Encuentra tu renglón» y «Dedo y
 * lápiz» con la interfaz. Termina en la ruta con «Capítulo guiado» como actual.
 */
export async function unidad1HastaDedo(page: Page) {
  await nodo(page, "Luciérnaga", "actual").click();
  await esperarExplicacionLuciernaga(page);
  const p1 = "practica-1";
  await leerEn(page, 60_000);
  await responder(page, p1, aciertosDe(4));
  await botonContinuar(page).click();
  await esperarRuta(page);
  await nodo(page, "Encuentra tu renglón", "actual").click();
  await esperarExplicacionRenglon(page);
  await empezarRenglon(page);
  await jugarRenglon(page, datosRenglon(0), RAPIDAS);
  await continuarRenglon(page).click();
  await esperarRuta(page);
  await nodo(page, "Dedo y lápiz", "actual").click();
  await esperarExplicacionDedo(page);
  await empezarDedo(page);
  await page.clock.runFor(30_000);
  await botonTermineAntes(page).click();
  await expect(tituloLineas(page)).toBeVisible();
  await botonSinCuenta(page).click();
  await expect(tituloCompletadaRenglon(page)).toBeVisible();
  await continuarRenglon(page).click();
  await esperarRuta(page);
  await esperarNodos(page, DEDO_HECHA);
}
