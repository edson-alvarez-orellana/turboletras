// @QA Bolt 013: aviso «No podemos guardar en este navegador» y modo temporal sin guardar.
// Selectores fijados para @Builder: ver e2e/ayudas-temporal.ts (aviso, botones y franja).
// En el modo temporal todo se navega con toques: `page.goto` o `reload` vacían la memoria.
// Bolt 017: «esperarInicio» (ayudas-temporal.ts) llega a la ruta y abre la pestaña Perfil con la
// barra (un toque, sin recargar); desde ahí siguen «Cambiar de perfil» y lo demás.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import {
  abrirImportar,
  armarArchivo,
  botonImportar,
  comoArchivo,
  elegirYVerResumen,
  listo,
  listoElSw,
  tituloImportar,
} from "./ayudas-importar";
import {
  abrirCuadroBorrar,
  accion,
  bienvenida,
  crearConLaInterfaz,
  leerBase,
  quienEres,
  sembrarPerfiles,
  tarjeta,
} from "./ayudas-perfiles";
import {
  anotarViolacionesCsp,
  botonEmpezarDeCero,
  botonRecuperar,
  prepararBaseDanada,
  simularFalloAlAbrir,
  tituloRecuperacion,
  vigilarProblemas,
} from "./ayudas-recuperacion";
import {
  guardarYDescargar,
  huellaDe,
  leerDescarga,
  respaldoGuardado,
  simularCompartir,
  tituloRespaldo,
} from "./ayudas-respaldo";
import {
  abrirEnTemporal,
  almacenReal,
  botonReintentarAviso,
  botonUsarSinGuardar,
  cerrarComoPersona,
  continuarAlInicio,
  crearAqui,
  crearOtro,
  crearPrimero,
  dejarGuardar,
  enlaceRespaldoFranja,
  entrarSinGuardar,
  esperarAviso,
  esperarInicio,
  franja,
  simularSinGuardar,
  TECNICO_TEMPORAL,
  tituloAviso,
  type VarianteSinGuardar,
  vigilarDialogos,
} from "./ayudas-temporal";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

const VARIANTES: VarianteSinGuardar[] = ["sin_api", "security_error"];
const crearTitulo = (page: Page) => page.getByRole("heading", { level: 2, name: "Crea tu perfil" });

/** Ningún mensaje de error de datos en pantalla. */
async function sinErroresDeDatos(page: Page) {
  await expect(page.getByText(/No se pudo|no deja guardar|prueba de nuevo/i)).toHaveCount(0);
  await expect(page.getByText(TECNICO_TEMPORAL)).toHaveCount(0);
}

/** Sin la base de la app en el IndexedDB real ni nada en localStorage. */
async function nadaGuardado(page: Page) {
  const real = await almacenReal(page.context());
  expect(real.bases).not.toContain("lectura_datos");
  expect(real.bases.filter((b) => !b.startsWith("workbox"))).toEqual([]);
  expect(real.local).toBe(0);
}

/** Desde el inicio: franja → «Guardar un respaldo» → Respaldo → guarda y devuelve el archivo. */
async function guardarDesdeLaFranja(page: Page) {
  await enlaceRespaldoFranja(page).click();
  await expect(page).toHaveURL(/\/respaldo$/);
  await expect(tituloRespaldo(page)).toBeVisible();
  const descarga = await guardarYDescargar(page);
  await expect(respaldoGuardado(page)).toBeVisible();
  return leerDescarga(descarga);
}

/** Desde la Bienvenida: «Ya tengo un respaldo» → resumen → Importar → «¡Listo!» → Continuar. */
async function importarDesdeBienvenida(
  page: Page,
  archivo: ReturnType<typeof comoArchivo>,
  apodo: string,
) {
  await accion(page, "Ya tengo un respaldo").click();
  await expect(tituloImportar(page)).toBeVisible();
  await elegirYVerResumen(page, archivo, apodo);
  await botonImportar(page).click();
  await expect(listo(page)).toBeVisible();
  await accion(page, "Continuar").click();
}

test.describe("el aviso «No podemos guardar en este navegador»", () => {
  for (const variante of VARIANTES) {
    for (const ruta of ["/", "/inicio", "/crear", "/importar", "/?perfil=id-ana"]) {
      test(`${variante}: en «${ruta}» sale el aviso con foco y alerta, sin la pantalla pedida ni la recuperación`, async ({
        page,
      }) => {
        const problemas = vigilarProblemas(page);
        await simularSinGuardar(page, variante);
        await page.goto(ruta);
        await esperarAviso(page);
        const principal = page.getByRole("main");
        // Explica la causa probable y qué se pierde, sin texto técnico.
        await expect(principal).toContainText(/privada/i);
        await expect(principal).toContainText(/pierd|perd/i);
        await expect(page.getByText(TECNICO_TEMPORAL)).toHaveCount(0);
        // Ni la ruta pedida, ni la recuperación, ni el modo temporal (no se activa solo).
        await expect(bienvenida(page)).toHaveCount(0);
        await expect(crearTitulo(page)).toHaveCount(0);
        await expect(tituloImportar(page)).toHaveCount(0);
        await expect(tituloRecuperacion(page)).toHaveCount(0);
        await expect(franja(page)).toHaveCount(0);
        expect(problemas).toEqual([]);
      });
    }

    test(`${variante}: «Reintentar» si sigue sin poder guardar → el texto cambia y dice que sigue`, async ({
      page,
    }) => {
      await simularSinGuardar(page, variante);
      await page.goto("/");
      await esperarAviso(page);
      const principal = page.getByRole("main");
      const antes = await principal.innerText();
      await botonReintentarAviso(page).click();
      await expect
        .poll(async () => {
          const t = await principal.innerText();
          return t !== antes && /sigue/i.test(t);
        })
        .toBe(true);
      await expect(tituloAviso(page)).toBeVisible();
      await expect(botonUsarSinGuardar(page)).toBeVisible();
      await expect(botonReintentarAviso(page)).toBeVisible();
      await expect(botonEmpezarDeCero(page)).toHaveCount(0);
      await expect(franja(page)).toHaveCount(0);
    });
  }

  test("«Reintentar» cuando ya deja guardar → entrada normal con los perfiles guardados, sin franja", async ({
    page,
    context,
  }) => {
    // Un perfil guardado de verdad, sembrado desde otra pestaña sin simulación.
    const semilla = await context.newPage();
    await sembrarPerfiles(semilla, [{ apodo: "Mateo" }]);
    await semilla.close();

    await simularSinGuardar(page, "security_error");
    await page.goto("/");
    await esperarAviso(page);
    await dejarGuardar(page);
    await botonReintentarAviso(page).click();
    await esperarInicio(page, "Mateo");
    await expect(tituloAviso(page)).toHaveCount(0);
    await expect(franja(page)).toHaveCount(0);
  });

  test("«Reintentar» cuando ya deja guardar y no hay perfiles → Bienvenida normal, sin franja", async ({
    page,
  }) => {
    await simularSinGuardar(page, "security_error");
    await page.goto("/crear");
    await esperarAviso(page);
    await dejarGuardar(page);
    await botonReintentarAviso(page).click();
    await expect(bienvenida(page)).toBeVisible();
    await expect(franja(page)).toHaveCount(0);
  });
});

test.describe("«Usar sin guardar»", () => {
  for (const variante of VARIANTES) {
    test(`${variante}: Bienvenida y franja fija en todas las pantallas; el enlace de respaldo solo con perfil activo`, async ({
      page,
    }) => {
      const problemas = vigilarProblemas(page);
      await simularSinGuardar(page, variante);
      await page.goto("/");
      await esperarAviso(page);
      await entrarSinGuardar(page);
      await expect(franja(page)).toHaveCount(1);
      await expect(franja(page)).toContainText("Modo sin guardar");
      await expect(franja(page)).toContainText(/al cerrar esta pestaña se pierde/i);
      // No se puede cerrar.
      await expect(franja(page).getByRole("button")).toHaveCount(0);
      // Sin perfil activo, no hay nada que respaldar.
      await expect(enlaceRespaldoFranja(page)).toHaveCount(0);

      await accion(page, "Empezar").click();
      await expect(crearTitulo(page)).toBeVisible();
      await expect(franja(page)).toBeVisible();
      await expect(enlaceRespaldoFranja(page)).toHaveCount(0);

      await crearAqui(page, "Ana");
      await expect(franja(page)).toBeVisible();
      await continuarAlInicio(page, "Ana");
      await expect(franja(page)).toBeVisible();
      await expect(enlaceRespaldoFranja(page)).toBeVisible();

      await enlaceRespaldoFranja(page).click();
      await expect(page).toHaveURL(/\/respaldo$/);
      await expect(tituloRespaldo(page)).toBeVisible();
      await expect(franja(page)).toBeVisible();

      await accion(page, "← Volver").click();
      await esperarInicio(page, "Ana");
      await crearOtro(page, "Beto");
      await accion(page, "Cambiar de perfil").click();
      await expect(quienEres(page)).toBeVisible();
      await expect(franja(page)).toBeVisible();

      await accion(page, "Ya tengo un respaldo").click();
      await expect(tituloImportar(page)).toBeVisible();
      await expect(franja(page)).toBeVisible();
      await expect(franja(page)).toHaveCount(1);
      await sinErroresDeDatos(page);
      expect(problemas).toEqual([]);
    });
  }

  test("crear, elegir, cambiar y borrar perfiles con las reglas de siempre y sin errores", async ({
    page,
  }) => {
    const problemas = vigilarProblemas(page);
    await simularSinGuardar(page, "security_error");
    await abrirEnTemporal(page);

    await accion(page, "Empezar").click();
    // Reglas del apodo: de 2 a 16 letras.
    const listoBoton = page.getByRole("button", { name: "Listo" });
    await page.getByLabel("Tu apodo").fill("A");
    await expect(listoBoton).toBeDisabled();
    await page.getByLabel("Tu apodo").fill("Diecisieteletrasx");
    await expect(listoBoton).toBeDisabled();
    await crearAqui(page, "Ana");
    await continuarAlInicio(page, "Ana");

    await crearOtro(page, "Beto"); // con un solo perfil, «Cambiar de perfil» lleva a crear
    // Elegir: los dos están; se entra como Ana.
    await accion(page, "Cambiar de perfil").click();
    await expect(quienEres(page)).toBeVisible();
    await expect(tarjeta(page, "Ana")).toBeVisible();
    await expect(tarjeta(page, "Beto")).toBeVisible();
    await tarjeta(page, "Ana").click();
    await esperarInicio(page, "Ana");

    // Apodo repetido (otra forma de escribirlo): avisa y no crea.
    await accion(page, "Cambiar de perfil").click();
    await accion(page, /Nuevo perfil/).click();
    await page.getByLabel("Tu apodo").fill(" bétO ");
    await listoBoton.click();
    await expect(
      page.getByText("Ya hay un perfil con ese apodo en este dispositivo"),
    ).toBeVisible();
    await expect(crearTitulo(page)).toBeVisible();

    // Volver a la entrada y entrar como Ana para borrarla.
    await accion(page, "← Volver").click();
    await expect(quienEres(page)).toBeVisible();
    await tarjeta(page, "Ana").click();
    await esperarInicio(page, "Ana");
    const d = await abrirCuadroBorrar(page);
    await d.getByRole("button", { name: "Borrar", exact: true }).click();
    // Queda solo Beto: la entrada entra directo con él.
    await esperarInicio(page, "Beto");
    await accion(page, "Cambiar de perfil").click();
    await expect(crearTitulo(page)).toBeVisible(); // con un solo perfil no hay a quién elegir
    await expect(franja(page)).toBeVisible();
    await sinErroresDeDatos(page);
    expect(problemas).toEqual([]);
  });

  test("hasta 8 perfiles: con 7 importados se crea el octavo y el noveno no", async ({ page }) => {
    await simularSinGuardar(page, "sin_api");
    await abrirEnTemporal(page);
    const siete = Array.from({ length: 7 }, (_, i) => ({
      id: `f${i + 1}`,
      apodo: `Perfil${i + 1}`,
    }));
    await importarDesdeBienvenida(page, comoArchivo(armarArchivo(siete)), "Perfil1");
    await expect(quienEres(page)).toBeVisible();
    await accion(page, /Nuevo perfil/).click();
    await expect(page.getByText(/máximo de/i)).toHaveCount(0);
    await crearAqui(page, "Octavo");
    await continuarAlInicio(page, "Octavo");

    await accion(page, "Cambiar de perfil").click();
    await accion(page, /Nuevo perfil/).click();
    await expect(page.getByText(/máximo/i).first()).toBeVisible();
    await page.getByLabel("Tu apodo").fill("Noveno");
    const listoBoton = page.getByRole("button", { name: "Listo" });
    if (await listoBoton.isEnabled()) await listoBoton.click();
    await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toHaveCount(0);
    await accion(page, "← Volver").click();
    await expect(quienEres(page)).toBeVisible();
    await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(8);
    await expect(tarjeta(page, "Noveno")).toHaveCount(0);
  });

  test("un apodo con marcas se muestra como texto", async ({ page }) => {
    await simularSinGuardar(page, "security_error");
    await abrirEnTemporal(page);
    await crearPrimero(page, "<b>Hola</b>");
    await expect(page.getByText("<b>Hola</b>", { exact: true })).toBeVisible();
    await expect(page.locator("main b").filter({ hasText: /^Hola$/ })).toHaveCount(0);
  });

  test("doble toque en «Usar sin guardar»: una sola memoria y una sola franja", async ({
    page,
  }) => {
    const problemas = vigilarProblemas(page);
    await simularSinGuardar(page, "security_error");
    await page.goto("/");
    await esperarAviso(page);
    // Dos activaciones seguidas, antes de que la pantalla cambie.
    await botonUsarSinGuardar(page).evaluate((b) => {
      (b as HTMLElement).click();
      (b as HTMLElement).click();
    });
    await expect(bienvenida(page)).toBeVisible();
    await expect(bienvenida(page)).toHaveCount(1);
    await expect(franja(page)).toHaveCount(1);
    await crearPrimero(page, "Ana");
    await page.waitForTimeout(500);
    await crearOtro(page, "Beto");
    // Lo creado antes sigue en la misma memoria.
    await accion(page, "Cambiar de perfil").click();
    await expect(quienEres(page)).toBeVisible();
    await expect(tarjeta(page, "Ana")).toBeVisible();
    await expect(tarjeta(page, "Beto")).toBeVisible();
    expect(problemas).toEqual([]);
  });
});

test.describe("la memoria es de la pestaña", () => {
  test("recargar → vuelve el aviso, los perfiles ya no están y nada quedó guardado", async ({
    page,
  }) => {
    vigilarDialogos(page); // acepta el aviso de salida si lo hay
    await simularSinGuardar(page, "security_error");
    await abrirEnTemporal(page);
    await crearPrimero(page, "Ana");
    await page.reload();
    await esperarAviso(page);
    await expect(franja(page)).toHaveCount(0);
    await entrarSinGuardar(page);
    // Sin perfiles: la Bienvenida (con perfiles, la entrada iría al inicio o a «¿Quién eres?»).
    await expect(page.getByText("Ana", { exact: true })).toHaveCount(0);
    await nadaGuardado(page);
  });

  test("otra pestaña muestra su propio aviso y no ve los perfiles de esta", async ({
    page,
    context,
  }) => {
    await simularSinGuardar(page, "security_error");
    await abrirEnTemporal(page);
    await crearPrimero(page, "Ana");

    const otra = await context.newPage();
    await simularSinGuardar(otra, "security_error");
    await otra.goto("/");
    await esperarAviso(otra);
    await entrarSinGuardar(otra);
    await expect(otra.getByText("Ana", { exact: true })).toHaveCount(0);
    await crearPrimero(otra, "Ana"); // el apodo está libre en esa memoria
    await otra.close();

    // La primera sigue con lo suyo.
    await expect(page.getByRole("main").getByText("Ana", { exact: true })).toBeVisible();
    await expect(franja(page)).toBeVisible();
    await nadaGuardado(page);
  });

  test("sin conexión tras la primera carga, «Usar sin guardar» funciona igual", async ({
    page,
    context,
  }) => {
    const problemas = vigilarProblemas(page);
    await simularSinGuardar(page, "security_error");
    await listoElSw(page);
    await context.setOffline(true);
    await page.reload();
    await esperarAviso(page);
    await entrarSinGuardar(page);
    await crearPrimero(page, "Ana");
    await expect(franja(page)).toBeVisible();
    await expect(enlaceRespaldoFranja(page)).toBeVisible();
    await sinErroresDeDatos(page);
    expect(problemas).toEqual([]);
  });
});

test.describe("respaldo en el modo temporal", () => {
  test("guardar desde la franja da un archivo válido que se importa en un navegador normal", async ({
    page,
    context,
  }) => {
    await simularCompartir(page, "sin");
    await simularSinGuardar(page, "security_error");
    await abrirEnTemporal(page);
    await crearPrimero(page, "Ana");
    const { texto, archivo } = await guardarDesdeLaFranja(page);
    expect(archivo.formato).toBe("lectura-respaldo");
    expect(archivo.version_formato).toBe(2); // Bolt 024 (D-44)
    expect(archivo.integridad.algoritmo).toBe("SHA-256");
    expect(archivo.integridad.huella).toBe(huellaDe(archivo));
    expect(archivo.perfiles.map((p) => p.perfil.apodo)).toEqual(["Ana"]);
    const id = archivo.perfiles[0]?.perfil.id;
    await nadaGuardado(page);

    // En otra pestaña sin simulación (el navegador sí guarda).
    const normal = await context.newPage();
    await abrirImportar(normal);
    await expect(franja(normal)).toHaveCount(0);
    await elegirYVerResumen(normal, comoArchivo(texto), "Ana");
    await botonImportar(normal).click();
    await expect(listo(normal)).toBeVisible();
    const base = await leerBase(normal);
    expect(base.perfiles.map((p) => [p.id, p.apodo])).toEqual([[id, "Ana"]]);
    await normal.close();
  });

  test("importar desde la Bienvenida carga los perfiles en la memoria y se pueden usar", async ({
    page,
  }) => {
    await simularSinGuardar(page, "sin_api");
    await abrirEnTemporal(page);
    const archivo = armarArchivo([
      { id: "f1", apodo: "Ana" },
      { id: "f2", apodo: "Beto", sesiones: 3, medallas: 2 },
    ]);
    await importarDesdeBienvenida(page, comoArchivo(archivo), "Ana");
    await expect(quienEres(page)).toBeVisible();
    await expect(tarjeta(page, "Ana")).toBeVisible();
    await expect(tarjeta(page, "Beto")).toBeVisible();
    await tarjeta(page, "Beto").click();
    await esperarInicio(page, "Beto");
    await expect(franja(page)).toBeVisible();
    await expect(enlaceRespaldoFranja(page)).toBeVisible();
    await nadaGuardado(page);
  });
});

test.describe("aviso al salir (beforeunload)", () => {
  test("con un perfil nunca respaldado, cerrar la pestaña pide el aviso del navegador", async ({
    page,
  }) => {
    const dialogos = vigilarDialogos(page);
    await simularSinGuardar(page, "security_error");
    await abrirEnTemporal(page);
    await crearPrimero(page, "Ana");
    await cerrarComoPersona(page);
    expect(dialogos).toContain("beforeunload");
  });

  test("con un perfil sin respaldar, recargar también lo pide", async ({ page }) => {
    const dialogos = vigilarDialogos(page);
    await simularSinGuardar(page, "security_error");
    await abrirEnTemporal(page);
    await crearPrimero(page, "Ana");
    await page.reload();
    expect(dialogos).toContain("beforeunload");
    await esperarAviso(page);
  });

  test("sin perfiles no se pide nada", async ({ page }) => {
    const dialogos = vigilarDialogos(page);
    await simularSinGuardar(page, "security_error");
    await abrirEnTemporal(page);
    await accion(page, "Empezar").click(); // interactúa con la página (el navegador lo exige)
    await expect(crearTitulo(page)).toBeVisible();
    await cerrarComoPersona(page);
    expect(dialogos).toEqual([]);
  });

  test("después de guardar el respaldo de todos, no se pide nada", async ({ page }) => {
    const dialogos = vigilarDialogos(page);
    await simularCompartir(page, "sin");
    await simularSinGuardar(page, "security_error");
    await abrirEnTemporal(page);
    await crearPrimero(page, "Ana");
    await guardarDesdeLaFranja(page);
    await cerrarComoPersona(page);
    expect(dialogos).toEqual([]);
  });

  test("si solo un perfil de dos quedó respaldado, se sigue pidiendo", async ({ page }) => {
    const dialogos = vigilarDialogos(page);
    await simularCompartir(page, "sin");
    await simularSinGuardar(page, "security_error");
    await abrirEnTemporal(page);
    await crearPrimero(page, "Ana");
    await crearOtro(page, "Beto");
    await guardarDesdeLaFranja(page); // «Solo este perfil» (Beto), la opción por defecto
    await cerrarComoPersona(page);
    expect(dialogos).toContain("beforeunload");
  });

  for (const caso of [
    { actividad: "2026-12-04", pide: false, nombre: "actividad anterior al respaldo" },
    { actividad: "2026-12-06", pide: true, nombre: "actividad posterior al respaldo" },
  ]) {
    test(`perfiles importados (${caso.nombre}): ${caso.pide ? "se pide" : "no se pide"}`, async ({
      page,
    }) => {
      const dialogos = vigilarDialogos(page);
      await simularSinGuardar(page, "security_error");
      await abrirEnTemporal(page);
      // Exportado el 2026-12-05: el perfil importado queda respaldado en esa fecha.
      const archivo = armarArchivo([{ id: "f1", apodo: "Ana", ultima_actividad: caso.actividad }]);
      await importarDesdeBienvenida(page, comoArchivo(archivo), "Ana");
      await esperarInicio(page, "Ana");
      await cerrarComoPersona(page);
      if (caso.pide) expect(dialogos).toContain("beforeunload");
      else expect(dialogos).toEqual([]);
    });
  }

  test("en el modo normal nunca se pide, aunque haya un perfil sin respaldar, y no hay franja", async ({
    page,
  }) => {
    const dialogos = vigilarDialogos(page);
    await crearConLaInterfaz(page, "Mateo");
    await expect(franja(page)).toHaveCount(0);
    await continuarAlInicio(page, "Mateo");
    await expect(franja(page)).toHaveCount(0);
    await page.reload();
    await esperarInicio(page, "Mateo");
    await accion(page, "Cambiar de perfil").click(); // interactúa de nuevo tras recargar
    await expect(crearTitulo(page)).toBeVisible();
    await cerrarComoPersona(page);
    expect(dialogos).toEqual([]);
  });
});

test.describe("el modo temporal nunca se activa solo", () => {
  test("navegador normal: ni aviso ni franja, en ninguna pantalla", async ({ page }) => {
    await page.goto("/");
    await expect(bienvenida(page)).toBeVisible();
    await expect(tituloAviso(page)).toHaveCount(0);
    await expect(botonUsarSinGuardar(page)).toHaveCount(0);
    await expect(franja(page)).toHaveCount(0);
    await crearConLaInterfaz(page, "Mateo");
    await continuarAlInicio(page, "Mateo");
    await expect(franja(page)).toHaveCount(0);
    expect((await leerBase(page)).perfiles.map((p) => p.apodo)).toEqual(["Mateo"]);
  });

  test("sin poder guardar, el aviso espera a que la persona elija", async ({ page }) => {
    await simularSinGuardar(page, "security_error");
    await page.goto("/");
    await esperarAviso(page);
    await page.waitForTimeout(1500);
    await expect(tituloAviso(page)).toBeVisible();
    await expect(franja(page)).toHaveCount(0);
    await expect(bienvenida(page)).toHaveCount(0);
  });

  test("un fallo pasajero al abrir no ofrece el modo temporal", async ({ page }) => {
    await simularFalloAlAbrir(page);
    await page.goto("/");
    await expect(botonReintentarAviso(page)).toBeVisible();
    await expect(tituloAviso(page)).toHaveCount(0);
    await expect(botonUsarSinGuardar(page)).toHaveCount(0);
    await expect(franja(page)).toHaveCount(0);
  });

  test("una base dañada sigue mostrando la recuperación, no el modo temporal", async ({ page }) => {
    await prepararBaseDanada(page);
    await page.goto("/");
    await expect(tituloRecuperacion(page)).toBeVisible();
    await expect(botonRecuperar(page)).toBeVisible();
    await expect(tituloAviso(page)).toHaveCount(0);
    await expect(botonUsarSinGuardar(page)).toHaveCount(0);
  });
});

test.describe("privacidad y CSP en el modo temporal", () => {
  for (const variante of VARIANTES) {
    test(`${variante}: con las cabeceras reales, sin violaciones de CSP, errores, texto técnico ni pedidos externos`, async ({
      page,
      context,
    }) => {
      const sitio = await servirDistConCabeceras();
      try {
        const ajenas: string[] = [];
        context.on("request", (r) => {
          if (!r.url().startsWith(sitio.url) && !/^(data|blob):/.test(r.url()))
            ajenas.push(r.url());
        });
        const problemas = vigilarProblemas(page);
        vigilarDialogos(page);
        await anotarViolacionesCsp(page);
        await simularCompartir(page, "sin");
        await simularSinGuardar(page, variante);

        await page.goto(`${sitio.url}/`);
        await esperarAviso(page);
        await expect(page.getByText(TECNICO_TEMPORAL)).toHaveCount(0);
        await botonReintentarAviso(page).click();
        await expect(page.getByRole("main")).toContainText(/sigue/i);
        await entrarSinGuardar(page);
        await crearPrimero(page, "Ana");
        const { texto } = await guardarDesdeLaFranja(page);
        await sinErroresDeDatos(page);

        // Otra vuelta: recargar y recuperar lo guardado con «Ya tengo un respaldo».
        await page.reload();
        await esperarAviso(page);
        await entrarSinGuardar(page);
        await importarDesdeBienvenida(page, comoArchivo(texto), "Ana");
        await esperarInicio(page, "Ana");
        await sinErroresDeDatos(page);

        expect(problemas).toEqual([]);
        expect(ajenas).toEqual([]);
      } finally {
        await sitio.cerrar();
      }
    });
  }
});

test.describe("el código de la memoria se carga solo cuando hace falta", () => {
  const dist = join(process.cwd(), "dist");
  // Textos que solo están en fake-indexeddb (sobreviven a la minificación).
  const MARCAS = [
    "error in versionchange transaction - not sure if anything needs to be done here",
    "Cannot have an array key path in an object store with a key generator",
  ];
  const tieneMarca = (t: string) => MARCAS.some((m) => t.includes(m));
  const assets = () => readdirSync(join(dist, "assets")).filter((f) => f.endsWith(".js"));

  test("no está en la carga inicial, sí en un archivo aparte y en el precaché sin conexión", () => {
    const html = readFileSync(join(dist, "index.html"), "utf8");
    const iniciales = [...html.matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g)].map(
      (m) => m[1] as string,
    );
    expect(iniciales.length).toBeGreaterThan(0);
    for (const f of iniciales)
      expect(tieneMarca(readFileSync(join(dist, "assets", f), "utf8")), f).toBe(false);

    const conMemoria = assets().filter((f) =>
      tieneMarca(readFileSync(join(dist, "assets", f), "utf8")),
    );
    expect(conMemoria.length).toBeGreaterThan(0);
    const sw = readFileSync(join(dist, "sw.js"), "utf8");
    for (const f of conMemoria) expect(sw, f).toContain(f);
  });

  test("en el modo normal la página no lo descarga", async ({ page }) => {
    const conMemoria = assets().filter((f) =>
      tieneMarca(readFileSync(join(dist, "assets", f), "utf8")),
    );
    expect(conMemoria.length).toBeGreaterThan(0);
    const pedidos: string[] = [];
    page.on("request", (r) => pedidos.push(r.url()));
    await crearConLaInterfaz(page, "Mateo");
    await continuarAlInicio(page, "Mateo");
    for (const f of conMemoria)
      expect(
        pedidos.some((u) => u.endsWith(f)),
        f,
      ).toBe(false);
  });
});

test.describe("Chrome con los datos del sitio bloqueados", () => {
  test("«UnknownError: The user denied permission…» al abrir → el aviso, y se puede usar sin guardar", async ({
    page,
  }) => {
    const problemas = vigilarProblemas(page);
    // Como lo hace Chrome: la petición de apertura termina en onerror con ese UnknownError.
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => {
        const peticion = {
          error: new DOMException(
            "The user denied permission to access the database.",
            "UnknownError",
          ),
          result: undefined,
          transaction: null,
          readyState: "done",
          onerror: null as null | ((ev: Event) => void),
          onsuccess: null,
          onupgradeneeded: null,
          onblocked: null,
          addEventListener: () => {},
          removeEventListener: () => {},
        };
        setTimeout(() => peticion.onerror?.(new Event("error")));
        return peticion as unknown as IDBOpenDBRequest;
      };
    });
    await page.goto("/crear");
    await esperarAviso(page);
    await expect(page.getByText(TECNICO_TEMPORAL)).toHaveCount(0);
    await entrarSinGuardar(page);
    await crearPrimero(page, "Ana");
    await expect(franja(page)).toBeVisible();
    expect(problemas).toEqual([]);
  });
});
