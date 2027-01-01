// @QA Bolt 010, historia 1: guardar un respaldo del perfil o de todos (pantalla, descarga real, compartir).
// Bolt 017: «Guardar un respaldo» pasó del inicio a la pestaña Perfil; las ayudas abren Perfil primero.
// Bolt 018: «¡Perfil creado!» ya no tiene «Continuar»; aquí se usa el enlace «Más tarde», que lleva
// a la ruta como antes («Ir al punto de partida» abre el test).
import { expect, test } from "@playwright/test";
import {
  accion,
  bienvenida,
  crearConLaInterfaz,
  focoEnTitulo,
  quienEres,
  romperBase,
  sembrarPerfiles,
} from "./ayudas-perfiles";
import {
  abrirRespaldo,
  botonGuardar,
  botonRespaldoInicio,
  cambiarModoCompartir,
  guardarYDescargar,
  hoyLocal,
  huellaDe,
  irARespaldo,
  leerDescarga,
  liberarCompartir,
  llamadasCompartir,
  nombreSugerido,
  radioSolo,
  radioTodos,
  respaldoGuardado,
  respaldosPorApodo,
  sembrarConDatosReales,
  simularCompartir,
  sinCryptoSubtle,
  tituloRespaldo,
} from "./ayudas-respaldo";
import { esperarRuta, irAPerfil } from "./ayudas-ruta";

const FORMA_FECHA = /\d{4}-\d{2}-\d{2}/;

test.describe("pantalla Respaldo", () => {
  test("la pestaña Perfil ofrece «Guardar un respaldo» y lleva a /respaldo", async ({ page }) => {
    await simularCompartir(page, "sin");
    await crearConLaInterfaz(page, "Mateo");
    await accion(page, "Más tarde").click();
    // Bolt 017: /inicio es la ruta; el botón vive en la pestaña Perfil.
    await esperarRuta(page);
    await irAPerfil(page, "Mateo");
    await expect(botonRespaldoInicio(page)).toBeVisible();
    await botonRespaldoInicio(page).click();
    await expect(page).toHaveURL(/\/respaldo$/);
    await expect(tituloRespaldo(page)).toBeVisible();
  });

  test("muestra último respaldo «Nunca», qué contiene, aviso de privacidad, elección y nombre sugerido", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Mateo"]);
    await irARespaldo(page, "Mateo");

    const main = page.getByRole("main");
    await expect(main.getByText(/Último respaldo/i).first()).toBeVisible();
    await expect(main.getByText("Nunca", { exact: false }).first()).toBeVisible();
    await expect(main.getByText(/Qué contiene el archivo/i)).toBeVisible();
    await expect(main.getByText(/no lo envía a ningún lado/i)).toBeVisible();
    await expect(radioSolo(page)).toBeChecked();
    await expect(radioTodos(page)).toBeVisible();
    await expect(main.getByText(/Todos los perfiles de este equipo \(1\)/)).toBeVisible();
    await expect(nombreSugerido(page)).toHaveText(
      new RegExp(`^lectura-respaldo-mateo-${FORMA_FECHA.source}\\.json$`),
    );
    await expect(botonGuardar(page)).toBeVisible();
    await focoEnTitulo(page);
  });

  test("cambiar entre «Solo este perfil» y «Todos…» cambia el nombre (apodo sin tildes, minúsculas, guiones; fecha local)", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Ñandú Pérez", "Beto"]);
    await irARespaldo(page, "Ñandú Pérez");
    const hoy = await hoyLocal(page);

    await expect(nombreSugerido(page)).toHaveText(`lectura-respaldo-nandu-perez-${hoy}.json`);
    await radioTodos(page).check();
    await expect(nombreSugerido(page)).toHaveText(`lectura-respaldo-todos-${hoy}.json`);
    await radioSolo(page).check();
    await expect(nombreSugerido(page)).toHaveText(`lectura-respaldo-nandu-perez-${hoy}.json`);
  });

  test("con 8 perfiles la etiqueta dice (8) y el respaldo de todos trae los ocho", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    const apodos = Array.from({ length: 8 }, (_, i) => `Perfil${i + 1}`);
    await sembrarConDatosReales(page, apodos);
    await irARespaldo(page, "Perfil1");
    await expect(page.getByText(/Todos los perfiles de este equipo \(8\)/)).toBeVisible();
    await radioTodos(page).check();
    const { archivo } = await leerDescarga(await guardarYDescargar(page));
    expect(archivo.perfiles).toHaveLength(8);
    expect(archivo.perfiles.map((p) => p.perfil.apodo).sort()).toEqual([...apodos].sort());
    await expect(respaldoGuardado(page)).toBeVisible();
    const marcas = await respaldosPorApodo(page);
    expect(Object.values(marcas).every((m) => m !== null)).toBe(true);
  });

  test("sin perfil activo, entrar a /respaldo vuelve a la entrada «/» (sin perfiles: Bienvenida)", async ({
    page,
  }) => {
    await page.goto("/respaldo");
    await expect(bienvenida(page)).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });

  test("sin perfil activo y con varios perfiles, /respaldo termina en «¿Quién eres?» en «/»", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await page.goto("/respaldo");
    await expect(quienEres(page)).toBeVisible();
    await expect(page).toHaveURL(/\/(elegir)?$/);
    await expect(tituloRespaldo(page)).toHaveCount(0);
  });
});

test.describe("guardar con descarga directa (Chromium real)", () => {
  test("«Solo este perfil»: descarga un JSON válido, con el formato 5.4, sin apodo_normalizado y con huella correcta", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Ana", "Beto"]);
    await irARespaldo(page, "Ana");
    const hoy = await hoyLocal(page);

    const descarga = await guardarYDescargar(page);
    expect(descarga.suggestedFilename()).toBe(`lectura-respaldo-ana-${hoy}.json`);
    const { texto, archivo } = await leerDescarga(descarga);

    expect(archivo.formato).toBe("lectura-respaldo");
    // Bolt 024 (D-44): formato y esquema 2, con los resultados de los juegos de cada perfil.
    expect(archivo.version_formato).toBe(2);
    expect(archivo.version_esquema).toBe(2);
    expect(archivo.app).toMatch(/^\d+\.\d+\.\d+/);
    expect(new Date(archivo.exportado_en).toISOString()).toBe(archivo.exportado_en);
    expect(Math.abs(Date.now() - new Date(archivo.exportado_en).getTime())).toBeLessThan(120_000);
    expect(archivo.perfiles).toHaveLength(1);
    const p = archivo.perfiles[0];
    expect(p?.perfil.apodo).toBe("Ana");
    expect(p?.progreso_leccion).toHaveLength(2);
    expect(p?.sesiones).toHaveLength(2);
    expect(p?.respuestas).toHaveLength(3);
    expect(p?.medallas_perfil).toHaveLength(2);
    expect(p?.resultados_juego).toEqual([]);
    expect(texto).not.toContain("apodo_normalizado");
    expect(texto).not.toContain("Beto");

    expect(archivo.integridad.algoritmo).toBe("SHA-256");
    expect(archivo.integridad.huella).toMatch(/^[0-9a-f]{64}$/);
    expect(archivo.integridad.huella).toBe(huellaDe(archivo));
    // Un solo carácter cambiado rompe la huella.
    const alterado = JSON.parse(texto);
    alterado.perfiles[0].perfil.apodo = "Anb";
    expect(huellaDe(alterado)).not.toBe(archivo.integridad.huella);
  });

  test("al terminar dice «Respaldo guardado», «Último respaldo» pasa de «Nunca» a «Hoy» y solo se marca el perfil incluido", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Ana", "Beto"]);
    await irARespaldo(page, "Ana");
    await expect(page.getByRole("main").getByText("Nunca").first()).toBeVisible();
    await expect(respaldoGuardado(page)).toHaveCount(0);

    await guardarYDescargar(page);
    await expect(respaldoGuardado(page)).toBeVisible();
    await expect(page.getByRole("main").getByText(/Hoy/).first()).toBeVisible();
    await expect(page.getByRole("main").getByText("Nunca")).toHaveCount(0);

    const marcas = await respaldosPorApodo(page);
    expect(marcas.Ana).not.toBeNull();
    expect(Math.abs(Date.now() - new Date(marcas.Ana as string).getTime())).toBeLessThan(120_000);
    expect(marcas.Beto).toBeNull();
  });

  test("«Todos…»: trae todos los perfiles, cada uno solo con sus filas, y marca a todos", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Ana", "Beto"]);
    await irARespaldo(page, "Ana");
    const hoy = await hoyLocal(page);
    await radioTodos(page).check();
    const descarga = await guardarYDescargar(page);
    expect(descarga.suggestedFilename()).toBe(`lectura-respaldo-todos-${hoy}.json`);
    const { archivo } = await leerDescarga(descarga);
    expect(archivo.perfiles.map((p) => p.perfil.apodo).sort()).toEqual(["Ana", "Beto"]);
    for (const p of archivo.perfiles) {
      const id = p.perfil.id;
      expect(p.sesiones.every((s) => s.perfil_id === id)).toBe(true);
      expect(p.progreso_leccion.every((s) => s.perfil_id === id)).toBe(true);
      expect(p.medallas_perfil.every((s) => s.perfil_id === id)).toBe(true);
      expect(p.respuestas.every((r) => String(r.sesion_id).startsWith(id))).toBe(true);
      expect(p.sesiones).toHaveLength(2);
    }
    expect(archivo.integridad.huella).toBe(huellaDe(archivo));
    // La marca se escribe después de entregar el archivo: se espera a «Respaldo guardado».
    await expect(respaldoGuardado(page)).toBeVisible();
    const marcas = await respaldosPorApodo(page);
    expect(marcas.Ana).not.toBeNull();
    expect(marcas.Beto).not.toBeNull();
  });

  test("perfil recién creado, sin sesiones: funciona y el archivo trae las listas vacías", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await crearConLaInterfaz(page, "Mateo");
    await accion(page, "Más tarde").click();
    await abrirRespaldo(page);
    const { archivo } = await leerDescarga(await guardarYDescargar(page));
    expect(archivo.perfiles).toHaveLength(1);
    expect(archivo.perfiles[0]).toMatchObject({
      progreso_leccion: [],
      sesiones: [],
      respuestas: [],
      medallas_perfil: [],
    });
    expect(archivo.perfiles[0]?.perfil.apodo).toBe("Mateo");
    expect(archivo.integridad.huella).toBe(huellaDe(archivo));
    await expect(respaldoGuardado(page)).toBeVisible();
  });

  test("apodo con marcas HTML y emojis: el nombre del archivo es seguro y el contenido conserva el apodo", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await crearConLaInterfaz(page, "<b>Ñu</b>");
    await accion(page, "Más tarde").click();
    await abrirRespaldo(page);
    const descarga = await guardarYDescargar(page);
    expect(descarga.suggestedFilename()).toMatch(
      /^lectura-respaldo-[a-z0-9]+(-[a-z0-9]+)*-\d{4}-\d{2}-\d{2}\.json$/,
    );
    const { archivo } = await leerDescarga(descarga);
    expect(archivo.perfiles[0]?.perfil.apodo).toBe("<b>Ñu</b>");
    // El nombre sugerido en pantalla se ve como texto, no como HTML.
    await expect(page.locator("main b", { hasText: /^Ñu$/ })).toHaveCount(0);
  });

  test("doble toque en «Guardar respaldo»: se genera un solo archivo", async ({ page }) => {
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Ana"]);
    await irARespaldo(page, "Ana");
    let descargas = 0;
    page.on("download", () => descargas++);
    await botonGuardar(page).dblclick();
    await expect(respaldoGuardado(page)).toBeVisible();
    await page.waitForTimeout(800);
    expect(descargas).toBe(1);
  });

  test("doble toque con la hoja de compartir abierta: share se llama una sola vez", async ({
    page,
  }) => {
    await simularCompartir(page, "lento");
    await sembrarConDatosReales(page, ["Ana"]);
    await irARespaldo(page, "Ana");
    await botonGuardar(page).dblclick();
    await expect.poll(async () => (await llamadasCompartir(page)).length).toBe(1);
    await liberarCompartir(page);
    await expect(respaldoGuardado(page)).toBeVisible();
    expect((await llamadasCompartir(page)).length).toBe(1);
  });

  test("sin conexión funciona igual y la app no pide nada a ningún sitio externo", async ({
    page,
    context,
  }) => {
    const externas: string[] = [];
    page.on("request", (r) => {
      const u = new URL(r.url());
      if (!["blob:", "data:"].includes(u.protocol) && u.origin !== "http://127.0.0.1:4173")
        externas.push(r.url());
    });
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Ana"]);
    await irARespaldo(page, "Ana");
    await context.setOffline(true);
    const { archivo } = await leerDescarga(await guardarYDescargar(page));
    expect(archivo.perfiles[0]?.perfil.apodo).toBe("Ana");
    await expect(respaldoGuardado(page)).toBeVisible();
    expect(externas).toEqual([]);
  });
});

test.describe("guardar con la hoja de compartir", () => {
  test("si el navegador puede compartir archivos, comparte el .json y no descarga", async ({
    page,
  }) => {
    await simularCompartir(page, "ok");
    await sembrarConDatosReales(page, ["Ana"]);
    await irARespaldo(page, "Ana");
    const hoy = await hoyLocal(page);
    let descargas = 0;
    page.on("download", () => descargas++);
    await botonGuardar(page).click();
    await expect(respaldoGuardado(page)).toBeVisible();
    const llamadas = await llamadasCompartir(page);
    expect(llamadas).toHaveLength(1);
    expect(llamadas[0]?.nombre).toBe(`lectura-respaldo-ana-${hoy}.json`);
    expect(llamadas[0]?.tipo).toMatch(/^application\/json/);
    const archivo = JSON.parse(llamadas[0]?.texto ?? "");
    expect(archivo.formato).toBe("lectura-respaldo");
    expect(archivo.integridad.huella).toBe(huellaDe(archivo));
    await page.waitForTimeout(300);
    expect(descargas).toBe(0);
    expect((await respaldosPorApodo(page)).Ana).not.toBeNull();
  });

  test("cancelar la hoja (AbortError): no dice «Respaldo guardado», no marca y no muestra un error", async ({
    page,
  }) => {
    await simularCompartir(page, "abort");
    await sembrarConDatosReales(page, ["Ana"]);
    await irARespaldo(page, "Ana");
    await botonGuardar(page).click();
    await expect.poll(async () => (await llamadasCompartir(page)).length).toBe(1);
    await page.waitForTimeout(400);
    await expect(respaldoGuardado(page)).toHaveCount(0);
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("main").getByText("Nunca").first()).toBeVisible();
    expect((await respaldosPorApodo(page)).Ana).toBeNull();
    // Se puede volver a intentar y ahora sí (el botón ya no está ocupado).
    await expect(botonGuardar(page)).not.toHaveAttribute("aria-disabled", "true");
    await cambiarModoCompartir(page, "ok");
    await botonGuardar(page).click();
    await expect(respaldoGuardado(page)).toBeVisible();
    expect((await respaldosPorApodo(page)).Ana).not.toBeNull();
  });

  test("si la entrega falla (otro error): mensaje claro con «Reintentar», sin «Respaldo guardado» y sin marcar", async ({
    page,
  }) => {
    await simularCompartir(page, "error");
    await sembrarConDatosReales(page, ["Ana"]);
    await irARespaldo(page, "Ana");
    await botonGuardar(page).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByText(/NotAllowedError|DOMException|Error:/)).toHaveCount(0);
    await expect(accion(page, "Reintentar")).toBeVisible();
    await expect(respaldoGuardado(page)).toHaveCount(0);
    expect((await respaldosPorApodo(page)).Ana).toBeNull();

    await cambiarModoCompartir(page, "ok");
    await accion(page, "Reintentar").click();
    await expect(respaldoGuardado(page)).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0);
    expect((await respaldosPorApodo(page)).Ana).not.toBeNull();
  });
});

test.describe("fallos al preparar el archivo", () => {
  test("sin crypto.subtle (contexto no seguro): mensaje claro, no se entrega nada ni se marca", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await sinCryptoSubtle(page);
    await sembrarConDatosReales(page, ["Ana"]);
    await irARespaldo(page, "Ana");
    let descargas = 0;
    page.on("download", () => descargas++);
    await botonGuardar(page).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByText(/subtle|TypeError|undefined/)).toHaveCount(0);
    await page.waitForTimeout(400);
    expect(descargas).toBe(0);
    await expect(respaldoGuardado(page)).toHaveCount(0);
    expect((await respaldosPorApodo(page)).Ana).toBeNull();
  });

  test("la base falla (no se puede leer): mensaje claro, sin archivo y sin «Respaldo guardado»", async ({
    page,
  }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Ana"]);
    await irARespaldo(page, "Ana");
    await romperBase(page);
    let descargas = 0;
    page.on("download", () => descargas++);
    await botonGuardar(page).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByText(/IDBDatabase|DOMException|VersionError/)).toHaveCount(0);
    await page.waitForTimeout(400);
    expect(descargas).toBe(0);
    await expect(respaldoGuardado(page)).toHaveCount(0);
    expect(errores).toEqual([]);
  });
});
