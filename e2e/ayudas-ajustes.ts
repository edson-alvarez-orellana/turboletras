// @QA Bolt 026: ayudas de las pruebas E2E de Perfil con evolución y Ajustes (no es una prueba).
// Plan: docs/bolts/026-perfil-y-ajustes.md (aprobado con sus dos recomendaciones). Maqueta:
// docs/diseno/maqueta/index.html, secciones 22 (Perfil) y 23 (Ajustes).
//
// Nombres de interfaz fijados para @Builder (texto exacto; los íconos van con aria-hidden):
// PERFIL (/perfil)
// - Sigue el h2 «Tu perfil» (con el foco), el avatar (data-testid="avatar-inicio") y el apodo.
// - Cifras: un contenedor role="group" con aria-label «Tu racha y tu XP» y, a la vista,
//     «🔥 N» + «días de racha» (singular «día de racha»), «🏆 M» + «racha máxima» y «⭐ X» + «XP».
//   N es la racha VISIBLE (rachaVisible con el día local, la misma de la ruta), M racha_maxima y X
//   xp_total.
// - Tarjeta con h3 «Meta de hoy» y el texto «N de M minutos» (los de obtenerHoy, los mismos de la
//   ruta), con su barra (decorativa).
// - Tarjeta con h3 «Tu evolución»:
//   · con lecturas (puntosDeEvolucion, máx. 8): un elemento role="img" con aria-label EXACTO
//     «Gráfico de barras con tus últimas N lecturas: PPM efectiva y comprensión. Los datos están
//     en la tabla de abajo.» (N = cantidad de barras). Con una sola barra: «Gráfico de barras con
//     tu última lectura: PPM efectiva y comprensión. Los datos están en la tabla de abajo.»
//     Dentro, una columna por lectura, data-testid="evolucion-columna", en orden de fecha (la más
//     antigua a la izquierda), con: la PPM efectiva (número entero) ARRIBA, la barra
//     data-testid="evolucion-barra" (alto proporcional a la PPM efectiva) y la comprensión «80 %»
//     DEBAJO de la barra (la comprensión puede ir en una fila aparte, pero cada columna la lleva
//     debajo de su barra).
//     Nunca se muestra la PPM bruta.
//   · un <details> con <summary> «Ver los datos en una tabla» y una <table> con encabezados de
//     columna (th scope="col") «Fecha», «Comprensión» y «PPM efectiva», una fila por lectura en el
//     mismo orden. La fila del punto de partida dice «(punto de partida)» en la fecha.
//   · sin lecturas: el texto exacto MENSAJE_SIN_LECTURAS; sin gráfico, sin tabla y sin «NaN».
// - Botones: «⚙ Ajustes» (nombre accesible «Ajustes»), «Probar el lector (vista previa)»,
//   «Guardar un respaldo» y «Cambiar de perfil». «Borrar este perfil» pasa a Ajustes (ya no está
//   en Perfil), como en la maqueta.
// AJUSTES (/ajustes), sin perfil activo vuelve a «/». Con la barra «Principal».
// - Arriba «← Perfil» (botón o enlace; nombre accesible «← Perfil» o «Perfil» si la flecha va con
//   aria-hidden) que vuelve a /perfil; h2 «Ajustes» con el foco.
// - Grupos de botones con aria-pressed (role="group" con nombre por aria-labelledby):
//     «Tema»: «Automático», «Claro», «Oscuro»;
//     «Tamaño de letra»: «Pequeña», «Normal», «Grande»;
//     «Meta diaria»: «5 min», «10 min», «15 min», «20 min».
//   Justo uno con aria-pressed="true" por grupo: el valor del perfil.
// - Un <select> con etiqueta «Género preferido» y opciones con value misterio, aventura,
//   ciencia_ficcion y mezclar.
// - Un interruptor (input checkbox con role="switch") con nombre que empieza «Recordarme guardar un
//   respaldo»; marcado = recordatorio_respaldo true.
// - Un botón o enlace «Respaldo» que abre /respaldo.
// - El texto exacto PRIVACIDAD.
// - Al final, «Borrar este perfil» (el cuadro de dos pasos de siempre).
// - Cada cambio se guarda al tocarlo (actualizarPreferencias), se ve al instante y muestra un
//   role="status" con «Guardado». Si falla: el control vuelve al valor anterior y un role="alert»
//   dice NO_SE_PUDO.
// TEMA: <html data-tema="auto|claro|oscuro"> con el tema del perfil activo (aplicarTema). Sin
// perfil activo (entrada, elegir, crear): "auto". Automático sigue al sistema.
// RUTA: el recordatorio de respaldo es un role="region" con nombre «Recordatorio de respaldo»
// (maqueta, pantalla de la ruta): aparece si recordatorio_respaldo es true y (sin respaldo y 5
// sesiones o más, o el último respaldo tiene más de 14 días y hubo actividad después)
// (plan-tecnico.md, 5.4). Con el recordatorio apagado, nunca.
import { expect, type Locator, type Page } from "@playwright/test";
import { agregarSesion } from "./ayudas-importar";
import { accion } from "./ayudas-perfiles";

export const TITULO_AJUSTES = "Ajustes";
export const MENSAJE_SIN_LECTURAS =
  "Aún no hay lecturas. Empieza con tu próxima lección y aquí verás cómo avanzas.";
export const PRIVACIDAD =
  "Todo se guarda solo en este dispositivo. No se envía nada a ningún lado.";
export const GUARDADO = "Guardado";
export const NO_SE_PUDO = "No se pudo guardar. Intenta de nuevo.";
export const etiquetaGrafico = (n: number) =>
  `Gráfico de barras con ${n === 1 ? "tu última lectura" : `tus últimas ${n} lecturas`}: PPM efectiva y comprensión. Los datos están en la tabla de abajo.`;

export type Tema = "auto" | "claro" | "oscuro";
export const NOMBRE_TEMA: Record<Tema, string> = {
  auto: "Automático",
  claro: "Claro",
  oscuro: "Oscuro",
};
export type Letra = "pequena" | "normal" | "grande";
export const NOMBRE_LETRA: Record<Letra, string> = {
  pequena: "Pequeña",
  normal: "Normal",
  grande: "Grande",
};
/** Fondo de la app (--bg) en cada tema, como lo da getComputedStyle. */
export const FONDO_CLARO = "rgb(250, 247, 255)"; // #faf7ff
export const FONDO_OSCURO = "rgb(17, 24, 39)"; // #111827

// ---------- Selectores ----------

const main = (page: Page) => page.getByRole("main");
export const tituloAjustes = (page: Page) =>
  page.getByRole("heading", { level: 2, name: TITULO_AJUSTES, exact: true });
export const botonAjustes = (page: Page) =>
  main(page)
    .getByRole("link", { name: /^(⚙\s*)?Ajustes$/ })
    .or(main(page).getByRole("button", { name: /^(⚙\s*)?Ajustes$/ }));
export const volverAPerfil = (page: Page) =>
  main(page)
    .getByRole("link", { name: /^(←\s*)?Perfil$/ })
    .or(main(page).getByRole("button", { name: /^(←\s*)?Perfil$/ }));

const grupo = (page: Page, nombre: string) =>
  main(page).getByRole("group", { name: nombre, exact: true });
export const grupoTema = (page: Page) => grupo(page, "Tema");
export const grupoLetraAjustes = (page: Page) => grupo(page, "Tamaño de letra");
export const grupoMetaAjustes = (page: Page) => grupo(page, "Meta diaria");
export const botonTema = (page: Page, t: Tema) =>
  grupoTema(page).getByRole("button", { name: NOMBRE_TEMA[t], exact: true });
export const botonLetra = (page: Page, l: Letra) =>
  grupoLetraAjustes(page).getByRole("button", { name: NOMBRE_LETRA[l], exact: true });
export const botonMeta = (page: Page, m: number) =>
  grupoMetaAjustes(page).getByRole("button", { name: `${m} min`, exact: true });
export const selectGenero = (page: Page) => main(page).getByLabel("Género preferido");
export const interruptorRecordatorio = (page: Page) =>
  main(page)
    .getByRole("switch", { name: /^Recordarme guardar un respaldo/ })
    .or(main(page).getByRole("checkbox", { name: /^Recordarme guardar un respaldo/ }));
export const botonRespaldoAjustes = (page: Page) => accion(page, /^Respaldo$/);
export const avisoGuardado = (page: Page) => page.getByRole("status").filter({ hasText: GUARDADO });
export const alertaNoSePudo = (page: Page) =>
  page.getByRole("alert").filter({ hasText: NO_SE_PUDO });
export const recordatorioRuta = (page: Page) =>
  page.getByRole("region", { name: "Recordatorio de respaldo" });

export const cifras = (page: Page) =>
  main(page).getByRole("group", { name: "Tu racha y tu XP", exact: true });
export const grafico = (page: Page) =>
  main(page).getByRole("img", { name: /^Gráfico de barras con tu/ });
export const columnas = (page: Page) => main(page).getByTestId("evolucion-columna");
export const resumenTabla = (page: Page) =>
  main(page).locator("summary", { hasText: "Ver los datos en una tabla" });
export const tablaEvolucion = (page: Page) => main(page).getByRole("table");

/** El botón de un grupo que está elegido (aria-pressed="true"), por su nombre. */
export async function elegidoEn(g: Locator): Promise<string[]> {
  return g
    .locator('button[aria-pressed="true"]')
    .evaluateAll((bs) => bs.map((b) => (b.textContent ?? "").trim()));
}

// ---------- Navegación ----------

/** Desde Perfil: toca «⚙ Ajustes» y espera la pantalla. */
export async function irAAjustes(page: Page) {
  await botonAjustes(page).click();
  await esperarAjustes(page);
}
export async function esperarAjustes(page: Page) {
  await expect(page).toHaveURL(/\/ajustes$/);
  await expect(tituloAjustes(page)).toBeVisible();
}

// ---------- Tema ----------

export const temaEnHtml = (page: Page) =>
  page.evaluate(() => document.documentElement.getAttribute("data-tema"));
export const fondo = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);
/** Espera a que la app esté pintada con ese fondo. */
export async function verFondo(page: Page, color: string) {
  await expect.poll(() => fondo(page)).toBe(color);
}

// ---------- Datos ----------

export type SesionSembrada = {
  id: string;
  creado_en: string;
  ppm: number | null;
  ppm_efectiva: number | null;
  comprension_pct: number;
  modo?: "manual" | "automatico" | "libre";
  fiable?: boolean;
  es_test?: boolean;
  texto_id?: string;
  leccion_id?: string | null;
};

/** Escribe una sesión completa (todas las columnas) de ese perfil. */
export async function sembrarLectura(page: Page, perfilId: string, s: SesionSembrada) {
  const esTest = s.es_test ?? false;
  await agregarSesion(page, {
    id: s.id,
    perfil_id: perfilId,
    texto_id: s.texto_id ?? (esTest ? "test-inicial" : "practica-1"),
    leccion_id: s.leccion_id === undefined ? (esTest ? "u0-l1" : "u1-l1") : s.leccion_id,
    palabras: 200,
    tiempo_ms: 60_000,
    ppm: s.ppm,
    comprension_pct: s.comprension_pct,
    ppm_efectiva: s.ppm_efectiva,
    modo: s.modo ?? (esTest ? "libre" : "manual"),
    tamano_salto: esTest ? null : 3,
    palabras_por_grupo_media: esTest ? null : 2.8,
    con_guia: !esTest,
    ppm_configurada: s.modo === "automatico" ? 250 : null,
    es_test: esTest,
    fiable: s.fiable ?? true,
    creado_en: s.creado_en,
  });
}

/** Alto en píxeles de cada barra, en orden. */
export async function altosDeBarras(page: Page): Promise<number[]> {
  return main(page)
    .getByTestId("evolucion-barra")
    .evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().height));
}
