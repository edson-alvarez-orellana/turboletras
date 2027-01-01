// @QA Bolt 011: importar respaldo (historias 1 y 2) en Chromium real, con la versión compilada.
// Bolt 017: «Continuar» tras importar lleva a la ruta (/inicio); el apodo, el avatar y «Guardar un
// respaldo» se comprueban en la pestaña Perfil.
import { expect, test } from "@playwright/test";
import {
  AVISO_RECIENTE,
  abrirImportar,
  actualizarPerfil,
  agregarSesion,
  armarArchivo,
  botonConfirmar,
  botonImportar,
  comoArchivo,
  confirmacion,
  conHuella,
  desactivado,
  EXPORTADO,
  elegirArchivo,
  elegirYVerResumen,
  entradaArchivo,
  lecturasGrandes,
  listo,
  listoElSw,
  MAX_BYTES,
  MENSAJES,
  omitir,
  radio,
  resumenes,
  TECNICO,
  tarjetaResumen,
  tituloImportar,
  vigilarLecturasGrandes,
  volcarBase,
} from "./ayudas-importar";
import {
  accion,
  bienvenida,
  crearConLaInterfaz,
  esperarBase,
  focoEnTitulo,
  leerBase,
  quienEres,
  romperBase,
  sembrarPerfiles,
} from "./ayudas-perfiles";
import {
  guardarYDescargar,
  irARespaldo,
  leerDescarga,
  perfilesCrudos,
  radioTodos,
  sembrarConDatosReales,
  simularCompartir,
  tituloRespaldo,
} from "./ayudas-respaldo";
import { esperarRuta, irAPerfil } from "./ayudas-ruta";
import { servirDistConCabeceras } from "./servidor-con-cabeceras";

test.describe("accesos a la pantalla Importar respaldo", () => {
  test("desde la Bienvenida: título, selector de archivo .json, aviso de revisión; Volver regresa", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(bienvenida(page)).toBeVisible();
    await page.getByRole("link", { name: "Ya tengo un respaldo" }).click();
    await expect(page).toHaveURL(/\/importar$/);
    await expect(tituloImportar(page)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Esto llega pronto" })).toHaveCount(0);
    await focoEnTitulo(page);
    await expect(entradaArchivo(page)).toHaveCount(1);
    expect(await entradaArchivo(page).getAttribute("accept")).toContain(".json");
    await expect(page.getByLabel(/Elegir el archivo de respaldo/)).toHaveCount(1);
    await expect(page.getByText(/se revisa antes de usarlo/i)).toBeVisible();
    // Antes de elegir un archivo no hay resumen ni nada que importar.
    await expect(resumenes(page)).toHaveCount(0);
    await accion(page, /Volver/).click();
    await expect(bienvenida(page)).toBeVisible();
  });

  test("desde «¿Quién eres?»: «Ya tengo un respaldo» abre Importar y Volver regresa a «¿Quién eres?»", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Ana" }, { apodo: "Beto" }]);
    await page.goto("/");
    await expect(quienEres(page)).toBeVisible();
    await accion(page, "Ya tengo un respaldo").click();
    await expect(tituloImportar(page)).toBeVisible();
    await accion(page, /Volver/).click();
    await expect(quienEres(page)).toBeVisible();
  });

  test("desde Respaldo: «Importar un respaldo» abre Importar y Volver regresa a Respaldo", async ({
    page,
  }) => {
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Ana"]);
    await irARespaldo(page, "Ana");
    await accion(page, "Importar un respaldo").click();
    await expect(tituloImportar(page)).toBeVisible();
    await accion(page, /Volver/).click();
    await expect(tituloRespaldo(page)).toBeVisible();
  });
});

test.describe("revisar el archivo antes de tocar nada", () => {
  test("archivo válido con dos perfiles: resumen de cada uno y no se escribe nada", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Carla", conDatos: true }]);
    const antes = await volcarBase(page);
    await abrirImportar(page);
    const archivo = armarArchivo([
      { id: "f-ana", apodo: "Ana", avatar: "gato", xp: 240, sesiones: 3, medallas: 2 },
      { id: "f-beto", apodo: "Beto", avatar: "panda", xp: 15, sesiones: 1, medallas: 0 },
    ]);
    const ana = await elegirYVerResumen(page, comoArchivo(archivo), "Ana");
    const beto = tarjetaResumen(page, "Beto");
    await expect(resumenes(page)).toHaveCount(2);

    await expect(ana.getByTestId("avatar-resumen")).toHaveAttribute("data-avatar", "gato");
    await expect(ana).toContainText(/Sesiones[^0-9]*3(?!\d)/);
    await expect(ana).toContainText(/XP[^0-9]*240(?!\d)/);
    await expect(ana).toContainText(/Medallas[^0-9]*2(?!\d)/);
    await expect(ana).toContainText(/Guardado/);
    await expect(ana).toContainText(/2026/);

    await expect(beto.getByTestId("avatar-resumen")).toHaveAttribute("data-avatar", "panda");
    await expect(beto).toContainText(/Sesiones[^0-9]*1(?!\d)/);
    await expect(beto).toContainText(/XP[^0-9]*15(?!\d)/);
    await expect(beto).toContainText(/Medallas[^0-9]*0(?!\d)/);

    expect(await volcarBase(page)).toEqual(antes);
  });

  test("apodo con marcas HTML se muestra como texto y un avatar desconocido se ve como zorro", async ({
    page,
  }) => {
    await abrirImportar(page);
    const archivo = armarArchivo([{ id: "f1", apodo: "<b>Ñu</b>", avatar: "dragon-v9" }]);
    const t = await elegirYVerResumen(page, comoArchivo(archivo), "<b>Ñu</b>");
    await expect(t.getByText("<b>Ñu</b>")).toBeVisible();
    await expect(t.getByTestId("avatar-resumen")).toHaveAttribute("data-avatar", "zorro");
  });

  const errores: [string, () => ReturnType<typeof comoArchivo>, keyof typeof MENSAJES][] = [
    ["archivo de 0 bytes", () => comoArchivo(Buffer.alloc(0)), "no_es_respaldo"],
    ["archivo vacío (solo espacios)", () => comoArchivo("   \n  "), "no_es_respaldo"],
    ["texto que no es JSON", () => comoArchivo("hola, soy una lista de compras"), "no_es_respaldo"],
    [
      "JSON de otra app",
      () => comoArchivo(JSON.stringify({ formato: "otra-app", datos: [1, 2] })),
      "no_es_respaldo",
    ],
    [
      "un carácter cambiado",
      () =>
        comoArchivo(
          JSON.stringify(armarArchivo([{ id: "f1", apodo: "Mateo" }])).replace(
            '"apodo":"Mateo"',
            '"apodo":"Mateu"',
          ),
        ),
      "danado",
    ],
    [
      "archivo cortado a la mitad",
      () => {
        const t = JSON.stringify(armarArchivo([{ id: "f1", apodo: "Mateo" }]));
        return comoArchivo(t.slice(0, Math.floor(t.length / 2)));
      },
      "danado",
    ],
    [
      "versión más nueva de la app",
      () =>
        comoArchivo(
          conHuella({ ...armarArchivo([{ id: "f1", apodo: "Mateo" }]), version_esquema: 3 }),
        ),
      "version_nueva",
    ],
    [
      "huella correcta pero una sesión de otro perfil",
      () => {
        const a = armarArchivo([
          { id: "f1", apodo: "Mateo" },
          { id: "f2", apodo: "Lucia" },
        ]);
        const s = a.perfiles[0]?.sesiones[0];
        if (s) s.perfil_id = "f2";
        return comoArchivo(conHuella(a));
      },
      "datos_invalidos",
    ],
    [
      "huella correcta pero apodo inválido",
      () => {
        const a = armarArchivo([{ id: "f1", apodo: "Mateo" }]);
        const p = a.perfiles[0];
        if (p) p.perfil.apodo = "Un apodo larguisimo de verdad";
        return comoArchivo(conHuella(a));
      },
      "datos_invalidos",
    ],
  ];
  for (const [nombre, crear, error] of errores) {
    test(`${nombre}: «${MENSAJES[error]}», sin resumen y sin cambios`, async ({ page }) => {
      await sembrarPerfiles(page, [{ apodo: "Carla", conDatos: true }]);
      const antes = await volcarBase(page);
      await abrirImportar(page);
      await elegirArchivo(page, crear());
      const alerta = page.getByRole("alert");
      await expect(alerta).toContainText(MENSAJES[error]);
      await expect(page.getByText(TECNICO)).toHaveCount(0);
      await expect(resumenes(page)).toHaveCount(0);
      expect(await volcarBase(page)).toEqual(antes);
    });
  }

  test("más de 10 MB: «demasiado grande» y no se lee su contenido", async ({ page }) => {
    await vigilarLecturasGrandes(page);
    await abrirImportar(page);
    await elegirArchivo(page, comoArchivo(Buffer.alloc(MAX_BYTES + 1, 0x20)));
    await expect(page.getByRole("alert")).toContainText(MENSAJES.muy_grande);
    await expect(resumenes(page)).toHaveCount(0);
    expect(await lecturasGrandes(page)).toBe(0);
  });

  test("elegir otro archivo reemplaza el resumen; un error se borra al elegir uno válido", async ({
    page,
  }) => {
    await abrirImportar(page);
    await elegirYVerResumen(page, comoArchivo(armarArchivo([{ id: "f1", apodo: "Ana" }])), "Ana");
    await elegirYVerResumen(page, comoArchivo(armarArchivo([{ id: "f2", apodo: "Beto" }])), "Beto");
    await expect(tarjetaResumen(page, "Ana")).toHaveCount(0);
    await expect(resumenes(page)).toHaveCount(1);

    // Un archivo malo después de uno bueno: el resumen anterior desaparece (no se importaría por error).
    await elegirArchivo(page, comoArchivo("esto no es un respaldo"));
    await expect(page.getByRole("alert")).toContainText(MENSAJES.no_es_respaldo);
    await expect(tarjetaResumen(page, "Beto")).toHaveCount(0);

    // Y uno bueno después del malo: el error se va.
    await elegirYVerResumen(
      page,
      comoArchivo(armarArchivo([{ id: "f3", apodo: "Carla" }])),
      "Carla",
    );
    await expect(page.getByRole("alert")).toHaveCount(0);
  });
});

test.describe("importar en un equipo sin perfiles", () => {
  test("un perfil: sin preguntas, «¡Listo!», Continuar lleva a su ruta y queda guardado tal cual", async ({
    page,
  }) => {
    await page.goto("/");
    await esperarBase(page);
    await abrirImportar(page);
    const archivo = armarArchivo([{ id: "f-mateo", apodo: "Mateo", avatar: "leon", xp: 240 }]);
    const t = await elegirYVerResumen(page, comoArchivo(archivo), "Mateo");
    await expect(t.getByRole("radio")).toHaveCount(0);
    await expect(page.getByText("¿Qué hacemos con él?")).toHaveCount(0);
    await botonImportar(page).click();
    await expect(listo(page)).toBeVisible();
    await expect(page.getByRole("main").getByText(/Mateo/).first()).toBeVisible();

    const base = await volcarBase(page);
    expect(base.perfiles).toHaveLength(1);
    const p = base.perfiles?.[0] as Record<string, unknown>;
    const delArchivo = archivo.perfiles[0];
    if (!delArchivo) throw new Error("falta el perfil del archivo");
    expect(p).toMatchObject({ ...delArchivo.perfil, ultimo_respaldo: EXPORTADO });
    expect(base.sesiones).toEqual(delArchivo.sesiones);
    expect(base.respuestas).toEqual(delArchivo.respuestas);
    expect(base.progreso_leccion).toEqual(delArchivo.progreso_leccion);
    expect(base.medallas_perfil).toEqual(delArchivo.medallas_perfil);

    await accion(page, "Continuar").click();
    await esperarRuta(page);
    await irAPerfil(page, "Mateo");
    await expect(page.getByTestId("avatar-inicio")).toHaveAttribute("data-avatar", "leon");

    // «Último respaldo» del perfil importado es la fecha del archivo (ya no dice «Nunca»).
    await accion(page, /^Guardar un respaldo$/).click();
    await expect(tituloRespaldo(page)).toBeVisible();
    await expect(page.getByRole("main").getByText("Nunca")).toHaveCount(0);
  });

  test("ida y vuelta: exportar todos en un equipo e importar en otro limpio da los mismos datos", async ({
    page,
    browser,
    baseURL,
  }) => {
    await simularCompartir(page, "sin");
    await sembrarConDatosReales(page, ["Ana", "Beto"]);
    await irARespaldo(page, "Ana");
    await radioTodos(page).check();
    const { texto, archivo } = await leerDescarga(await guardarYDescargar(page));
    await expect(page.getByText("Respaldo guardado").first()).toBeVisible();
    const origen = await volcarBase(page);

    // Otro equipo: un contexto nuevo no comparte IndexedDB con el anterior.
    const otro = await browser.newContext({ baseURL });
    try {
      const destino = await otro.newPage();
      await destino.goto("/");
      await expect(bienvenida(destino)).toBeVisible();
      await abrirImportar(destino);
      await elegirArchivo(destino, comoArchivo(texto, "lectura-respaldo-todos.json"));
      await expect(resumenes(destino)).toHaveCount(2);
      await botonImportar(destino).click();
      await expect(listo(destino)).toBeVisible();

      const copia = await volcarBase(destino);
      const sinMarca = (v: typeof origen) => ({
        ...v,
        perfiles: v.perfiles?.map(({ ultimo_respaldo: _u, ...p }) => p),
      });
      // Las filas sembradas a mano no traen los campos del esquema v2 que la importación completa
      // con su valor por defecto; lo esperado los incluye (si el origen los trae, manda el origen).
      const conDefectos = (v: typeof origen) => ({
        ...v,
        perfiles: (v.perfiles ?? []).map((p) => ({
          meta_cumplida_dia: null,
          sonidos: false,
          ...p,
        })),
      });
      expect(sinMarca(copia)).toEqual(sinMarca(conDefectos(origen)));
      expect(copia.perfiles?.every((p) => p.ultimo_respaldo === archivo.exportado_en)).toBe(true);

      await accion(destino, "Continuar").click();
      await expect(quienEres(destino)).toBeVisible();
    } finally {
      await otro.close();
    }
  });
});

test.describe("perfiles que ya existen en el equipo", () => {
  test("mismo apodo: pregunta «¿Qué hacemos con él?» con «Guardar como copia» elegido; crea la copia sin tocar el local", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo", conDatos: true }]);
    const antes = await volcarBase(page);
    await abrirImportar(page);
    const t = await elegirYVerResumen(
      page,
      comoArchivo(armarArchivo([{ id: "f-otro", apodo: "MATEO" }])),
      "MATEO",
    );
    await expect(t.getByRole("group", { name: "¿Qué hacemos con él?" })).toBeVisible();
    await expect(radio(t, "Reemplazar")).not.toBeChecked();
    await expect(radio(t, "Guardar como copia")).toBeChecked();
    await expect(radio(t, "Omitir")).not.toBeChecked();

    await botonImportar(page).click();
    await expect(confirmacion(page)).toHaveCount(0);
    await expect(listo(page)).toBeVisible();
    await expect(
      page
        .getByRole("main")
        .getByText(/MATEO \(copia\)/)
        .first(),
    ).toBeVisible();

    const base = await volcarBase(page);
    expect(base.perfiles?.map((p) => p.apodo).sort()).toEqual(["MATEO (copia)", "Mateo"]);
    // El perfil local y sus filas siguen tal cual.
    for (const tabla of Object.keys(antes)) {
      for (const fila of antes[tabla] ?? []) expect(base[tabla]).toContainEqual(fila);
    }
    const copia = base.perfiles?.find((p) => p.apodo === "MATEO (copia)");
    expect(copia?.id).not.toBe("f-otro");
  });

  test("mismo id: también pregunta, y Omitir no importa nada", async ({ page }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo", conDatos: true }]);
    const antes = await volcarBase(page);
    const idLocal = String(antes.perfiles?.[0]?.id);
    await abrirImportar(page);
    const archivo = armarArchivo([
      { id: idLocal, apodo: "Teo" },
      { id: "f-nuevo", apodo: "Lucia" },
    ]);
    const teo = await elegirYVerResumen(page, comoArchivo(archivo), "Teo");
    await expect(radio(teo, "Guardar como copia")).toBeChecked();
    await radio(teo, "Omitir").check();
    // El perfil nuevo no pregunta.
    await expect(radio(tarjetaResumen(page, "Lucia"), "Reemplazar")).toHaveCount(0);
    await botonImportar(page).click();
    await expect(listo(page)).toBeVisible();
    const base = await volcarBase(page);
    expect(base.perfiles?.map((p) => p.apodo).sort()).toEqual(["Lucia", "Mateo"]);
    expect(base.perfiles?.find((p) => p.id === idLocal)).toEqual(antes.perfiles?.[0]);
  });

  test("todos en Omitir: «Importar» queda desactivado y no hace nada", async ({ page }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo", conDatos: true }]);
    const antes = await volcarBase(page);
    await abrirImportar(page);
    const t = await elegirYVerResumen(
      page,
      comoArchivo(armarArchivo([{ id: "f1", apodo: "Mateo" }])),
      "Mateo",
    );
    await radio(t, "Omitir").check();
    await expect.poll(() => desactivado(botonImportar(page))).toBe(true);
    await botonImportar(page).click({ force: true });
    await page.waitForTimeout(300);
    await expect(listo(page)).toHaveCount(0);
    expect(await volcarBase(page)).toEqual(antes);
  });

  test("Reemplazar pide confirmación que nombra el perfil; Cancelar no cambia nada; confirmar sustituye todo", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo", conDatos: true }]);
    const antes = await volcarBase(page);
    const idLocal = String(antes.perfiles?.[0]?.id);
    await abrirImportar(page);
    const archivo = armarArchivo([{ id: idLocal, apodo: "Mateo", xp: 999, sesiones: 3 }]);
    const t = await elegirYVerResumen(page, comoArchivo(archivo), "Mateo");
    await radio(t, "Reemplazar").check();
    await botonImportar(page).click();

    const d = confirmacion(page);
    await expect(d).toBeVisible();
    await expect(d).toContainText("Mateo");
    // El local no tiene progreso posterior al archivo: no hay aviso.
    await expect(d.getByText(AVISO_RECIENTE)).toHaveCount(0);
    await d.getByRole("button", { name: "Cancelar" }).click();
    await expect(confirmacion(page)).toHaveCount(0);
    expect(await volcarBase(page)).toEqual(antes);
    await expect(listo(page)).toHaveCount(0);

    await botonImportar(page).click();
    await expect(confirmacion(page)).toBeVisible();
    await botonConfirmar(confirmacion(page)).click();
    await expect(listo(page)).toBeVisible();

    const base = await volcarBase(page);
    expect(base.perfiles).toHaveLength(1);
    expect(base.perfiles?.[0]).toMatchObject({ id: idLocal, xp_total: 999 });
    expect(base.sesiones?.map((s) => s.id)).toEqual([
      `${idLocal}-s1`,
      `${idLocal}-s2`,
      `${idLocal}-s3`,
    ]);
    expect(base.respuestas).toEqual(archivo.perfiles[0]?.respuestas);
    expect(base.medallas_perfil).toEqual(archivo.perfiles[0]?.medallas_perfil);
    expect(base.progreso_leccion).toEqual(archivo.perfiles[0]?.progreso_leccion);
  });

  test("Reemplazar con progreso local más reciente (última actividad): la confirmación lo avisa", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    const idLocal = String((await volcarBase(page)).perfiles?.[0]?.id);
    await actualizarPerfil(page, idLocal, { ultima_actividad: "2026-12-20" });
    await abrirImportar(page);
    const t = await elegirYVerResumen(
      page,
      comoArchivo(armarArchivo([{ id: "f1", apodo: "mateo" }], "2026-12-05T15:30:00.000Z")),
      "mateo",
    );
    await radio(t, "Reemplazar").check();
    await botonImportar(page).click();
    const d = confirmacion(page);
    await expect(d).toBeVisible();
    await expect(d).toContainText(AVISO_RECIENTE);
    await expect(d).toContainText("Mateo");
  });

  test("Reemplazar con una sesión local posterior al archivo: también avisa", async ({ page }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo" }]);
    const idLocal = String((await volcarBase(page)).perfiles?.[0]?.id);
    await agregarSesion(page, {
      id: `${idLocal}-reciente`,
      perfil_id: idLocal,
      creado_en: "2026-12-20T10:00:00.000Z",
    });
    await abrirImportar(page);
    const t = await elegirYVerResumen(
      page,
      comoArchivo(armarArchivo([{ id: idLocal, apodo: "Mateo" }], "2026-12-05T15:30:00.000Z")),
      "Mateo",
    );
    await radio(t, "Reemplazar").check();
    await botonImportar(page).click();
    await expect(confirmacion(page)).toContainText(AVISO_RECIENTE);
  });
});

test.describe("límite de 8 perfiles", () => {
  test("7 en el equipo + 2 copias: explica cuántos caben, «Importar» desactivado hasta omitir uno", async ({
    page,
  }) => {
    const apodos = Array.from({ length: 7 }, (_, i) => `Local${i + 1}`);
    await sembrarPerfiles(
      page,
      apodos.map((apodo) => ({ apodo })),
    );
    await abrirImportar(page);
    const archivo = armarArchivo([
      { id: "f1", apodo: "Local1" },
      { id: "f2", apodo: "Local2" },
    ]);
    await elegirYVerResumen(page, comoArchivo(archivo), "Local1");
    await expect(page.getByText(/cabe/i).first()).toBeVisible();
    await expect.poll(() => desactivado(botonImportar(page))).toBe(true);

    await radio(tarjetaResumen(page, "Local2"), "Omitir").check();
    await expect.poll(() => desactivado(botonImportar(page))).toBe(false);
    await botonImportar(page).click();
    await expect(listo(page)).toBeVisible();
    expect((await leerBase(page)).perfiles).toHaveLength(8);
  });

  test("6 en el equipo + 3 nuevos: desactivado hasta omitir uno de los nuevos", async ({
    page,
  }) => {
    await sembrarPerfiles(
      page,
      Array.from({ length: 6 }, (_, i) => ({ apodo: `Local${i + 1}` })),
    );
    await abrirImportar(page);
    const archivo = armarArchivo([
      { id: "f1", apodo: "Ana" },
      { id: "f2", apodo: "Beto" },
      { id: "f3", apodo: "Carla" },
    ]);
    await elegirYVerResumen(page, comoArchivo(archivo), "Ana");
    await expect(page.getByText(/cabe/i).first()).toBeVisible();
    await expect.poll(() => desactivado(botonImportar(page))).toBe(true);
    await botonImportar(page).click({ force: true });
    await page.waitForTimeout(300);
    expect((await leerBase(page)).perfiles).toHaveLength(6);

    await omitir(tarjetaResumen(page, "Carla")).check();
    await expect.poll(() => desactivado(botonImportar(page))).toBe(false);
    await botonImportar(page).click();
    await expect(listo(page)).toBeVisible();
    const apodos = (await leerBase(page)).perfiles.map((p) => p.apodo);
    expect(apodos).toHaveLength(8);
    expect(apodos).not.toContain("Carla");
  });
});

test.describe("doble toque y fallos a mitad", () => {
  test("doble toque en «Importar»: se importa una sola vez", async ({ page }) => {
    await page.goto("/");
    await esperarBase(page);
    await abrirImportar(page);
    const archivo = armarArchivo([{ id: "f1", apodo: "Ana", sesiones: 2 }]);
    await elegirYVerResumen(page, comoArchivo(archivo), "Ana");
    await botonImportar(page).dblclick();
    await expect(listo(page)).toBeVisible();
    await page.waitForTimeout(300);
    const base = await volcarBase(page);
    expect(base.perfiles).toHaveLength(1);
    expect(base.sesiones).toHaveLength(2);
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("doble toque en la confirmación de Reemplazar: se reemplaza una sola vez", async ({
    page,
  }) => {
    await sembrarPerfiles(page, [{ apodo: "Mateo", conDatos: true }]);
    await abrirImportar(page);
    const t = await elegirYVerResumen(
      page,
      comoArchivo(armarArchivo([{ id: "f1", apodo: "Mateo", sesiones: 3 }])),
      "Mateo",
    );
    await radio(t, "Reemplazar").check();
    await botonImportar(page).click();
    await expect(confirmacion(page)).toBeVisible();
    await botonConfirmar(confirmacion(page)).dblclick();
    await expect(listo(page)).toBeVisible();
    await page.waitForTimeout(300);
    const base = await volcarBase(page);
    expect(base.perfiles?.map((p) => p.id)).toEqual(["f1"]);
    expect(base.sesiones).toHaveLength(3);
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("otra pestaña crea un perfil con ese apodo antes de importar: no cambia nada y ofrece «Reintentar»", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    await esperarBase(page);
    await abrirImportar(page);
    await elegirYVerResumen(
      page,
      comoArchivo(
        armarArchivo([
          { id: "f1", apodo: "Mateo" },
          { id: "f2", apodo: "Lucia" },
        ]),
      ),
      "Mateo",
    );
    const otra = await context.newPage();
    await crearConLaInterfaz(otra, "Mateo");
    await otra.close();
    const antes = await volcarBase(page);

    await botonImportar(page).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByText(TECNICO)).toHaveCount(0);
    await expect(accion(page, "Reintentar")).toBeVisible();
    await expect(listo(page)).toHaveCount(0);
    expect(await volcarBase(page)).toEqual(antes);
  });

  test("la base falla al importar: mensaje claro con «Reintentar» y no se escribe nada", async ({
    page,
  }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await sembrarPerfiles(page, [{ apodo: "Carla", conDatos: true }]);
    await abrirImportar(page);
    await elegirYVerResumen(page, comoArchivo(armarArchivo([{ id: "f1", apodo: "Ana" }])), "Ana");
    const antes = await leerBase(page);
    await romperBase(page);
    await botonImportar(page).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByText(TECNICO)).toHaveCount(0);
    await expect(accion(page, "Reintentar")).toBeVisible();
    await expect(listo(page)).toHaveCount(0);
    expect(await leerBase(page)).toEqual(antes);
    expect(errores).toEqual([]);
  });
});

test.describe("privacidad y uso sin conexión", () => {
  test("sin conexión se puede importar igual", async ({ page, context }) => {
    await listoElSw(page);
    await context.setOffline(true);
    await page.goto("/importar");
    await expect(tituloImportar(page)).toBeVisible();
    await elegirYVerResumen(page, comoArchivo(armarArchivo([{ id: "f1", apodo: "Ana" }])), "Ana");
    await botonImportar(page).click();
    await expect(listo(page)).toBeVisible();
    expect((await perfilesCrudos(page)).map((p) => p.apodo)).toEqual(["Ana"]);
  });

  test("todo el recorrido no pide nada fuera del sitio", async ({ page, context, baseURL }) => {
    const ajenas: string[] = [];
    context.on("request", (r) => {
      if (!r.url().startsWith(baseURL ?? "") && !/^(data|blob):/.test(r.url()))
        ajenas.push(r.url());
    });
    await abrirImportar(page);
    await elegirYVerResumen(page, comoArchivo(armarArchivo([{ id: "f1", apodo: "Ana" }])), "Ana");
    await botonImportar(page).click();
    await expect(listo(page)).toBeVisible();
    await accion(page, "Continuar").click();
    await expect(page).toHaveURL(/\/inicio$/);
    expect(ajenas).toEqual([]);
  });

  test("con las cabeceras reales (CSP): importar no provoca violaciones ni errores", async ({
    page,
  }) => {
    const sitio = await servirDistConCabeceras();
    try {
      const problemas: string[] = [];
      page.on("pageerror", (e) => problemas.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") problemas.push(m.text());
      });
      await page.addInitScript(() => {
        document.addEventListener("securitypolicyviolation", (e) =>
          console.error(`CSP: ${e.violatedDirective} ${e.blockedURI}`),
        );
      });
      await page.goto(`${sitio.url}/importar`);
      await expect(tituloImportar(page)).toBeVisible();
      // Un archivo inválido y uno válido: las dos ramas de la validación (zod sin eval).
      await elegirArchivo(page, comoArchivo("no soy un respaldo"));
      await expect(page.getByRole("alert")).toContainText(MENSAJES.no_es_respaldo);
      await elegirYVerResumen(page, comoArchivo(armarArchivo([{ id: "f1", apodo: "Ana" }])), "Ana");
      await botonImportar(page).click();
      await expect(listo(page)).toBeVisible();
      expect(problemas).toEqual([]);
    } finally {
      await sitio.cerrar();
    }
  });
});
