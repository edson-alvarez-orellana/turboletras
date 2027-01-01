// @QA Bolt 012: pantalla de recuperación (base dañada o de una versión más nueva) y cuota llena.
// Bolt 017: «Continuar» tras recuperar lleva a la ruta (/inicio); el apodo se ve en la pestaña Perfil.
// Selectores fijados para @Builder (ver el informe de @QA):
// - título «No pudimos abrir tus datos» (encabezado con el foco al aparecer) y texto en role="alert";
// - botones (o enlaces) «Reintentar», «Recuperar desde un respaldo» y «Empezar de cero»;
// - con un archivo válido: el resumen reutiliza data-testid="resumen-perfil" y el botón «Recuperar»;
// - confirmaciones en alertdialog con «Cancelar» (foco inicial) y «Recuperar» / «Borrar todo».
import { expect, type Page, test } from "@playwright/test";
import {
  AVISO_RECIENTE,
  abrirImportar,
  armarArchivo,
  botonImportar,
  comoArchivo,
  conHuella,
  elegirYVerResumen,
  listo,
  listoElSw,
  MENSAJES,
  TECNICO,
  tarjetaResumen,
  volcarBase,
} from "./ayudas-importar";
import { bienvenida, leerBase, quienEres, sembrarPerfiles } from "./ayudas-perfiles";
import {
  anotarViolacionesCsp,
  BLOQUEADO,
  borrados,
  borrarBase,
  botonEmpezarDeCero,
  botonRecuperar,
  botonRecuperarArchivo,
  botonReintentar,
  CUOTA,
  contarBorrados,
  cuadro,
  cuotaLlena,
  esperarCuadro,
  esperarRecuperacion,
  fotoBase,
  PAGINA_SIN_APP,
  prepararBaseDanada,
  prepararBaseFutura,
  recuperarCon,
  sembrarBaseDanada,
  simularCuotaLlena,
  simularFalloAlAbrir,
  TECNICO_RECUPERACION,
  TITULO_RECUPERACION,
  tituloRecuperacion,
  VERSION_FUTURA,
  vigilarProblemas,
} from "./ayudas-recuperacion";
import {
  guardarYDescargar,
  irARespaldo,
  respaldosPorApodo,
  sembrarConDatosReales,
  simularCompartir,
} from "./ayudas-respaldo";
import { esperarRuta, irAPerfil } from "./ayudas-ruta";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

const ARCHIVO_UNO = () => comoArchivo(armarArchivo([{ id: "f1", apodo: "Ana" }]));
const ARCHIVO_DOS = () =>
  comoArchivo(
    armarArchivo([
      { id: "f1", apodo: "Ana" },
      { id: "f2", apodo: "Beto", sesiones: 3, medallas: 2 },
    ]),
  );

/** Base vacía o inexistente: ninguna fila en ninguna tabla. */
async function baseVacia(page: Page) {
  const foto = await fotoBase(page);
  for (const filas of Object.values(foto.filas)) expect(filas).toEqual([]);
}

/** Elige un archivo válido en la recuperación y espera el resumen de ese perfil. */
async function verResumenDeRecuperacion(page: Page, apodo: string, archivo = ARCHIVO_UNO()) {
  await recuperarCon(page, archivo);
  await expect(tarjetaResumen(page, apodo)).toBeVisible();
}

/** Abre «Recuperar» y confirma en el cuadro. */
async function confirmarRecuperar(page: Page) {
  await botonRecuperarArchivo(page).click();
  const d = await esperarCuadro(page);
  await d.getByRole("button", { name: "Recuperar", exact: true }).click();
}

/** Abre «Empezar de cero» y espera el cuadro listo. */
async function abrirEmpezarDeCero(page: Page) {
  await botonEmpezarDeCero(page).click();
  return esperarCuadro(page);
}

test.describe("base dañada (le falta una tabla)", () => {
  for (const ruta of ["/", "/inicio", "/crear", "/importar", "/elegir", "/?perfil=id-ana"]) {
    test(`en «${ruta}» sale la pantalla de recuperación y la base queda idéntica`, async ({
      page,
    }) => {
      const problemas = vigilarProblemas(page);
      await prepararBaseDanada(page);
      const antes = await fotoBase(page);
      expect(antes.tablas).toEqual(["perfiles", "sesiones"]);

      await page.goto(ruta);
      await esperarRecuperacion(page);
      await expect(page.getByRole("alert").filter({ hasText: /\S/ }).first()).toBeVisible();
      await expect(page.getByText(/versión más nueva/i)).toHaveCount(0);
      await expect(page.getByText(TECNICO_RECUPERACION)).toHaveCount(0);
      // La ruta pedida no se muestra debajo: solo la recuperación.
      await expect(page.getByRole("heading", { name: "Crea tu perfil" })).toHaveCount(0);
      await expect(page.getByRole("heading", { name: "Importar respaldo" })).toHaveCount(0);
      await expect(bienvenida(page)).toHaveCount(0);

      expect(await fotoBase(page)).toEqual(antes);
      // Recargar no cambia nada (nunca se repara ni se borra sola).
      await page.reload();
      await esperarRecuperacion(page);
      expect(await fotoBase(page)).toEqual(antes);
      expect(problemas).toEqual([]);
    });
  }

  test("«Reintentar» si sigue fallando: aviso de que sigue sin abrirse, misma pantalla y nada cambia", async ({
    page,
  }) => {
    await prepararBaseDanada(page);
    const antes = await fotoBase(page);
    await page.goto("/");
    await esperarRecuperacion(page);
    const principal = page.getByRole("main");
    const textoAntes = await principal.innerText();

    await botonReintentar(page).click();
    await expect
      .poll(async () => {
        const t = await principal.innerText();
        return t !== textoAntes && /sigue/i.test(t);
      })
      .toBe(true);
    await expect(tituloRecuperacion(page)).toBeVisible();
    await expect(botonRecuperar(page)).toBeVisible();
    await expect(botonEmpezarDeCero(page)).toBeVisible();
    expect(await fotoBase(page)).toEqual(antes);
  });

  test("«Reintentar» cuando la base ya se puede abrir: sigue a la entrada normal", async ({
    page,
  }) => {
    await prepararBaseDanada(page);
    await page.goto("/");
    await esperarRecuperacion(page);
    // Se arregla «por fuera» (como si otra pestaña la liberara): aquí, la base rota desaparece.
    await borrarBase(page);
    await botonReintentar(page).click();
    await expect(bienvenida(page)).toBeVisible();
    await expect(tituloRecuperacion(page)).toHaveCount(0);
  });
});

test.describe("base de una versión más nueva", () => {
  test("dice que los datos están bien pero son de una versión más nueva; la base no cambia ni sube de versión", async ({
    page,
  }) => {
    const problemas = vigilarProblemas(page);
    await prepararBaseFutura(page);
    const antes = await fotoBase(page);
    expect(antes.version).toBe(VERSION_FUTURA);

    for (const ruta of ["/", "/crear"]) {
      await page.goto(ruta);
      await esperarRecuperacion(page);
      await expect(page.getByText(/versión más nueva/i).first()).toBeVisible();
      await expect(page.getByText(/están bien/i).first()).toBeVisible();
      await expect(page.getByText(/más tarde/i).first()).toBeVisible();
      await expect(page.getByText(TECNICO_RECUPERACION)).toHaveCount(0);
    }
    await botonReintentar(page).click();
    await expect(tituloRecuperacion(page)).toBeVisible();

    const despues = await fotoBase(page);
    expect(despues).toEqual(antes);
    expect(despues.version).toBe(VERSION_FUTURA);
    expect(problemas).toEqual([]);
  });

  test("«Empezar de cero» también funciona aquí: Bienvenida y una base de esta versión, vacía", async ({
    page,
  }) => {
    await prepararBaseFutura(page);
    await page.goto("/");
    await esperarRecuperacion(page);
    const d = await abrirEmpezarDeCero(page);
    await d.getByRole("button", { name: "Borrar todo" }).click();
    await expect(bienvenida(page)).toBeVisible();
    const foto = await fotoBase(page);
    // Bolt 024 (D-44): la base nueva es la del esquema v2 (nativa 20).
    expect(foto.version === 20 || !foto.existe).toBe(true);
    await baseVacia(page);
  });
});

test.describe("recuperar desde un respaldo", () => {
  const malos = [
    {
      nombre: "no es un respaldo",
      archivo: () => comoArchivo("no soy un respaldo"),
      mensaje: MENSAJES.no_es_respaldo,
    },
    {
      nombre: "huella que no coincide",
      archivo: () => {
        const a = armarArchivo([{ id: "f1", apodo: "Ana" }]);
        const [primero] = a.perfiles;
        if (primero) primero.perfil.apodo = "Otra"; // cambia los datos sin recalcular la huella
        return comoArchivo(a);
      },
      mensaje: MENSAJES.danado,
    },
    {
      nombre: "versión futura",
      archivo: () =>
        comoArchivo(
          conHuella({ ...armarArchivo([{ id: "f1", apodo: "Ana" }]), version_esquema: 3 }),
        ),
      mensaje: MENSAJES.version_nueva,
    },
  ];
  for (const malo of malos) {
    test(`archivo malo (${malo.nombre}): el mismo mensaje de Importar y la base intacta`, async ({
      page,
    }) => {
      await contarBorrados(page);
      await prepararBaseDanada(page);
      const antes = await fotoBase(page);
      await page.goto("/");
      await esperarRecuperacion(page);
      await recuperarCon(page, malo.archivo());
      await expect(page.getByRole("alert").filter({ hasText: malo.mensaje })).toBeVisible();
      await expect(page.getByTestId("resumen-perfil")).toHaveCount(0);
      await expect(cuadro(page)).toHaveCount(0);
      await expect(page.getByText(TECNICO)).toHaveCount(0);
      expect(await borrados(page)).toBe(0);
      expect(await fotoBase(page)).toEqual(antes);
    });
  }

  test("archivo bueno: resumen sin choques → cancelar no cambia nada → confirmar → «¡Listo!» → entra", async ({
    page,
  }) => {
    const problemas = vigilarProblemas(page);
    await contarBorrados(page);
    await prepararBaseDanada(page); // la base rota tiene una «Ana»: no debe contar como choque
    const antes = await fotoBase(page);
    await page.goto("/");
    await esperarRecuperacion(page);

    await verResumenDeRecuperacion(page, "Ana");
    // Se revisó contra un equipo vacío: sin preguntas de choque ni avisos de progreso más reciente.
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(page.getByText(AVISO_RECIENTE)).toHaveCount(0);
    expect(await borrados(page)).toBe(0);
    expect(await fotoBase(page)).toEqual(antes);

    // Cancelar no cambia nada.
    await botonRecuperarArchivo(page).click();
    const d = await esperarCuadro(page);
    await expect(d).toContainText(/reemplaz/i);
    await expect(d.getByText(TECNICO_RECUPERACION)).toHaveCount(0);
    await d.getByRole("button", { name: "Cancelar" }).click();
    await expect(cuadro(page)).toHaveCount(0);
    await expect(botonRecuperarArchivo(page)).toBeFocused();
    expect(await borrados(page)).toBe(0);
    expect(await fotoBase(page)).toEqual(antes);

    // Confirmar.
    await confirmarRecuperar(page);
    await expect(listo(page)).toBeVisible();
    await expect(page.getByRole("main").getByText(/Ana/).first()).toBeVisible();
    expect(await borrados(page)).toBe(1);

    const base = await volcarBase(page);
    expect((base.perfiles ?? []).map((p) => p.id)).toEqual(["f1"]);
    expect(base.progreso_leccion).toHaveLength(1);
    expect((base.sesiones ?? []).map((s) => s.id)).toEqual(["f1-s1", "f1-s2"]);
    expect(base.respuestas).toHaveLength(2);
    expect(base.medallas_perfil).toHaveLength(1);
    const foto = await fotoBase(page);
    // Bolt 024 (D-44): la base que queda es la del esquema v2, con resultados_juego.
    expect(foto.version).toBe(20);
    expect(foto.tablas).toEqual(
      [
        "medallas_perfil",
        "perfiles",
        "progreso_leccion",
        "respuestas",
        "resultados_juego",
        "sesiones",
      ].sort(),
    );

    await page
      .getByRole("link", { name: "Continuar" })
      .or(page.getByRole("button", { name: "Continuar" }))
      .click();
    await esperarRuta(page);
    await irAPerfil(page, "Ana");
    expect(problemas).toEqual([]);
  });

  test("con varios perfiles en el archivo: todos completos y «Continuar» lleva a «¿Quién eres?»", async ({
    page,
  }) => {
    await prepararBaseDanada(page);
    await page.goto("/");
    await esperarRecuperacion(page);
    await verResumenDeRecuperacion(page, "Beto", ARCHIVO_DOS());
    await expect(tarjetaResumen(page, "Ana")).toBeVisible();
    await confirmarRecuperar(page);
    await expect(listo(page)).toBeVisible();
    await expect(page.getByRole("main").getByText(/Ana/).first()).toBeVisible();
    await expect(page.getByRole("main").getByText(/Beto/).first()).toBeVisible();

    const base = await volcarBase(page);
    expect((base.perfiles ?? []).map((p) => p.apodo).sort()).toEqual(["Ana", "Beto"]);
    expect(base.progreso_leccion).toHaveLength(2);
    expect(base.sesiones).toHaveLength(5);
    expect(base.respuestas).toHaveLength(5);
    expect(base.medallas_perfil).toHaveLength(3);

    await page
      .getByRole("link", { name: "Continuar" })
      .or(page.getByRole("button", { name: "Continuar" }))
      .click();
    await expect(quienEres(page)).toBeVisible();
  });

  test("si se borró la base pero la escritura falla: mensaje con «Reintentar», nada a medias, y reintentar escribe el mismo archivo", async ({
    page,
  }) => {
    await simularCuotaLlena(page);
    await prepararBaseDanada(page);
    await page.goto("/");
    await esperarRecuperacion(page);
    await verResumenDeRecuperacion(page, "Beto", ARCHIVO_DOS());

    await cuotaLlena(page, true);
    await confirmarRecuperar(page);
    // Se espera el aviso propio de este estado: el texto de motivo de la pantalla de recuperación
    // también va en role="alert" y ya está visible antes de que termine reiniciar + importar.
    await expect(page.getByRole("alert").filter({ hasText: /ya se borraron/i })).toBeVisible();
    await expect(botonReintentar(page)).toBeVisible();
    await expect(listo(page)).toHaveCount(0);
    await expect(page.getByText(TECNICO_RECUPERACION)).toHaveCount(0);
    await baseVacia(page); // vacía (o sin base), nunca una mezcla

    await cuotaLlena(page, false);
    let pidioArchivo = false;
    page.on("filechooser", () => {
      pidioArchivo = true;
    });
    await botonReintentar(page).click();
    await expect(listo(page)).toBeVisible();
    expect(pidioArchivo).toBe(false);
    const base = await volcarBase(page);
    expect((base.perfiles ?? []).map((p) => p.apodo).sort()).toEqual(["Ana", "Beto"]);
    expect(base.sesiones).toHaveLength(5);
    expect(base.medallas_perfil).toHaveLength(3);
  });

  test("doble toque en «Recuperar» del cuadro: una sola ejecución", async ({ page }) => {
    const problemas = vigilarProblemas(page);
    await contarBorrados(page);
    await prepararBaseDanada(page);
    await page.goto("/");
    await esperarRecuperacion(page);
    await verResumenDeRecuperacion(page, "Ana");
    await botonRecuperarArchivo(page).click();
    const d = await esperarCuadro(page);
    await d.getByRole("button", { name: "Recuperar", exact: true }).dblclick();
    await expect(listo(page)).toBeVisible();
    await page.waitForTimeout(400);
    expect(await borrados(page)).toBe(1);
    await expect(page.getByRole("alert").filter({ hasText: /No se pudo/i })).toHaveCount(0);
    expect(((await volcarBase(page)).perfiles ?? []).map((p) => p.id)).toEqual(["f1"]);
    expect(problemas).toEqual([]);
  });

  test("Escape cierra la confirmación sin cambios y el foco vuelve a «Recuperar»", async ({
    page,
  }) => {
    await prepararBaseDanada(page);
    const antes = await fotoBase(page);
    await page.goto("/");
    await esperarRecuperacion(page);
    await verResumenDeRecuperacion(page, "Ana");
    await botonRecuperarArchivo(page).click();
    await esperarCuadro(page);
    await page.keyboard.press("Escape");
    await expect(cuadro(page)).toHaveCount(0);
    await expect(botonRecuperarArchivo(page)).toBeFocused();
    expect(await fotoBase(page)).toEqual(antes);
  });
});

test.describe("empezar de cero", () => {
  test("la confirmación avisa que se borran todos los perfiles y no se puede deshacer; cancelar no cambia nada", async ({
    page,
  }) => {
    await prepararBaseDanada(page);
    const antes = await fotoBase(page);
    await page.goto("/");
    await esperarRecuperacion(page);

    const d = await abrirEmpezarDeCero(page);
    await expect(d).toContainText(/todos/i);
    await expect(d).toContainText(/no se puede deshacer/i);
    await expect(d).toContainText(/respaldo/i);
    await expect(d.getByRole("button", { name: "Borrar todo" })).toBeVisible();
    await expect(d.getByText(TECNICO_RECUPERACION)).toHaveCount(0);
    await d.getByRole("button", { name: "Cancelar" }).click();
    await expect(cuadro(page)).toHaveCount(0);
    await expect(botonEmpezarDeCero(page)).toBeFocused();
    expect(await fotoBase(page)).toEqual(antes);

    await page.reload();
    await esperarRecuperacion(page);
    expect(await fotoBase(page)).toEqual(antes);
  });

  test("«Borrar todo» borra la base y lleva a la Bienvenida", async ({ page }) => {
    const problemas = vigilarProblemas(page);
    await contarBorrados(page);
    await prepararBaseDanada(page);
    await page.goto("/");
    await esperarRecuperacion(page);
    const d = await abrirEmpezarDeCero(page);
    await d.getByRole("button", { name: "Borrar todo" }).click();
    await expect(bienvenida(page)).toBeVisible();
    expect(await borrados(page)).toBe(1);
    await baseVacia(page);
    await page.reload();
    await expect(bienvenida(page)).toBeVisible();
    expect(problemas).toEqual([]);
  });

  test("Escape cancela y el foco vuelve a «Empezar de cero»", async ({ page }) => {
    await prepararBaseDanada(page);
    const antes = await fotoBase(page);
    await page.goto("/");
    await esperarRecuperacion(page);
    await abrirEmpezarDeCero(page);
    await page.keyboard.press("Escape");
    await expect(cuadro(page)).toHaveCount(0);
    await expect(botonEmpezarDeCero(page)).toBeFocused();
    expect(await fotoBase(page)).toEqual(antes);
  });

  test("doble toque en «Borrar todo»: una sola ejecución", async ({ page }) => {
    const problemas = vigilarProblemas(page);
    await contarBorrados(page);
    await prepararBaseDanada(page);
    await page.goto("/");
    await esperarRecuperacion(page);
    const d = await abrirEmpezarDeCero(page);
    await d.getByRole("button", { name: "Borrar todo" }).dblclick();
    await expect(bienvenida(page)).toBeVisible();
    await page.waitForTimeout(400);
    expect(await borrados(page)).toBe(1);
    expect(problemas).toEqual([]);
  });

  test("otra pestaña retiene la base: «Cierra las otras pestañas…», sin cambios; al cerrarla se puede", async ({
    page,
    context,
  }) => {
    await prepararBaseDanada(page);
    const antes = await fotoBase(page);
    // Otra pestaña con una conexión que no cede (sin manejador de versionchange).
    const otra = await context.newPage();
    await otra.goto(PAGINA_SIN_APP);
    await otra.evaluate(
      () =>
        new Promise<void>((ok, mal) => {
          const req = indexedDB.open("lectura_datos");
          req.onsuccess = () => {
            (window as unknown as { __db: IDBDatabase }).__db = req.result;
            ok();
          };
          req.onerror = () => mal(req.error);
        }),
    );

    await page.goto("/");
    await esperarRecuperacion(page);
    const d = await abrirEmpezarDeCero(page);
    await d.getByRole("button", { name: "Borrar todo" }).click();
    await expect(page.getByText(BLOQUEADO).first()).toBeVisible({ timeout: 15_000 });
    await expect(bienvenida(page)).toHaveCount(0);
    await expect(page.getByText(TECNICO_RECUPERACION)).toHaveCount(0);

    // La otra pestaña se cierra: lo que se le dijo («sin cambios») sigue siendo cierto.
    await otra.evaluate(() => (window as unknown as { __db: IDBDatabase }).__db.close());
    await otra.close();
    expect(await fotoBase(page)).toEqual(antes);

    // Ahora sí se puede.
    if (await cuadro(page).isVisible()) {
      await cuadro(page).getByRole("button", { name: "Borrar todo" }).click();
    } else {
      await (await abrirEmpezarDeCero(page)).getByRole("button", { name: "Borrar todo" }).click();
    }
    await expect(bienvenida(page)).toBeVisible();
    await baseVacia(page);
  });
});

test.describe("error desconocido al abrir", () => {
  test("solo «Reintentar»: nunca se ofrece borrar ni recuperar por un fallo pasajero", async ({
    page,
    context,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana", conDatos: true }]);
    await simularFalloAlAbrir(page);
    for (const ruta of ["/", "/crear"]) {
      await page.goto(ruta);
      await expect(botonReintentar(page)).toBeVisible();
      await expect(page.getByRole("heading", { name: TITULO_RECUPERACION })).toBeVisible();
      await expect(botonEmpezarDeCero(page)).toHaveCount(0);
      await expect(botonRecuperar(page)).toHaveCount(0);
      await expect(page.getByText(TECNICO_RECUPERACION)).toHaveCount(0);
    }
    await botonReintentar(page).click();
    await expect(botonReintentar(page)).toBeVisible();
    await expect(botonEmpezarDeCero(page)).toHaveCount(0);
    await expect(botonRecuperar(page)).toHaveCount(0);

    // Nada se tocó (se lee desde otra pestaña sin la simulación).
    const otra = await context.newPage();
    await otra.goto(PAGINA_SIN_APP);
    const contenido = await leerBase(otra);
    expect(contenido.perfiles.map((p) => p.apodo)).toEqual(["Ana"]);
    expect(contenido.sesiones).toBe(2);
  });
});

test.describe("cuota llena", () => {
  test("al crear un perfil: aviso de espacio, el formulario conserva lo escrito y no se crea nada", async ({
    page,
  }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await simularCuotaLlena(page);
    await page.goto("/crear");
    await expect(page.getByRole("heading", { name: "Crea tu perfil" })).toBeVisible();
    await cuotaLlena(page, true);
    await page.getByRole("radio", { name: "Búho" }).check();
    await page.getByLabel("Tu apodo").fill("Edson");
    await page.getByRole("button", { name: "Listo" }).click();

    await expect(page.getByText(CUOTA).first()).toBeVisible();
    await expect(page.getByText(/respaldo/i).first()).toBeVisible();
    await expect(page.getByText(TECNICO)).toHaveCount(0);
    await expect(page.getByLabel("Tu apodo")).toHaveValue("Edson");
    await expect(page.getByRole("radio", { name: "Búho" })).toBeChecked();
    await expect(page.getByRole("heading", { name: "¡Perfil creado!" })).toHaveCount(0);
    await cuotaLlena(page, false);
    expect((await leerBase(page)).perfiles).toEqual([]);
    expect(errores).toEqual([]);
  });

  test("al importar: aviso de espacio con «No se cambió nada» y la base como estaba", async ({
    page,
  }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await simularCuotaLlena(page);
    await sembrarPerfiles(page, [{ apodo: "Carla", conDatos: true }]);
    await abrirImportar(page);
    await elegirYVerResumen(page, ARCHIVO_UNO(), "Ana");
    const antes = await volcarBase(page);
    await cuotaLlena(page, true);
    await botonImportar(page).click();
    const aviso = page.getByRole("alert").filter({ hasText: CUOTA });
    await expect(aviso).toBeVisible();
    await expect(aviso).toContainText("No se cambió nada");
    await expect(listo(page)).toHaveCount(0);
    await expect(page.getByText(TECNICO)).toHaveCount(0);
    await cuotaLlena(page, false);
    expect(await volcarBase(page)).toEqual(antes);
    expect(errores).toEqual([]);
  });

  test("al guardar un respaldo y fallar la marca: el archivo se entrega y sale el aviso de espacio, sin decir que falló", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await simularCuotaLlena(page);
    await sembrarConDatosReales(page, ["Ana"]);
    await irARespaldo(page, "Ana");
    await cuotaLlena(page, true);
    const descarga = await guardarYDescargar(page);
    expect(descarga.suggestedFilename()).toMatch(/\.json$/);
    await expect(page.getByText(CUOTA).first()).toBeVisible();
    await expect(page.getByText(/No se pudo guardar el respaldo/i)).toHaveCount(0);
    await expect(page.getByText(TECNICO)).toHaveCount(0);
    await cuotaLlena(page, false);
    expect((await respaldosPorApodo(page)).Ana).toBeNull();
  });
});

test.describe("privacidad, CSP y sin conexión", () => {
  let url = "";
  let cerrar: () => Promise<void> = async () => {};
  test.beforeAll(async () => {
    ({ url, cerrar } = await servirDistConCabeceras());
  });
  test.afterAll(async () => {
    await cerrar();
  });

  test("con las cabeceras reales: recuperar desde un respaldo sin violaciones de CSP, errores ni pedidos externos", async ({
    page,
    context,
  }) => {
    const ajenas: string[] = [];
    context.on("request", (r) => {
      if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) ajenas.push(r.url());
    });
    const problemas = vigilarProblemas(page);
    await anotarViolacionesCsp(page);
    await prepararBaseDanada(page, url);
    await page.goto(`${url}/`);
    await esperarRecuperacion(page);
    await verResumenDeRecuperacion(page, "Ana");
    await confirmarRecuperar(page);
    await expect(listo(page)).toBeVisible();
    await page
      .getByRole("link", { name: "Continuar" })
      .or(page.getByRole("button", { name: "Continuar" }))
      .click();
    await expect(page).toHaveURL(/\/inicio$/);
    expect(problemas).toEqual([]);
    expect(ajenas).toEqual([]);
  });

  test("con las cabeceras reales: archivo malo y «Empezar de cero» sin violaciones de CSP ni errores", async ({
    page,
    context,
  }) => {
    const ajenas: string[] = [];
    context.on("request", (r) => {
      if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) ajenas.push(r.url());
    });
    const problemas = vigilarProblemas(page);
    await anotarViolacionesCsp(page);
    await prepararBaseDanada(page, url);
    await page.goto(`${url}/`);
    await esperarRecuperacion(page);
    await recuperarCon(page, comoArchivo("no soy un respaldo"));
    await expect(
      page.getByRole("alert").filter({ hasText: MENSAJES.no_es_respaldo }),
    ).toBeVisible();
    await page.goto(`${url}/`);
    await esperarRecuperacion(page);
    const d = await abrirEmpezarDeCero(page);
    await d.getByRole("button", { name: "Borrar todo" }).click();
    await expect(bienvenida(page)).toBeVisible();
    expect(problemas).toEqual([]);
    expect(ajenas).toEqual([]);
  });

  test("sin conexión: la recuperación aparece y «Empezar de cero» funciona", async ({
    page,
    context,
  }) => {
    await listoElSw(page);
    await expect(bienvenida(page)).toBeVisible();
    // Se daña la base desde la app abierta (Dexie cierra su conexión cuando otra pide borrar).
    await sembrarBaseDanada(page);
    await context.setOffline(true);
    await page.reload();
    await esperarRecuperacion(page);
    const d = await abrirEmpezarDeCero(page);
    await d.getByRole("button", { name: "Borrar todo" }).click();
    await expect(bienvenida(page)).toBeVisible();
    await baseVacia(page);
  });
});
