// @QA Bolt 026: Perfil con evolución y Ajustes en Chromium real, con la versión compilada. Escritas
// antes de implementar (D-31). Nombres de interfaz fijados en e2e/ayudas-ajustes.ts.
// Plan: docs/bolts/026-perfil-y-ajustes.md (aprobado con sus dos recomendaciones: la evolución son
// las últimas 8 lecturas fiables y no automáticas, con el punto de partida; «Mi meta» y Ajustes
// cambian los mismos campos).
//
// Interpretaciones fijadas:
// - Las fechas se siembran relativas a «ahora» (días atrás), así no dependen del día en que corre.
// - «Borrar este perfil» vive en Ajustes (al final), ya no en Perfil (maqueta, sección 23).
// - El recordatorio de respaldo de la ruta no existía antes de este Bolt: estas pruebas lo piden
//   (región «Recordatorio de respaldo», regla de plan-tecnico.md 5.4).
import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  alertaNoSePudo,
  altosDeBarras,
  avisoGuardado,
  botonAjustes,
  botonLetra,
  botonMeta,
  botonRespaldoAjustes,
  botonTema,
  cifras,
  columnas,
  elegidoEn,
  etiquetaGrafico,
  FONDO_CLARO,
  FONDO_OSCURO,
  fondo,
  grafico,
  grupoLetraAjustes,
  grupoMetaAjustes,
  grupoTema,
  interruptorRecordatorio,
  irAAjustes,
  MENSAJE_SIN_LECTURAS,
  NO_SE_PUDO,
  PRIVACIDAD,
  recordatorioRuta,
  resumenTabla,
  type SesionSembrada,
  selectGenero,
  sembrarLectura,
  tablaEvolucion,
  temaEnHtml,
  tituloAjustes,
  verFondo,
  volverAPerfil,
} from "./ayudas-ajustes";
import { marcadas, radioLetra } from "./ayudas-habitos";
import { actualizarPerfil } from "./ayudas-importar";
import { enlaceLector, estaElegida, opcionLetra, tituloLector } from "./ayudas-lector";
import { sembrarMinutos, verMeta } from "./ayudas-meta";
import {
  abrirCuadroBorrar,
  accion,
  bienvenida,
  cuadroBorrar,
  focoEnTitulo,
  leerBase,
  medir,
  quienEres,
  sembrarPerfiles,
  tarjeta,
} from "./ayudas-perfiles";
import { cuotaLlena, simularCuotaLlena } from "./ayudas-recuperacion";
import { entrarComo, hoyLocal, perfilesCrudos } from "./ayudas-respaldo";
import {
  esperarRuta,
  idSembrado,
  irAPerfil,
  irARuta,
  nodo,
  sembrarProgreso,
  tituloPerfil,
} from "./ayudas-ruta";
import { contraste, verContadores } from "./ayudas-xp";

const MS_DIA = 86_400_000;
/** Fecha-hora ISO de hace `dias` días (al mediodía UTC para no rozar la medianoche local). */
const haceDias = (dias: number, hora = 16) => {
  const d = new Date(Date.now() - dias * MS_DIA);
  d.setUTCHours(hora, 0, 0, 0);
  return d.toISOString();
};
/** Día local AAAA-MM-DD de hace `dias` días, según la página. */
const diaLocalHace = (page: Page, dias: number) =>
  page.evaluate((ms) => {
    const f = new Date(Date.now() - ms);
    const dos = (n: number) => String(n).padStart(2, "0");
    return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
  }, dias * MS_DIA);

const main = (page: Page) => page.getByRole("main");
const ID = idSembrado("Mateo", 0);

/** Siembra a Mateo (único perfil), con cambios y lecturas, y abre su pestaña Perfil. */
async function mateo(
  page: Page,
  cambios: Record<string, unknown> = {},
  lecturas: SesionSembrada[] = [],
) {
  await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
  if (Object.keys(cambios).length) await actualizarPerfil(page, ID, cambios);
  for (const s of lecturas) await sembrarLectura(page, ID, s);
  await entrarComo(page, "Mateo");
}
async function mateoEnAjustes(page: Page, cambios: Record<string, unknown> = {}) {
  await mateo(page, cambios);
  await irAAjustes(page);
}
async function perfilGuardado(page: Page) {
  const filas = (await perfilesCrudos(page)) as unknown as Record<string, unknown>[];
  return filas.find((f) => f.id === ID) ?? {};
}

/** Cuatro lecturas que entran (con el punto de partida) y dos que no. PPM bruta distinta de todo. */
const LECTURAS: SesionSembrada[] = [
  {
    id: "t",
    creado_en: haceDias(6),
    ppm: 211,
    ppm_efectiva: 126.6,
    comprension_pct: 60,
    es_test: true,
  },
  { id: "l1", creado_en: haceDias(5), ppm: 223, ppm_efectiva: 167.25, comprension_pct: 75 },
  {
    id: "auto",
    creado_en: haceDias(4),
    ppm: 370,
    ppm_efectiva: 333,
    comprension_pct: 90,
    modo: "automatico",
  },
  { id: "l2", creado_en: haceDias(3), ppm: 237, ppm_efectiva: 189.6, comprension_pct: 80 },
  {
    id: "nofiable",
    creado_en: haceDias(2),
    ppm: 555,
    ppm_efectiva: 444,
    comprension_pct: 80,
    fiable: false,
  },
  { id: "l3", creado_en: haceDias(1), ppm: 198, ppm_efectiva: 198, comprension_pct: 100 },
];
/** Lo que debe verse, en orden: [PPM efectiva redondeada, comprensión]. */
const VISIBLES: [number, number][] = [
  [127, 60],
  [167, 75],
  [190, 80],
  [198, 100],
];

test.describe("Perfil: cifras y meta de hoy", () => {
  test("🔥 racha, 🏆 racha máxima y ⭐ XP, iguales a las de la ruta; la meta de hoy también", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await actualizarPerfil(page, ID, {
      racha_actual: 7,
      racha_maxima: 12,
      xp_total: 240,
      ultima_actividad: await hoyLocal(page),
    });
    await sembrarMinutos(page, ID, 3 * 60_000 + 5_000, new Date().toISOString());
    await page.goto("/");
    await esperarRuta(page);
    await verContadores(page, 7, 240);
    await verMeta(page, 3, 5);
    await irAPerfil(page, "Mateo");
    const c = cifras(page);
    await expect(c).toBeVisible();
    await expect(c).toContainText(/🔥\s*7\s*días de racha/);
    await expect(c).toContainText(/🏆\s*12\s*racha máxima/);
    await expect(c).toContainText(/⭐\s*240\s*XP/);
    await expect(main(page)).toContainText(/Meta de hoy:?\s*3 de 5 minutos/);
  });

  test("con la racha cortada, Perfil muestra 🔥 0 (como la ruta) y la racha máxima sigue", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await actualizarPerfil(page, ID, {
      racha_actual: 7,
      racha_maxima: 12,
      xp_total: 90,
      ultima_actividad: await diaLocalHace(page, 10),
    });
    await page.goto("/");
    await esperarRuta(page);
    await verContadores(page, 0, 90);
    await irAPerfil(page, "Mateo");
    await expect(cifras(page)).toContainText(/🔥\s*0\s*días de racha/);
    await expect(cifras(page)).toContainText(/🏆\s*12\s*racha máxima/);
  });

  test("con 1 día de racha dice «día», en singular", async ({ page }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await actualizarPerfil(page, ID, {
      racha_actual: 1,
      racha_maxima: 1,
      ultima_actividad: await hoyLocal(page),
    });
    await entrarComo(page, "Mateo");
    await expect(cifras(page)).toContainText(/🔥\s*1\s*día de racha/);
    await expect(cifras(page)).not.toContainText(/1\s*días/);
  });

  test("Perfil tiene ⚙ Ajustes, Probar el lector, Guardar un respaldo y Cambiar de perfil; «Borrar este perfil» ya no", async ({
    page,
  }) => {
    await mateo(page);
    await expect(botonAjustes(page)).toBeVisible();
    await expect(enlaceLector(page)).toBeVisible();
    await expect(accion(page, /^Guardar un respaldo$/)).toBeVisible();
    await expect(accion(page, "Cambiar de perfil")).toBeVisible();
    await expect(accion(page, "Borrar este perfil")).toHaveCount(0);
  });
});

test.describe("Perfil: tu evolución", () => {
  test("una barra por lectura fiable y no automática, en orden, con la PPM efectiva y la comprensión debajo", async ({
    page,
  }) => {
    await mateo(page, { xp_total: 60 }, LECTURAS);
    await expect(main(page).getByRole("heading", { name: "Tu evolución" })).toBeVisible();
    await expect(grafico(page)).toHaveAccessibleName(etiquetaGrafico(4));
    await expect(columnas(page)).toHaveCount(4);
    for (const [i, [ef, comp]] of VISIBLES.entries()) {
      const col = columnas(page).nth(i);
      await expect(col).toContainText(new RegExp(`(^|\\D)${ef}(?!\\d)`));
      await expect(col).toContainText(new RegExp(`${comp}\\s?%`));
      // La comprensión va DEBAJO de la barra; la PPM efectiva, arriba.
      const barra = await col.getByTestId("evolucion-barra").boundingBox();
      const pct = await col.getByText(new RegExp(`^${comp}\\s?%$`)).boundingBox();
      const num = await col.getByText(new RegExp(`^${ef}$`)).boundingBox();
      if (!barra || !pct || !num) throw new Error(`columna ${i}: falta la barra o sus textos`);
      expect(pct.y, `columna ${i}: comprensión bajo la barra`).toBeGreaterThanOrEqual(
        barra.y + barra.height - 1,
      );
      expect(num.y + num.height, `columna ${i}: PPM efectiva sobre la barra`).toBeLessThanOrEqual(
        barra.y + 1,
      );
    }
  });

  test("el alto de cada barra es proporcional a su PPM efectiva", async ({ page }) => {
    await mateo(page, { xp_total: 60 }, LECTURAS);
    await expect(columnas(page)).toHaveCount(4);
    const altos = await altosDeBarras(page);
    expect(altos).toHaveLength(4);
    const ref = altos[3] ?? 0;
    expect(ref).toBeGreaterThan(20);
    for (const [i, [ef]] of VISIBLES.entries()) {
      const esperado = (ef / 198) * ref;
      expect(Math.abs((altos[i] ?? 0) - esperado), `barra ${i}`).toBeLessThanOrEqual(
        Math.max(2, esperado * 0.05),
      );
    }
  });

  test("la velocidad nunca aparece sin la comprensión: ni la PPM bruta ni las lecturas que no entran", async ({
    page,
  }) => {
    await mateo(page, { xp_total: 60 }, LECTURAS);
    await expect(columnas(page)).toHaveCount(4);
    await resumenTabla(page).click();
    const texto = await main(page).innerText();
    for (const bruto of [211, 223, 237, 370, 555, 333, 444])
      expect(texto, `${bruto}`).not.toMatch(new RegExp(`(^|\\D)${bruto}(?!\\d)`));
    expect(texto).not.toMatch(/NaN|undefined|Infinity/);
    // Cada columna con un número también trae su porcentaje.
    for (const col of await columnas(page).all()) await expect(col).toContainText("%");
  });

  test("la tabla: «Ver los datos en una tabla», encabezados Fecha, Comprensión y PPM efectiva, y el punto de partida marcado", async ({
    page,
  }) => {
    await mateo(page, { xp_total: 60 }, LECTURAS);
    await expect(resumenTabla(page)).toBeVisible();
    await resumenTabla(page).click();
    const tabla = tablaEvolucion(page);
    await expect(tabla).toBeVisible();
    await expect(tabla.getByRole("columnheader")).toHaveText([
      "Fecha",
      "Comprensión",
      "PPM efectiva",
    ]);
    const filas = tabla.locator("tbody tr");
    await expect(filas).toHaveCount(4);
    for (const [i, [ef, comp]] of VISIBLES.entries()) {
      const celdas = filas.nth(i).getByRole("cell");
      await expect(celdas).toHaveCount(3);
      await expect(celdas.nth(0)).not.toBeEmpty();
      await expect(celdas.nth(1)).toHaveText(new RegExp(`^${comp}\\s?%$`));
      await expect(celdas.nth(2)).toHaveText(String(ef));
    }
    await expect(filas.nth(0).getByRole("cell").first()).toContainText("(punto de partida)");
    for (const i of [1, 2, 3])
      await expect(filas.nth(i).getByRole("cell").first()).not.toContainText("punto de partida");
  });

  test("con más de 8 lecturas fiables se ven solo las 8 últimas", async ({ page }) => {
    const muchas: SesionSembrada[] = Array.from({ length: 10 }, (_, i) => ({
      id: `x${i}`,
      creado_en: haceDias(12 - i),
      ppm: 300,
      ppm_efectiva: 101 + i * 10,
      comprension_pct: 80,
    }));
    await mateo(page, { xp_total: 100 }, muchas);
    await expect(grafico(page)).toHaveAccessibleName(etiquetaGrafico(8));
    await expect(columnas(page)).toHaveCount(8);
    await expect(columnas(page).first()).toContainText("121");
    await expect(columnas(page).last()).toContainText("191");
    const texto = await main(page).innerText();
    expect(texto).not.toMatch(/(^|\D)(101|111)(?!\d)/);
  });

  test("con una sola lectura, la etiqueta dice «tu última lectura»", async ({ page }) => {
    await mateo(page, { xp_total: 10 }, [LECTURAS[1] as SesionSembrada]);
    await expect(grafico(page)).toHaveAccessibleName(etiquetaGrafico(1));
    await expect(columnas(page)).toHaveCount(1);
  });

  for (const [caso, lecturas] of [
    ["sin lecturas", []],
    [
      "solo con lecturas automáticas o no fiables",
      LECTURAS.filter((s) => s.id === "auto" || s.id === "nofiable"),
    ],
  ] as [string, SesionSembrada[]][])
    test(`${caso}: el mensaje amable, sin gráfico, sin tabla y sin NaN`, async ({ page }) => {
      await mateo(page, {}, lecturas);
      await expect(main(page).getByText(MENSAJE_SIN_LECTURAS, { exact: true })).toBeVisible();
      await expect(grafico(page)).toHaveCount(0);
      await expect(columnas(page)).toHaveCount(0);
      await expect(tablaEvolucion(page)).toHaveCount(0);
      await expect(resumenTabla(page)).toHaveCount(0);
      expect(await main(page).innerText()).not.toMatch(/NaN|undefined|Infinity/);
    });
});

test.describe("Ajustes: navegación y contenido", () => {
  test("⚙ Ajustes abre /ajustes con el título y el foco; «← Perfil» vuelve", async ({ page }) => {
    await mateo(page);
    await irAAjustes(page);
    await focoEnTitulo(page);
    await expect(tituloAjustes(page)).toBeFocused();
    await volverAPerfil(page).click();
    await expect(page).toHaveURL(/\/perfil$/);
    await expect(tituloPerfil(page)).toBeVisible();
  });

  test("sin perfil activo, /ajustes lleva a la entrada", async ({ page }) => {
    await page.goto("/ajustes");
    await expect(bienvenida(page)).toBeVisible();
    await expect(page).not.toHaveURL(/\/ajustes$/);
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await page.goto("/ajustes");
    await expect(quienEres(page)).toBeVisible();
    await expect(tituloAjustes(page)).toHaveCount(0);
  });

  test("muestra los valores del perfil: tema, letra, meta, género y recordatorio", async ({
    page,
  }) => {
    await mateoEnAjustes(page, {
      tema: "oscuro",
      tamano_letra: "grande",
      meta_diaria_min: 15,
      genero_preferido: "misterio",
      recordatorio_respaldo: false,
    });
    expect(await elegidoEn(grupoTema(page))).toEqual(["Oscuro"]);
    expect(await elegidoEn(grupoLetraAjustes(page))).toEqual(["Grande"]);
    expect(await elegidoEn(grupoMetaAjustes(page))).toEqual(["15 min"]);
    await expect(grupoTema(page).getByRole("button")).toHaveText(["Automático", "Claro", "Oscuro"]);
    await expect(grupoLetraAjustes(page).getByRole("button")).toHaveText([
      "Pequeña",
      "Normal",
      "Grande",
    ]);
    await expect(grupoMetaAjustes(page).getByRole("button")).toHaveText([
      "5 min",
      "10 min",
      "15 min",
      "20 min",
    ]);
    await expect(selectGenero(page)).toHaveValue("misterio");
    await expect(interruptorRecordatorio(page)).not.toBeChecked();
  });

  test("el texto de privacidad, el acceso a Respaldo y «Borrar este perfil» al final", async ({
    page,
  }) => {
    await mateoEnAjustes(page);
    await expect(main(page).getByText(PRIVACIDAD, { exact: true })).toBeVisible();
    const borrar = accion(page, "Borrar este perfil");
    await expect(borrar).toBeVisible();
    // Es el último control de la pantalla.
    const ultimo = await page.evaluate(() => {
      const todos = [...document.querySelectorAll("main a, main button, main select, main input")];
      return todos.at(-1)?.textContent?.trim() ?? "";
    });
    expect(ultimo).toMatch(/Borrar este perfil/);
    await botonRespaldoAjustes(page).click();
    await expect(page).toHaveURL(/\/respaldo$/);
  });

  test("«Borrar este perfil» sigue en dos pasos: Cancelar no borra; Borrar sí", async ({
    page,
  }) => {
    await mateoEnAjustes(page);
    await abrirCuadroBorrar(page);
    await expect(cuadroBorrar(page)).toContainText("¿Borrar el perfil de Mateo?");
    await cuadroBorrar(page).getByRole("button", { name: "Cancelar" }).click();
    await expect(cuadroBorrar(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/ajustes$/);
    expect((await leerBase(page)).perfiles).toHaveLength(1);
    await abrirCuadroBorrar(page);
    await cuadroBorrar(page).getByRole("button", { name: "Borrar", exact: true }).click();
    await expect(bienvenida(page)).toBeVisible();
    expect((await leerBase(page)).perfiles).toHaveLength(0);
  });
});

test.describe("Ajustes: el tema", () => {
  test("Oscuro se aplica al instante, se guarda, avisa «Guardado» y sigue al recargar", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await mateoEnAjustes(page);
    await verFondo(page, FONDO_CLARO);
    expect(await temaEnHtml(page)).toBe("auto");
    await botonTema(page, "oscuro").click();
    await expect(botonTema(page, "oscuro")).toHaveAttribute("aria-pressed", "true");
    await expect(botonTema(page, "auto")).toHaveAttribute("aria-pressed", "false");
    await verFondo(page, FONDO_OSCURO);
    expect(await temaEnHtml(page)).toBe("oscuro");
    await expect(avisoGuardado(page)).toBeVisible();
    await expect.poll(async () => (await perfilGuardado(page)).tema).toBe("oscuro");
    // Toda la app: también la ruta.
    await irARuta(page);
    await verFondo(page, FONDO_OSCURO);
    await page.reload();
    await esperarRuta(page);
    await verFondo(page, FONDO_OSCURO);
    expect(await temaEnHtml(page)).toBe("oscuro");
  });

  test("Claro se aplica aunque el sistema esté oscuro, y sigue al recargar", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await mateoEnAjustes(page);
    await verFondo(page, FONDO_OSCURO);
    await botonTema(page, "claro").click();
    await verFondo(page, FONDO_CLARO);
    expect(await temaEnHtml(page)).toBe("claro");
    await expect.poll(async () => (await perfilGuardado(page)).tema).toBe("claro");
    await page.reload();
    await esperarRuta(page);
    await verFondo(page, FONDO_CLARO);
  });

  test("Automático sigue al sistema, también si el sistema cambia con la app abierta", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await mateoEnAjustes(page, { tema: "oscuro" });
    await verFondo(page, FONDO_OSCURO);
    await botonTema(page, "auto").click();
    await verFondo(page, FONDO_CLARO);
    expect(await temaEnHtml(page)).toBe("auto");
    await page.emulateMedia({ colorScheme: "dark" });
    await verFondo(page, FONDO_OSCURO);
    await page.emulateMedia({ colorScheme: "light" });
    await verFondo(page, FONDO_CLARO);
  });

  test("cada perfil tiene su tema: al cambiar de perfil se aplica el del otro; sin perfil, Automático", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await actualizarPerfil(page, idSembrado("Ana", 0), { tema: "oscuro" });
    await actualizarPerfil(page, idSembrado("Beto", 1), { tema: "claro" });
    await page.goto("/");
    await expect(quienEres(page)).toBeVisible();
    expect(await temaEnHtml(page)).toBe("auto");
    await verFondo(page, FONDO_OSCURO);
    await tarjeta(page, "Beto").click();
    await esperarRuta(page);
    await verFondo(page, FONDO_CLARO);
    await irAPerfil(page, "Beto");
    await accion(page, "Cambiar de perfil").click();
    await expect(quienEres(page)).toBeVisible();
    await tarjeta(page, "Ana").click();
    await esperarRuta(page);
    await verFondo(page, FONDO_OSCURO);
    expect(await temaEnHtml(page)).toBe("oscuro");
  });
});

test.describe("Ajustes y «Mi meta» guardan los mismos campos", () => {
  async function mateoConUnidad0(page: Page, cambios: Record<string, unknown> = {}) {
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    await sembrarProgreso(
      page,
      ID,
      ["u0-l1", "u0-l2", "u0-l3"].map((leccion_id) => ({ leccion_id, mejor_comprension: null })),
    );
    if (Object.keys(cambios).length) await actualizarPerfil(page, ID, cambios);
    await entrarComo(page, "Mateo");
  }

  test("letra, género y meta cambiados en Ajustes se ven en «Mi meta», en la ruta y en el lector", async ({
    page,
  }) => {
    await mateoConUnidad0(page);
    await irAAjustes(page);
    await botonLetra(page, "grande").click();
    await expect(botonLetra(page, "grande")).toHaveAttribute("aria-pressed", "true");
    await selectGenero(page).selectOption("aventura");
    await botonMeta(page, 10).click();
    await expect(botonMeta(page, 10)).toHaveAttribute("aria-pressed", "true");
    await expect(avisoGuardado(page)).toBeVisible();
    await expect
      .poll(async () => {
        const p = await perfilGuardado(page);
        return [p.tamano_letra, p.genero_preferido, p.meta_diaria_min];
      })
      .toEqual(["grande", "aventura", 10]);
    await irARuta(page);
    await verMeta(page, 0, 10);
    await nodo(page, "Mi meta", "hecha").click();
    await expect(page).toHaveURL(/\/leccion\/u0-l3$/);
    expect(await marcadas(page)).toEqual({
      genero: ["aventura"],
      minutos: [10],
      letra: ["grande"],
    });
    await page.goBack();
    await esperarRuta(page);
    await irAPerfil(page, "Mateo");
    await enlaceLector(page).click();
    await expect(tituloLector(page)).toBeVisible();
    expect(await estaElegida(opcionLetra(page, "grande"))).toBe(true);
  });

  test("lo guardado en «Mi meta» se ve en Ajustes", async ({ page }) => {
    await mateoConUnidad0(page);
    await irARuta(page);
    await nodo(page, "Mi meta", "hecha").click();
    await radioLetra(page, "pequena").check();
    await page.getByRole("radio", { name: /^Misterio/ }).check();
    await page.getByRole("radio", { name: /^15 minutos/ }).check();
    await page.getByRole("button", { name: "Guardar", exact: true }).click();
    await esperarRuta(page);
    await irAPerfil(page, "Mateo");
    await irAAjustes(page);
    expect(await elegidoEn(grupoLetraAjustes(page))).toEqual(["Pequeña"]);
    expect(await elegidoEn(grupoMetaAjustes(page))).toEqual(["15 min"]);
    await expect(selectGenero(page)).toHaveValue("misterio");
  });
});

test.describe("Ajustes: el recordatorio de respaldo", () => {
  test("apagado, el aviso de la ruta deja de aparecer (también al recargar); encendido, vuelve", async ({
    page,
  }) => {
    // Último respaldo hace 20 días y actividad después: la regla de los 14 días pide el aviso.
    await sembrarPerfiles(page, [{ apodo: "Mateo", conDatos: true }]);
    await actualizarPerfil(page, ID, {
      ultimo_respaldo: haceDias(20),
      ultima_actividad: await diaLocalHace(page, 1),
      recordatorio_respaldo: true,
    });
    await page.goto("/");
    await esperarRuta(page);
    await expect(recordatorioRuta(page)).toBeVisible();
    await irAPerfil(page, "Mateo");
    await irAAjustes(page);
    await expect(interruptorRecordatorio(page)).toBeChecked();
    await interruptorRecordatorio(page).click();
    await expect(interruptorRecordatorio(page)).not.toBeChecked();
    await expect(avisoGuardado(page)).toBeVisible();
    await expect.poll(async () => (await perfilGuardado(page)).recordatorio_respaldo).toBe(false);
    await irARuta(page);
    await expect(recordatorioRuta(page)).toHaveCount(0);
    await page.reload();
    await esperarRuta(page);
    await expect(recordatorioRuta(page)).toHaveCount(0);
    await irAPerfil(page, "Mateo");
    await irAAjustes(page);
    await interruptorRecordatorio(page).click();
    await expect(interruptorRecordatorio(page)).toBeChecked();
    await expect.poll(async () => (await perfilGuardado(page)).recordatorio_respaldo).toBe(true);
    await irARuta(page);
    await expect(recordatorioRuta(page)).toBeVisible();
  });

  test("encendido pero con un respaldo reciente (hace 3 días, sin actividad después), no hay aviso", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo", conDatos: true }]);
    await actualizarPerfil(page, ID, {
      ultimo_respaldo: haceDias(3),
      ultima_actividad: await diaLocalHace(page, 4),
      recordatorio_respaldo: true,
    });
    await page.goto("/");
    await esperarRuta(page);
    await expect(recordatorioRuta(page)).toHaveCount(0);
  });
});

test.describe("Ajustes: si el guardado falla", () => {
  test("el control vuelve al valor anterior y aparece «No se pudo guardar. Intenta de nuevo.»", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await simularCuotaLlena(page);
    await mateoEnAjustes(page);
    await cuotaLlena(page, true);

    await botonTema(page, "oscuro").click();
    await expect(alertaNoSePudo(page)).toBeVisible();
    await expect(botonTema(page, "auto")).toHaveAttribute("aria-pressed", "true");
    await expect(botonTema(page, "oscuro")).toHaveAttribute("aria-pressed", "false");
    await expect.poll(() => temaEnHtml(page)).toBe("auto");
    await verFondo(page, FONDO_CLARO);

    await botonMeta(page, 10).click();
    await expect(botonMeta(page, 5)).toHaveAttribute("aria-pressed", "true");
    await botonLetra(page, "grande").click();
    await expect(botonLetra(page, "normal")).toHaveAttribute("aria-pressed", "true");
    await selectGenero(page).selectOption("aventura");
    await expect(selectGenero(page)).toHaveValue("mezclar");
    await interruptorRecordatorio(page).click();
    await expect(interruptorRecordatorio(page)).toBeChecked();
    await expect(alertaNoSePudo(page).first()).toHaveText(NO_SE_PUDO);

    await cuotaLlena(page, false);
    expect(await perfilGuardado(page)).toMatchObject({
      tema: "auto",
      meta_diaria_min: 5,
      tamano_letra: "normal",
      genero_preferido: "mezclar",
      recordatorio_respaldo: true,
    });
    // Se puede volver a intentar.
    await botonTema(page, "oscuro").click();
    await expect(avisoGuardado(page)).toBeVisible();
    await verFondo(page, FONDO_OSCURO);
    await expect.poll(async () => (await perfilGuardado(page)).tema).toBe("oscuro");
  });
});

test.describe("Ajustes y Perfil: diseño, teclado y contraste", () => {
  for (const ancho of [320, 768, 1280])
    for (const tema of ["claro", "oscuro"] as const)
      test(`${ancho} px en tema ${tema}: sin desbordes y controles de 44 px o más`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: ancho, height: 800 });
        await mateoEnAjustes(page, { tema });
        await verFondo(page, tema === "oscuro" ? FONDO_OSCURO : FONDO_CLARO);
        const m = await medir(page, "main");
        expect(m.sx, "scroll horizontal").toBe(false);
        expect(m.chicos).toEqual([]);
        expect(m.fuera).toEqual([]);
        for (const g of [grupoTema(page), grupoLetraAjustes(page), grupoMetaAjustes(page)]) {
          const caja = await g.boundingBox();
          if (!caja) throw new Error("grupo sin caja");
          expect(caja.x).toBeGreaterThanOrEqual(-1);
          expect(caja.x + caja.width).toBeLessThanOrEqual(ancho + 1);
          for (const b of await g.getByRole("button").all()) {
            const r = await b.boundingBox();
            if (!r) throw new Error("botón sin caja");
            expect(r.height).toBeGreaterThanOrEqual(43.5);
            expect(r.width).toBeGreaterThanOrEqual(43.5);
            expect(r.x + r.width).toBeLessThanOrEqual(caja.x + caja.width + 1);
            // El texto del botón no se corta.
            expect(await b.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
          }
        }
        const sel = await selectGenero(page).boundingBox();
        expect(sel?.height ?? 0).toBeGreaterThanOrEqual(43.5);
        const sw = await interruptorRecordatorio(page).evaluate((e) => {
          const l = e.closest("label") ?? e;
          return l.getBoundingClientRect().height;
        });
        expect(sw).toBeGreaterThanOrEqual(43.5);
        // Perfil, con su gráfico, tampoco se desborda.
        await volverAPerfil(page).click();
        await expect(tituloPerfil(page)).toBeVisible();
        expect((await medir(page, "main")).sx).toBe(false);
      });

  test("todo se usa con el teclado: tema, letra, meta y recordatorio", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await mateoEnAjustes(page);
    const tab = async (objetivo: Locator) => {
      for (let i = 0; i < 40; i++) {
        if (await objetivo.evaluate((e) => e === document.activeElement).catch(() => false)) return;
        await page.keyboard.press("Tab");
      }
      await expect(objetivo).toBeFocused();
    };
    await tab(botonTema(page, "oscuro"));
    await page.keyboard.press("Enter");
    await expect(botonTema(page, "oscuro")).toHaveAttribute("aria-pressed", "true");
    await verFondo(page, FONDO_OSCURO);
    await tab(botonLetra(page, "grande"));
    await page.keyboard.press("Space");
    await expect(botonLetra(page, "grande")).toHaveAttribute("aria-pressed", "true");
    await tab(botonMeta(page, 20));
    await page.keyboard.press("Enter");
    await expect(botonMeta(page, 20)).toHaveAttribute("aria-pressed", "true");
    await tab(selectGenero(page));
    await tab(interruptorRecordatorio(page));
    await page.keyboard.press("Space");
    await expect(interruptorRecordatorio(page)).not.toBeChecked();
    await expect
      .poll(async () => {
        const p = await perfilGuardado(page);
        return [p.tema, p.tamano_letra, p.meta_diaria_min, p.recordatorio_respaldo];
      })
      .toEqual(["oscuro", "grande", 20, false]);
    // El foco se ve: algún contorno o sombra en el control enfocado.
    const marca = await interruptorRecordatorio(page).evaluate((e) => {
      const estilos = [getComputedStyle(e), getComputedStyle(e.closest("label") ?? e)];
      return estilos.some(
        (s) => (s.outlineStyle !== "none" && s.outlineWidth !== "0px") || s.boxShadow !== "none",
      );
    });
    expect(marca, "foco visible en el interruptor").toBe(true);
  });

  for (const tema of ["claro", "oscuro"] as const)
    test(`contraste AA (4,5:1) en tema ${tema}: Ajustes y Perfil`, async ({ page }) => {
      await mateo(page, { tema, xp_total: 60 }, LECTURAS);
      await verFondo(page, tema === "oscuro" ? FONDO_OSCURO : FONDO_CLARO);
      const perfil = [
        ...(await columnas(page).all()),
        cifras(page),
        main(page).getByRole("heading", { name: "Tu evolución" }),
      ];
      for (const l of perfil)
        expect(await contraste(l), await l.innerText()).toBeGreaterThanOrEqual(4.5);
      await irAAjustes(page);
      const ajustes = [
        tituloAjustes(page),
        ...(await grupoTema(page).getByRole("button").all()),
        ...(await grupoMetaAjustes(page).getByRole("button").all()),
        selectGenero(page),
        main(page).getByText(PRIVACIDAD, { exact: true }),
        accion(page, "Borrar este perfil"),
      ];
      for (const l of ajustes)
        expect(await contraste(l), await l.innerText()).toBeGreaterThanOrEqual(4.5);
      await botonMeta(page, 10).click();
      await expect(avisoGuardado(page)).toBeVisible();
      expect(await contraste(avisoGuardado(page))).toBeGreaterThanOrEqual(4.5);
      expect(await fondo(page)).toBe(tema === "oscuro" ? FONDO_OSCURO : FONDO_CLARO);
    });
});
