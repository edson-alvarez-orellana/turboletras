// @QA: el script de contenido (`npm run test:contenido`, scripts/validar-contenido.mjs).
// Bolt 006: sin textos terminaba bien con «Sin contenido todavía».
// Bolt 018: ya hay contenido (src/contenido/textos.ts, con TEST_INICIAL) y el validador lo revisa de
// verdad. Escritas antes de implementar (D-31).
//
// Interfaz fijada para @Builder:
// - `node scripts/validar-contenido.mjs` (sin argumentos) valida el contenido real del curso, el de
//   src/contenido/textos.ts (cómo lo lee es decisión del Builder: por ejemplo, un JSON que textos.ts
//   importa y el script lee, o extraer el objeto del archivo). Termina con código 0 y en la salida
//   estándar nombra cada texto revisado por su id y sus palabras (por ejemplo
//   «test-inicial: 372 palabras, 7 párrafos, 5 preguntas. Bien.»).
// - `node scripts/validar-contenido.mjs <archivo.json>` valida en su lugar los textos de ese archivo:
//   un arreglo JSON de objetos con la forma de `TextoCurso`. Así se prueba que el validador rechaza
//   un texto inválido sin tocar el contenido real.
// - Si algún texto no cumple, termina con código distinto de 0 y escribe en la salida de error un
//   mensaje claro por problema, con el id del texto y qué falla (palabras, párrafos, preguntas,
//   tipos, opciones o correcta). Sin trazas de pila.
// - Un archivo que no existe o que no es JSON válido también termina con código distinto de 0 y un
//   mensaje claro, sin traza de pila.
// - Reglas para un texto con `es_test: true`: entre 300 y 600 palabras (separadas por espacios),
//   al menos 2 párrafos y ninguno vacío, exactamente 5 preguntas (2 «literal», 2 «inferencia» y
//   1 «idea_principal»), cada una con 4 opciones distintas (sin distinguir mayúsculas ni espacios
//   de los bordes) y no vacías, `correcta` entero entre 0 y 3, e ids de pregunta únicos.
// - src/contenido/curso.ts no es un texto: el validador lo ignora.
//
// Bolt 019 (cuestionario «Detective de hábitos», src/contenido/habitos.json). Interfaz fijada:
// - Sin argumentos valida TAMBIÉN src/contenido/habitos.json y, si está bien, escribe en la salida
//   estándar una línea con «habitos» y «9 preguntas» (por ejemplo «habitos: 9 preguntas, 8 hábitos.
//   Bien.»).
// - Con un argumento, si el JSON es un OBJETO (forma { habitos, preguntas }) valida ese cuestionario;
//   si es un arreglo, sigue validando textos como antes. Cualquier otra cosa: código distinto de 0.
// - Reglas del cuestionario: exactamente 9 preguntas; cada una con id no vacío y único, enunciado no
//   vacío, un hábito conocido (las 8 claves de `Habito`) que esté en `habitos`, y `respuestas` con
//   exactamente 3 textos no vacíos (0, 1 y 2 puntos, por su posición). En `habitos`: claves
//   conocidas y sin repetir, frase no vacía, unidad entera entre 0 y 8 (docs/curso.md) y al menos
//   una pregunta por hábito.
// - Si falla: código distinto de 0 y, en la salida de error, un mensaje por problema con el id de la
//   pregunta o la clave del hábito y qué falla (pregunta(s), respuesta(s), hábito, unidad, frase,
//   enunciado, id). Informa todos los problemas, sin trazas de pila.
//
// Bolt 020 (textos según su uso y la estructura del curso en src/contenido/curso.json). Interfaz
// fijada:
// - Cada texto lleva `uso` (obligatorio: "test", "practica" o "capitulo") y `genero` (null, salvo en
//   "capitulo", donde es obligatorio y es "misterio", "aventura" o "ciencia_ficcion").
// - `es_test` es true si y solo si `uso` es "test".
// - El largo depende del uso (reemplaza el 300 a 600 de antes): test de 330 a 420 palabras,
//   práctica de 200 a 300 y capítulo de 300 a 600. Las reglas de las preguntas del test siguen igual.
// - Sin argumentos, además, cada id de `textos` de las lecciones de src/contenido/curso.json debe
//   existir en textos.json; si no, falla nombrando la lección o el texto que falta. Las rutas se leen
//   desde el directorio de trabajo (como hoy textos.json y habitos.json): las pruebas copian el
//   contenido a una carpeta temporal y corren el script ahí para probar el rechazo.
// - Con un archivo como argumento NO se cruza con curso.json (solo se validan esos textos).
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const SCRIPT = join(process.cwd(), "scripts", "validar-contenido.mjs");
const carpeta = mkdtempSync(join(tmpdir(), "validar-contenido-"));
afterAll(() => rmSync(carpeta, { recursive: true, force: true }));

function correr(...args: string[]) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: process.cwd(),
    encoding: "utf8",
  });
}

/** Corre el script sin argumentos en otra carpeta (con su propio src/contenido). */
function correrEn(cwd: string) {
  return spawnSync(process.execPath, [SCRIPT], { cwd, encoding: "utf8" });
}

let n = 0;
function conArchivo(contenido: unknown): ReturnType<typeof correr> {
  const ruta = join(carpeta, `textos-${n++}.json`);
  writeFileSync(ruta, typeof contenido === "string" ? contenido : JSON.stringify(contenido));
  return correr(ruta);
}

type Pregunta = {
  id: string;
  tipo: string;
  enunciado: string;
  opciones: string[];
  correcta: number;
};
type Texto = {
  id: string;
  titulo: string;
  parrafos: string[];
  es_test: boolean;
  uso: string;
  genero: string | null;
  preguntas: Pregunta[];
};

const palabras = (n: number, semilla: string) =>
  Array.from({ length: n }, (_, i) => `${semilla}${i}`).join(" ");

const pregunta = (i: number, tipo: string): Pregunta => ({
  id: `prueba-${i}`,
  tipo,
  enunciado: `¿Pregunta número ${i}?`,
  opciones: [`Opción A ${i}`, `Opción B ${i}`, `Opción C ${i}`, `Opción D ${i}`],
  correcta: i % 4,
});

/** Un texto de test válido: 400 palabras en 4 párrafos y las 5 preguntas con sus tipos. */
function valido(id = "texto-de-prueba"): Texto {
  return {
    id,
    titulo: "Texto de prueba",
    parrafos: [palabras(100, "a"), palabras(100, "b"), palabras(100, "c"), palabras(100, "d")],
    es_test: true,
    uso: "test",
    genero: null,
    preguntas: [
      pregunta(1, "literal"),
      pregunta(2, "literal"),
      pregunta(3, "inferencia"),
      pregunta(4, "inferencia"),
      pregunta(5, "idea_principal"),
    ],
  };
}

/** Rechazado: código distinto de 0, el id en el mensaje, el motivo y sin traza de pila. */
function esperarRechazo(r: ReturnType<typeof correr>, id: string, motivo: RegExp) {
  const salida = `${r.stdout}\n${r.stderr}`;
  expect(r.status, salida).not.toBe(0);
  expect(r.status, "terminó por una señal, no por la validación").not.toBeNull();
  expect(r.stderr, salida).toContain(id);
  expect(r.stderr, salida).toMatch(motivo);
  expect(r.stderr, "sin trazas de pila").not.toMatch(/^\s+at\s/m);
}

describe("el contenido real del curso", () => {
  it("termina bien y nombra el test de lectura con sus 372 palabras", () => {
    const r = correr();
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    expect(r.stdout).toContain("test-inicial");
    expect(r.stdout).toMatch(/372/);
    // Ya no es la versión vacía del arnés.
    expect(r.stdout).not.toContain("Sin contenido todavía");
  });

  it("Bolt 020: también nombra los 3 textos de práctica", () => {
    const r = correr();
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    for (const id of ["practica-1", "practica-2", "practica-3"]) expect(r.stdout).toContain(id);
  });
});

describe("con un archivo de textos (interfaz para probar el validador)", () => {
  it("un texto válido termina bien y se nombra", () => {
    const r = conArchivo([valido("valido-1")]);
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    expect(r.stdout).toContain("valido-1");
  });

  it("en los bordes del test (330 y 420 palabras, Bolt 020) sigue siendo válido", () => {
    const corto = valido("borde-330");
    corto.parrafos = [palabras(165, "a"), palabras(165, "b")];
    const largo = valido("borde-420");
    largo.parrafos = [palabras(210, "a"), palabras(210, "b")];
    const r = conArchivo([corto, largo]);
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
  });

  it("un test de menos de 330 palabras: falla (también con 300, que antes valía)", () => {
    const t = valido("corto");
    t.parrafos = [palabras(165, "a"), palabras(164, "b")];
    esperarRechazo(conArchivo([t]), "corto", /palabras/i);
    const antes = valido("corto-300");
    antes.parrafos = [palabras(150, "a"), palabras(150, "b")];
    esperarRechazo(conArchivo([antes]), "corto-300", /palabras/i);
  });

  it("un test de más de 420 palabras: falla (también con 600, que antes valía)", () => {
    const t = valido("largo");
    t.parrafos = [palabras(210, "a"), palabras(211, "b")];
    esperarRechazo(conArchivo([t]), "largo", /palabras/i);
    const antes = valido("largo-600");
    antes.parrafos = [palabras(300, "a"), palabras(300, "b")];
    esperarRechazo(conArchivo([antes]), "largo-600", /palabras/i);
  });

  it("un solo párrafo o un párrafo vacío: falla", () => {
    const uno = valido("un-parrafo");
    uno.parrafos = [palabras(400, "a")];
    esperarRechazo(conArchivo([uno]), "un-parrafo", /p[aá]rrafo/i);
    const vacio = valido("parrafo-vacio");
    vacio.parrafos = [palabras(200, "a"), "   ", palabras(200, "b")];
    esperarRechazo(conArchivo([vacio]), "parrafo-vacio", /p[aá]rrafo/i);
  });

  it("4 o 6 preguntas: falla", () => {
    const cuatro = valido("cuatro");
    cuatro.preguntas = cuatro.preguntas.slice(0, 4);
    esperarRechazo(conArchivo([cuatro]), "cuatro", /pregunta/i);
    const seis = valido("seis");
    seis.preguntas = [...seis.preguntas, pregunta(6, "literal")];
    esperarRechazo(conArchivo([seis]), "seis", /pregunta/i);
  });

  it("tipos que no son 2 literales, 2 de inferencia y 1 de idea principal: falla", () => {
    const t = valido("tipos");
    t.preguntas = [
      pregunta(1, "literal"),
      pregunta(2, "literal"),
      pregunta(3, "literal"),
      pregunta(4, "inferencia"),
      pregunta(5, "idea_principal"),
    ];
    esperarRechazo(conArchivo([t]), "tipos", /literal|inferencia|tipo/i);
    const sinIdea = valido("sin-idea");
    sinIdea.preguntas[4] = pregunta(5, "vocabulario");
    esperarRechazo(conArchivo([sinIdea]), "sin-idea", /idea|tipo/i);
  });

  it("una pregunta con 3 o 5 opciones: falla", () => {
    const tres = valido("tres-opciones");
    (tres.preguntas[0] as Pregunta).opciones = ["Uno", "Dos", "Tres"];
    esperarRechazo(conArchivo([tres]), "tres-opciones", /opci[oó]n/i);
    const cinco = valido("cinco-opciones");
    (cinco.preguntas[2] as Pregunta).opciones = ["Uno", "Dos", "Tres", "Cuatro", "Cinco"];
    esperarRechazo(conArchivo([cinco]), "cinco-opciones", /opci[oó]n/i);
  });

  it("opciones repetidas (también con otra mayúscula o espacios) o vacías: falla", () => {
    const repetida = valido("repetida");
    (repetida.preguntas[1] as Pregunta).opciones = ["Uno", "Dos", "Tres", "Dos"];
    esperarRechazo(conArchivo([repetida]), "repetida", /opci[oó]n|distint|repetid/i);
    const mayuscula = valido("mayuscula");
    (mayuscula.preguntas[1] as Pregunta).opciones = ["Uno", "Dos", "Tres", " dos "];
    esperarRechazo(conArchivo([mayuscula]), "mayuscula", /opci[oó]n|distint|repetid/i);
    const vacia = valido("opcion-vacia");
    (vacia.preguntas[3] as Pregunta).opciones = ["Uno", "Dos", "", "Cuatro"];
    esperarRechazo(conArchivo([vacia]), "opcion-vacia", /opci[oó]n|vac[ií]a/i);
  });

  it("correcta fuera de rango, decimal o ausente: falla", () => {
    for (const [id, correcta] of [
      ["correcta-4", 4],
      ["correcta-negativa", -1],
      ["correcta-decimal", 1.5],
      ["correcta-texto", "1"],
      ["correcta-null", null],
    ] as const) {
      const t = valido(id);
      (t.preguntas[0] as unknown as Record<string, unknown>).correcta = correcta;
      esperarRechazo(conArchivo([t]), id, /correcta/i);
    }
  });

  it("ids de pregunta repetidos: falla", () => {
    const t = valido("ids-repetidos");
    (t.preguntas[1] as Pregunta).id = "prueba-1";
    esperarRechazo(conArchivo([t]), "ids-repetidos", /id|pregunta/i);
  });

  it("si un texto falla entre varios válidos, el resultado es falla y nombra al que falla", () => {
    const malo = valido("el-malo");
    malo.preguntas = malo.preguntas.slice(0, 2);
    const r = conArchivo([valido("bueno-1"), malo, valido("bueno-2")]);
    esperarRechazo(r, "el-malo", /pregunta/i);
    expect(r.stderr).not.toContain("bueno-1");
  });

  it("varios problemas a la vez: los informa todos, no solo el primero", () => {
    const t = valido("varios");
    t.parrafos = [palabras(50, "a"), palabras(50, "b")];
    (t.preguntas[0] as Pregunta).opciones = ["Uno", "Dos", "Tres"];
    const r = conArchivo([t]);
    esperarRechazo(r, "varios", /palabras/i);
    expect(r.stderr).toMatch(/opci[oó]n/i);
  });

  it("un archivo que no existe o que no es JSON: falla con un mensaje claro", () => {
    const noExiste = correr(join(carpeta, "no-existe.json"));
    expect(noExiste.status).not.toBe(0);
    expect(noExiste.stderr.trim().length).toBeGreaterThan(0);
    expect(noExiste.stderr).not.toMatch(/^\s+at\s/m);
    const roto = conArchivo("{ esto no es JSON");
    expect(roto.status).not.toBe(0);
    expect(roto.stderr.trim().length).toBeGreaterThan(0);
    expect(roto.stderr).not.toMatch(/^\s+at\s/m);
  });

  it("un texto sin la forma esperada (sin preguntas, párrafos que no son texto): falla sin romperse", () => {
    const r = conArchivo([
      { id: "deforme", titulo: "x", es_test: true, uso: "test", genero: null, parrafos: [1, 2] },
    ]);
    expect(r.status).not.toBe(0);
    expect(r.status).not.toBeNull();
    expect(r.stderr).toContain("deforme");
    expect(r.stderr).not.toMatch(/^\s+at\s/m);
  });
});

// ---------- Bolt 020: uso, género y largo según el uso ----------

/** Un texto de práctica válido: 250 palabras en 2 párrafos, sin género, con 5 preguntas. */
function practicaValida(id = "practica-prueba"): Texto {
  return {
    ...valido(id),
    parrafos: [palabras(125, "a"), palabras(125, "b")],
    es_test: false,
    uso: "practica",
  };
}

/** Un capítulo válido: 450 palabras en 3 párrafos, con género. */
function capituloValido(id = "capitulo-prueba", genero = "misterio"): Texto {
  return {
    ...valido(id),
    parrafos: [palabras(150, "a"), palabras(150, "b"), palabras(150, "c")],
    es_test: false,
    uso: "capitulo",
    genero,
  };
}

describe("Bolt 020: el uso y el género de cada texto", () => {
  it("una práctica y un capítulo (de cada género) válidos terminan bien y se nombran", () => {
    const r = conArchivo([
      practicaValida("prac-ok"),
      capituloValido("cap-misterio", "misterio"),
      capituloValido("cap-aventura", "aventura"),
      capituloValido("cap-cf", "ciencia_ficcion"),
    ]);
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    for (const id of ["prac-ok", "cap-misterio", "cap-aventura", "cap-cf"])
      expect(r.stdout).toContain(id);
  });

  it("sin uso, o con un uso desconocido o que no es texto: falla y lo dice", () => {
    for (const [id, uso] of [
      ["sin-uso", undefined],
      ["uso-raro", "lectura"],
      ["uso-null", null],
      ["uso-numero", 1],
    ] as const) {
      const t = valido(id) as unknown as Record<string, unknown>;
      if (uso === undefined) delete t.uso;
      else t.uso = uso;
      esperarRechazo(conArchivo([t]), id, /uso/i);
    }
  });

  it("un test o una práctica con género: falla (el género es solo de los capítulos)", () => {
    const test = valido("test-con-genero");
    test.genero = "misterio";
    esperarRechazo(conArchivo([test]), "test-con-genero", /g[eé]nero/i);
    const prac = practicaValida("prac-con-genero");
    prac.genero = "aventura";
    esperarRechazo(conArchivo([prac]), "prac-con-genero", /g[eé]nero/i);
  });

  it("sin el campo genero (ni siquiera null): falla", () => {
    const t = practicaValida("prac-sin-genero") as unknown as Record<string, unknown>;
    delete t.genero;
    esperarRechazo(conArchivo([t]), "prac-sin-genero", /g[eé]nero/i);
  });

  it("un capítulo sin género o con un género desconocido: falla", () => {
    const sin = capituloValido("cap-sin-genero") as unknown as Record<string, unknown>;
    sin.genero = null;
    esperarRechazo(conArchivo([sin]), "cap-sin-genero", /g[eé]nero/i);
    const raro = capituloValido("cap-genero-raro", "terror");
    esperarRechazo(conArchivo([raro]), "cap-genero-raro", /g[eé]nero/i);
    // «mezclar» es una preferencia del perfil, no el género de un texto.
    const mezclar = capituloValido("cap-mezclar", "mezclar");
    esperarRechazo(conArchivo([mezclar]), "cap-mezclar", /g[eé]nero/i);
  });

  it("es_test debe coincidir con el uso: un test con es_test false o una práctica con true fallan", () => {
    const test = valido("test-sin-es-test");
    test.es_test = false;
    esperarRechazo(conArchivo([test]), "test-sin-es-test", /es_test|test/i);
    const prac = practicaValida("prac-es-test");
    prac.es_test = true;
    esperarRechazo(conArchivo([prac]), "prac-es-test", /es_test|test/i);
    const cap = capituloValido("cap-es-test");
    cap.es_test = true;
    esperarRechazo(conArchivo([cap]), "cap-es-test", /es_test|test/i);
  });
});

describe("Bolt 020: el largo según el uso", () => {
  it("práctica: 200 y 300 palabras valen; 199 y 301 fallan", () => {
    const corta = practicaValida("prac-200");
    corta.parrafos = [palabras(100, "a"), palabras(100, "b")];
    const larga = practicaValida("prac-300");
    larga.parrafos = [palabras(150, "a"), palabras(150, "b")];
    const r = conArchivo([corta, larga]);
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    const menos = practicaValida("prac-199");
    menos.parrafos = [palabras(100, "a"), palabras(99, "b")];
    esperarRechazo(conArchivo([menos]), "prac-199", /palabras/i);
    const mas = practicaValida("prac-301");
    mas.parrafos = [palabras(150, "a"), palabras(151, "b")];
    esperarRechazo(conArchivo([mas]), "prac-301", /palabras/i);
  });

  it("capítulo: 300 y 600 palabras valen; 299 y 601 fallan", () => {
    const corto = capituloValido("cap-300");
    corto.parrafos = [palabras(150, "a"), palabras(150, "b")];
    const largo = capituloValido("cap-600");
    largo.parrafos = [palabras(300, "a"), palabras(300, "b")];
    const r = conArchivo([corto, largo]);
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    const menos = capituloValido("cap-299");
    menos.parrafos = [palabras(150, "a"), palabras(149, "b")];
    esperarRechazo(conArchivo([menos]), "cap-299", /palabras/i);
    const mas = capituloValido("cap-601");
    mas.parrafos = [palabras(300, "a"), palabras(301, "b")];
    esperarRechazo(conArchivo([mas]), "cap-601", /palabras/i);
  });

  it("el largo de un uso no vale para otro: 250 palabras es práctica, no test; 400 es test, no práctica", () => {
    const test = valido("test-250");
    test.parrafos = [palabras(125, "a"), palabras(125, "b")];
    esperarRechazo(conArchivo([test]), "test-250", /palabras/i);
    const prac = practicaValida("prac-400");
    prac.parrafos = [palabras(200, "a"), palabras(200, "b")];
    esperarRechazo(conArchivo([prac]), "prac-400", /palabras/i);
  });

  it("una práctica también necesita 2 párrafos o más y opciones bien formadas", () => {
    const uno = practicaValida("prac-un-parrafo");
    uno.parrafos = [palabras(250, "a")];
    esperarRechazo(conArchivo([uno]), "prac-un-parrafo", /p[aá]rrafo/i);
    const opciones = practicaValida("prac-tres-opciones");
    (opciones.preguntas[0] as Pregunta).opciones = ["Uno", "Dos", "Tres"];
    esperarRechazo(conArchivo([opciones]), "prac-tres-opciones", /opci[oó]n/i);
  });
});

describe("Bolt 020: los textos de las lecciones (src/contenido/curso.json) existen", () => {
  const RAIZ = process.cwd();
  /** Copia el contenido real a una carpeta temporal y devuelve su ruta (con src/contenido). */
  function copiaDelContenido(): string {
    const destino = mkdtempSync(join(carpeta, "cwd-"));
    mkdirSync(join(destino, "src", "contenido"), { recursive: true });
    for (const f of ["textos.json", "habitos.json", "curso.json"])
      cpSync(join(RAIZ, "src", "contenido", f), join(destino, "src", "contenido", f));
    return destino;
  }
  const rutaCurso = (cwd: string) => join(cwd, "src", "contenido", "curso.json");

  /** Agrega `extra` a la lista `textos` de la lección `leccionId`, esté donde esté en el JSON. */
  function agregarTexto(nodo: unknown, leccionId: string, extra: string): boolean {
    if (Array.isArray(nodo)) return nodo.some((x) => agregarTexto(x, leccionId, extra));
    if (!nodo || typeof nodo !== "object") return false;
    const o = nodo as Record<string, unknown>;
    if (o.id === leccionId && Array.isArray(o.textos)) {
      o.textos.push(extra);
      return true;
    }
    return Object.values(o).some((v) => agregarTexto(v, leccionId, extra));
  }

  it("con el contenido real copiado tal cual, termina bien (control de la prueba)", () => {
    const r = correrEn(copiaDelContenido());
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    expect(r.stdout).toContain("practica-1");
  });

  it("una lección con un texto que no existe en textos.json: falla y nombra el texto o la lección", () => {
    const cwd = copiaDelContenido();
    const curso: unknown = JSON.parse(readFileSync(rutaCurso(cwd), "utf8"));
    expect(agregarTexto(curso, "u1-l1", "texto-fantasma"), "u1-l1 con textos en curso.json").toBe(
      true,
    );
    writeFileSync(rutaCurso(cwd), JSON.stringify(curso));
    const r = correrEn(cwd);
    const salida = `${r.stdout}\n${r.stderr}`;
    expect(r.status, salida).not.toBe(0);
    expect(r.status).not.toBeNull();
    expect(r.stderr, salida).toMatch(/texto-fantasma|u1-l1/);
    expect(r.stderr, "sin trazas de pila").not.toMatch(/^\s+at\s/m);
  });

  it("un texto que se borró de textos.json pero sigue en una lección: falla", () => {
    const cwd = copiaDelContenido();
    const ruta = join(cwd, "src", "contenido", "textos.json");
    const textos = JSON.parse(readFileSync(ruta, "utf8")) as { id: string }[];
    writeFileSync(ruta, JSON.stringify(textos.filter((t) => t.id !== "practica-2")));
    const r = correrEn(cwd);
    expect(r.status, `${r.stdout}\n${r.stderr}`).not.toBe(0);
    expect(r.stderr).toMatch(/practica-2/);
    expect(r.stderr).not.toMatch(/^\s+at\s/m);
  });

  it("con un archivo de textos como argumento no se cruza con curso.json", () => {
    // Un archivo con un solo texto válido: si se cruzara con el curso, faltarían los de práctica.
    const r = conArchivo([valido("solo-este")]);
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
  });
});

// ---------- Bolt 022: un capítulo 1 por género ----------
// Interfaz fijada (docs/bolts/022-capitulo-guiado.md y lo acordado con @Builder):
// - Sin argumentos (contenido real), además de lo anterior, exige al menos un capítulo (uso
//   "capitulo") de cada género: misterio, aventura y ciencia_ficcion. Si falta alguno, falla con el
//   mensaje «falta un capítulo de <genero>» (uno por género que falte), sin trazas de pila.
// - Con un archivo como argumento no se exige (solo se validan esos textos).

describe("Bolt 022: un capítulo por género en el contenido real", () => {
  const RAIZ = process.cwd();
  const GENEROS = ["misterio", "aventura", "ciencia_ficcion"] as const;
  type TextoJson = { id: string; uso: string; genero: string | null };

  function copia(): string {
    const destino = mkdtempSync(join(carpeta, "cwd-cap-"));
    mkdirSync(join(destino, "src", "contenido"), { recursive: true });
    for (const f of ["textos.json", "habitos.json", "curso.json"])
      cpSync(join(RAIZ, "src", "contenido", f), join(destino, "src", "contenido", f));
    return destino;
  }
  const ruta = (cwd: string, f: string) => join(cwd, "src", "contenido", f);
  const leerJson = <T>(r: string) => JSON.parse(readFileSync(r, "utf8")) as T;

  /** Quita los textos de esos ids de las listas `textos` de todas las lecciones. */
  function quitarDeLecciones(nodo: unknown, quitar: Set<string>): void {
    if (Array.isArray(nodo)) {
      for (const x of nodo) quitarDeLecciones(x, quitar);
      return;
    }
    if (!nodo || typeof nodo !== "object") return;
    const o = nodo as Record<string, unknown>;
    if (Array.isArray(o.textos) && typeof o.id === "string")
      o.textos = o.textos.filter((t) => !quitar.has(String(t)));
    for (const v of Object.values(o)) quitarDeLecciones(v, quitar);
  }

  /** Una copia del contenido sin los capítulos de esos géneros (ni en textos ni en lecciones). */
  function sinGeneros(...generos: string[]): string {
    const cwd = copia();
    const textos = leerJson<TextoJson[]>(ruta(cwd, "textos.json"));
    const fuera = textos.filter((t) => t.uso === "capitulo" && generos.includes(String(t.genero)));
    expect(fuera.length, `control: hay capítulos de ${generos.join(", ")}`).toBe(generos.length);
    const ids = new Set(fuera.map((t) => t.id));
    writeFileSync(ruta(cwd, "textos.json"), JSON.stringify(textos.filter((t) => !ids.has(t.id))));
    const curso = leerJson<unknown>(ruta(cwd, "curso.json"));
    quitarDeLecciones(curso, ids);
    writeFileSync(ruta(cwd, "curso.json"), JSON.stringify(curso));
    return cwd;
  }

  const falta = (g: string) => new RegExp(`falta un cap[ií]tulo de ${g}`, "i");

  it("el contenido real termina bien y nombra los 3 capítulos 1", () => {
    const r = correr();
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    for (const id of ["cap1-misterio", "cap1-aventura", "cap1-ciencia-ficcion"])
      expect(r.stdout).toContain(id);
    expect(r.stderr).not.toMatch(/falta un cap/i);
  });

  for (const g of GENEROS)
    it(`sin el capítulo de ${g}: falla con «falta un capítulo de ${g}»`, () => {
      const r = correrEn(sinGeneros(g));
      const salida = `${r.stdout}\n${r.stderr}`;
      expect(r.status, salida).not.toBe(0);
      expect(r.status, "terminó por una señal").not.toBeNull();
      expect(r.stderr, salida).toMatch(falta(g));
      for (const otro of GENEROS.filter((x) => x !== g))
        expect(r.stderr, `${otro} sí tiene capítulo`).not.toMatch(falta(otro));
      expect(r.stderr, "sin trazas de pila").not.toMatch(/^\s+at\s/m);
    });

  it("sin dos géneros: un mensaje por cada uno que falta", () => {
    const r = correrEn(sinGeneros("aventura", "ciencia_ficcion"));
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(falta("aventura"));
    expect(r.stderr).toMatch(falta("ciencia_ficcion"));
    expect(r.stderr).not.toMatch(falta("misterio"));
  });

  it("un capítulo que cambia de género deja a otro sin el suyo: falla", () => {
    const cwd = copia();
    const textos = leerJson<TextoJson[]>(ruta(cwd, "textos.json"));
    const a = textos.find((t) => t.uso === "capitulo" && t.genero === "aventura");
    expect(a, "control: hay capítulo de aventura").toBeDefined();
    if (a) a.genero = "misterio";
    writeFileSync(ruta(cwd, "textos.json"), JSON.stringify(textos));
    const r = correrEn(cwd);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(falta("aventura"));
  });

  it("con un archivo de textos como argumento no exige capítulos (solo valida ese archivo)", () => {
    const r = conArchivo([capituloValido("solo-misterio", "misterio")]);
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    expect(r.stderr).not.toMatch(/falta un cap/i);
  });
});

// ---------- Bolt 019: cuestionario de hábitos ----------

const CLAVES_HABITO = [
  "perder_renglon",
  "distraccion",
  "regresiones",
  "palabra_a_palabra",
  "vocalizacion",
  "olvidar_lo_leido",
  "palabras_dificiles",
  "mismo_ritmo",
] as const;

type HabitoJson = { habito: string; frase: string; unidad: unknown };
type PreguntaHabitoJson = { id: string; habito: string; enunciado: string; respuestas: unknown };
type Cuestionario = { habitos: HabitoJson[]; preguntas: PreguntaHabitoJson[] };

/** Un cuestionario válido: los 8 hábitos y 9 preguntas (regresiones con dos). */
function cuestionarioValido(): Cuestionario {
  const habitos = CLAVES_HABITO.map((habito, i) => ({
    habito,
    frase: `Frase del hábito ${habito}.`,
    unidad: Math.max(1, i),
  }));
  const deLaPregunta = [...CLAVES_HABITO.slice(0, 3), "regresiones", ...CLAVES_HABITO.slice(3)];
  const preguntas = deLaPregunta.map((habito, i) => ({
    id: `hab-${i + 1}`,
    habito,
    enunciado: `¿Pregunta ${i + 1} sobre ${habito}?`,
    respuestas: ["Casi nunca", "A veces", "Seguido"],
  }));
  return { habitos, preguntas };
}

function rechazoCuestionario(r: ReturnType<typeof correr>, clave: string, motivo: RegExp) {
  esperarRechazo(r, clave, motivo);
}

describe("el cuestionario de hábitos real (Bolt 019)", () => {
  it("sin argumentos también revisa habitos.json: termina bien y nombra sus 9 preguntas", () => {
    const r = correr();
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    expect(r.stdout).toMatch(/h[aá]bitos.*9 preguntas|9 preguntas.*h[aá]bitos/i);
    // Los textos se siguen revisando.
    expect(r.stdout).toContain("test-inicial");
  });
});

describe("con un archivo de cuestionario (objeto { habitos, preguntas })", () => {
  it("un cuestionario válido termina bien y dice sus 9 preguntas", () => {
    const r = conArchivo(cuestionarioValido());
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    expect(r.stdout).toMatch(/9 preguntas/);
  });

  it("8 o 10 preguntas: falla", () => {
    const ocho = cuestionarioValido();
    ocho.preguntas = ocho.preguntas.filter((p) => p.id !== "hab-4");
    const r8 = conArchivo(ocho);
    expect(r8.status).not.toBe(0);
    expect(r8.stderr).toMatch(/pregunta/i);
    expect(r8.stderr).toMatch(/8/);
    const diez = cuestionarioValido();
    diez.preguntas.push({ ...(diez.preguntas[0] as PreguntaHabitoJson), id: "hab-10" });
    const r10 = conArchivo(diez);
    expect(r10.status).not.toBe(0);
    expect(r10.stderr).toMatch(/pregunta/i);
    expect(r10.stderr).not.toMatch(/^\s+at\s/m);
  });

  it("una pregunta de un hábito desconocido: falla y nombra la pregunta", () => {
    const c = cuestionarioValido();
    (c.preguntas[5] as PreguntaHabitoJson).habito = "voz_interna";
    rechazoCuestionario(conArchivo(c), "hab-6", /h[aá]bito/i);
  });

  it("una pregunta de un hábito conocido que no está en la lista de hábitos: falla", () => {
    const c = cuestionarioValido();
    c.habitos = c.habitos.filter((h) => h.habito !== "mismo_ritmo");
    // La pregunta que queda suelta es la última (hab-9): se nombra por su id.
    rechazoCuestionario(conArchivo(c), "hab-9", /h[aá]bito/i);
  });

  it("2 o 4 respuestas, o respuestas que no son una lista: falla", () => {
    for (const [i, respuestas] of [
      [0, ["Casi nunca", "Seguido"]],
      [1, ["Nunca", "Casi nunca", "A veces", "Seguido"]],
      [2, "Casi nunca, A veces, Seguido"],
      [3, null],
    ] as const) {
      const c = cuestionarioValido();
      (c.preguntas[i] as PreguntaHabitoJson).respuestas = respuestas;
      rechazoCuestionario(conArchivo(c), `hab-${i + 1}`, /respuesta/i);
    }
  });

  it("una respuesta vacía o que no es texto: falla", () => {
    const vacia = cuestionarioValido();
    (vacia.preguntas[4] as PreguntaHabitoJson).respuestas = ["Casi nunca", "   ", "Seguido"];
    rechazoCuestionario(conArchivo(vacia), "hab-5", /respuesta/i);
    const numero = cuestionarioValido();
    (numero.preguntas[6] as PreguntaHabitoJson).respuestas = ["Casi nunca", 1, "Seguido"];
    rechazoCuestionario(conArchivo(numero), "hab-7", /respuesta/i);
  });

  it("un enunciado vacío: falla", () => {
    const c = cuestionarioValido();
    (c.preguntas[8] as PreguntaHabitoJson).enunciado = "  ";
    rechazoCuestionario(conArchivo(c), "hab-9", /enunciado/i);
  });

  it("ids de pregunta repetidos o vacíos: falla", () => {
    const rep = cuestionarioValido();
    (rep.preguntas[2] as PreguntaHabitoJson).id = "hab-1";
    rechazoCuestionario(conArchivo(rep), "hab-1", /id|repetid/i);
    const vacio = cuestionarioValido();
    (vacio.preguntas[2] as PreguntaHabitoJson).id = "";
    const r = conArchivo(vacio);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/id/i);
    expect(r.stderr).not.toMatch(/^\s+at\s/m);
  });

  it("una unidad que no existe (9, -1, decimal, texto o ausente): falla y nombra el hábito", () => {
    for (const unidad of [9, -1, 1.5, "2", null, undefined]) {
      const c = cuestionarioValido();
      (c.habitos[3] as HabitoJson).unidad = unidad;
      rechazoCuestionario(conArchivo(c), CLAVES_HABITO[3], /unidad/i);
    }
  });

  it("las unidades 0 y 8 (los bordes de curso.md) son válidas", () => {
    const c = cuestionarioValido();
    (c.habitos[0] as HabitoJson).unidad = 0;
    (c.habitos[7] as HabitoJson).unidad = 8;
    const r = conArchivo(c);
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
  });

  it("un hábito desconocido en la lista de hábitos: falla y lo nombra", () => {
    const c = cuestionarioValido();
    c.habitos.push({ habito: "leer_de_noche", frase: "Algo.", unidad: 1 });
    rechazoCuestionario(conArchivo(c), "leer_de_noche", /h[aá]bito/i);
  });

  it("un hábito repetido en la lista: falla", () => {
    const c = cuestionarioValido();
    c.habitos.push({ ...(c.habitos[1] as HabitoJson) });
    rechazoCuestionario(conArchivo(c), CLAVES_HABITO[1], /repetid|h[aá]bito/i);
  });

  it("un hábito de la lista sin ninguna pregunta: falla y lo nombra", () => {
    const c = cuestionarioValido();
    // La pregunta de vocalizacion pasa a ser de otro hábito: vocalizacion queda sin preguntas.
    const p = c.preguntas.find((x) => x.habito === "vocalizacion") as PreguntaHabitoJson;
    p.habito = "distraccion";
    rechazoCuestionario(conArchivo(c), "vocalizacion", /pregunta/i);
  });

  it("una frase vacía o que no es texto: falla", () => {
    const vacia = cuestionarioValido();
    (vacia.habitos[2] as HabitoJson).frase = " ";
    rechazoCuestionario(conArchivo(vacia), CLAVES_HABITO[2], /frase/i);
    const numero = cuestionarioValido();
    (numero.habitos[5] as unknown as Record<string, unknown>).frase = 3;
    rechazoCuestionario(conArchivo(numero), CLAVES_HABITO[5], /frase/i);
  });

  it("varios problemas a la vez: los informa todos", () => {
    const c = cuestionarioValido();
    (c.habitos[0] as HabitoJson).unidad = 12;
    (c.preguntas[1] as PreguntaHabitoJson).respuestas = ["Uno"];
    const r = conArchivo(c);
    rechazoCuestionario(r, CLAVES_HABITO[0], /unidad/i);
    expect(r.stderr).toContain("hab-2");
    expect(r.stderr).toMatch(/respuesta/i);
  });

  it("un objeto sin la forma esperada, o un JSON que no es lista ni objeto: falla sin romperse", () => {
    for (const contenido of [
      {},
      { habitos: "x", preguntas: 3 },
      { preguntas: [] },
      42,
      '"texto"',
    ]) {
      const r = conArchivo(contenido);
      expect(r.status, JSON.stringify(contenido)).not.toBe(0);
      expect(r.status).not.toBeNull();
      expect(r.stderr.trim().length).toBeGreaterThan(0);
      expect(r.stderr).not.toMatch(/^\s+at\s/m);
    }
  });

  it("preguntas o hábitos con elementos deformes (null, números): falla sin romperse", () => {
    const c = cuestionarioValido() as unknown as { habitos: unknown[]; preguntas: unknown[] };
    c.preguntas[0] = null;
    c.habitos[0] = 7;
    const r = conArchivo(c);
    expect(r.status).not.toBe(0);
    expect(r.status).not.toBeNull();
    expect(r.stderr).not.toMatch(/^\s+at\s/m);
  });
});
