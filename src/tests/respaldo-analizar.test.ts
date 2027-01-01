// @QA Bolt 011, historia 1: analizarRespaldo revisa el archivo entero ANTES de escribir nada.
// Firma supuesta (ver informe de @QA):
//   analizarRespaldo(texto: string, local: { perfiles: Perfil[]; ultimaSesionPorPerfil: Record<string, string> })
//     -> Promise<{ ok: true; informe: InformeRespaldo } | { ok: false; error: ErrorArchivo }>
// `ultimaSesionPorPerfil`: id de perfil LOCAL -> `creado_en` (ISO) de su sesión más reciente.
import { describe, expect, it } from "vitest";
import {
  type ErrorArchivo,
  type InformeRespaldo,
  MAX_BYTES_RESPALDO,
  type Perfil,
  type RegistrosPerfil,
  VERSION_ESQUEMA,
} from "../datos/contratos";
import { normalizarApodo } from "../datos/normalizar";
import { analizarRespaldo } from "../respaldo/analizar";
import { armarRespaldo } from "../respaldo/armar";
import { calcularHuella } from "../respaldo/huella";

const EXPORTADO = new Date("2026-12-07T15:30:00.000Z");

function perfil(id: string, apodo: string, extra: Partial<Perfil> = {}): Perfil {
  return {
    id,
    apodo,
    avatar: "gato",
    genero_preferido: "aventura",
    xp_total: 40,
    racha_actual: 2,
    racha_maxima: 5,
    ultima_actividad: "2026-12-06",
    gracia_usada_semana: null,
    meta_diaria_min: 10,
    tamano_letra: "grande",
    tema: "oscuro",
    creado_en: "2026-12-01T10:00:00.000Z",
    ultimo_respaldo: null,
    meta_cumplida_dia: null,
    recordatorio_respaldo: true,
    sonidos: false, // Bolt 027
    ...extra,
  };
}

/** Perfil con 2 lecciones, 2 sesiones, 3 respuestas y 2 medallas (todas las columnas de 5.1). */
function registros(id: string, apodo: string, extra: Partial<Perfil> = {}): RegistrosPerfil {
  return {
    perfil: perfil(id, apodo, extra),
    progreso_leccion: ["u1-l1", "u1-l2"].map((leccion, i) => ({
      perfil_id: id,
      leccion_id: leccion,
      estado: i === 0 ? "completada" : "en_curso",
      mejor_comprension: 80,
      intentos: i + 1,
      completada_en: i === 0 ? "2026-12-02T10:00:00.000Z" : null,
    })),
    sesiones: [1, 2].map((i) => ({
      id: `${id}-s${i}`,
      perfil_id: id,
      texto_id: "texto-1",
      leccion_id: "u1-l1",
      palabras: 200,
      tiempo_ms: 60000,
      ppm: 200,
      comprension_pct: 80,
      ppm_efectiva: 160,
      modo: "manual",
      tamano_salto: 3,
      palabras_por_grupo_media: 2.8,
      con_guia: false,
      ppm_configurada: null,
      es_test: false,
      fiable: true,
      creado_en: `2026-12-0${i + 1}T10:00:00.000Z`,
    })),
    respuestas: [`${id}-s1`, `${id}-s1`, `${id}-s2`].map((s, i) => ({
      id: `${id}-r${i + 1}`,
      sesion_id: s,
      pregunta_id: `q${i + 1}`,
      opcion_elegida: 1,
      correcta: i % 2 === 0,
    })),
    medallas_perfil: ["m1", "m2"].map((m) => ({
      perfil_id: id,
      medalla_id: m,
      obtenida_en: "2026-12-02T10:00:00.000Z",
    })),
    // Bolt 024 (D-44): los resultados de los juegos viajan con el perfil.
    resultados_juego: [
      {
        id: `${id}-j1`,
        perfil_id: id,
        leccion_id: "u1-l2",
        juego: "encuentra_renglon",
        puntaje: 7,
        total: 8,
        duracion_ms: 95_000,
        creado_en: "2026-12-02T10:10:00.000Z",
      },
    ],
  };
}

// biome-ignore lint/suspicious/noExplicitAny: estas pruebas corrompen el archivo a propósito
type Crudo = any;
const clon = (x: unknown): Crudo => JSON.parse(JSON.stringify(x));

async function archivo(lista: RegistrosPerfil[] = [registros("p1", "Ana")]): Promise<Crudo> {
  return clon(await armarRespaldo(lista, EXPORTADO, "0.1.0"));
}

/** Recalcula la huella como lo haría la app, para probar «huella correcta pero datos imposibles». */
async function rehuella(obj: Crudo): Promise<Crudo> {
  const { integridad: _fuera, ...contenido } = obj;
  return {
    ...obj,
    integridad: { algoritmo: "SHA-256", huella: await calcularHuella(contenido) },
  };
}

const SIN_LOCAL = { perfiles: [] as Perfil[], ultimaSesionPorPerfil: {} as Record<string, string> };

async function analizar(texto: string, local = SIN_LOCAL) {
  return analizarRespaldo(texto, local);
}

async function informeDe(texto: string, local = SIN_LOCAL): Promise<InformeRespaldo> {
  const r = await analizar(texto, local);
  if (!r.ok) throw new Error(`se esperaba un archivo válido y dio ${r.error}`);
  return r.informe;
}

async function errorDe(texto: string, local = SIN_LOCAL): Promise<ErrorArchivo | "ok"> {
  const r = await analizar(texto, local);
  return r.ok ? "ok" : r.error;
}

describe("MAX_BYTES_RESPALDO", () => {
  it("es 10 MB", () => {
    expect(MAX_BYTES_RESPALDO).toBe(10 * 1024 * 1024);
  });
});

describe("archivo válido", () => {
  it("un perfil: informe con la fecha del archivo, los registros tal cual y el resumen", async () => {
    const original = registros("p1", "Ana");
    const inf = await informeDe(JSON.stringify(await archivo([original])));
    expect(inf.exportado_en).toBe(EXPORTADO.toISOString());
    expect(inf.perfiles).toHaveLength(1);
    const p = inf.perfiles[0];
    expect(p?.registros).toEqual(original);
    expect(p?.resumen).toEqual({ sesiones: 2, xp: 40, medallas: 2 });
    expect(p?.choca).toBeNull();
  });

  it("varios perfiles, en el orden del archivo, cada uno con su resumen", async () => {
    const beto = registros("p2", "Beto", { xp_total: 15 });
    beto.sesiones = beto.sesiones.slice(0, 1);
    beto.respuestas = beto.respuestas.slice(0, 2);
    beto.medallas_perfil = [];
    const inf = await informeDe(JSON.stringify(await archivo([registros("p1", "Ana"), beto])));
    expect(inf.perfiles.map((p) => p.registros.perfil.apodo)).toEqual(["Ana", "Beto"]);
    expect(inf.perfiles.map((p) => p.resumen)).toEqual([
      { sesiones: 2, xp: 40, medallas: 2 },
      { sesiones: 1, xp: 15, medallas: 0 },
    ]);
  });

  it("ocho perfiles (el máximo) se aceptan", async () => {
    const ocho = Array.from({ length: 8 }, (_, i) => registros(`p${i}`, `Perfil${i}`));
    const inf = await informeDe(JSON.stringify(await archivo(ocho)));
    expect(inf.perfiles).toHaveLength(8);
  });

  it("perfil recién creado (listas vacías): resumen en cero", async () => {
    const vacio: RegistrosPerfil = {
      perfil: perfil("p1", "Ana", { xp_total: 0 }),
      progreso_leccion: [],
      sesiones: [],
      respuestas: [],
      medallas_perfil: [],
      resultados_juego: [],
    };
    const inf = await informeDe(JSON.stringify(await archivo([vacio])));
    expect(inf.perfiles[0]?.resumen).toEqual({ sesiones: 0, xp: 0, medallas: 0 });
  });

  it("el JSON con sangría (como lo dejaría un editor) también se acepta", async () => {
    const texto = JSON.stringify(await archivo(), null, 2);
    expect(await errorDe(texto)).toBe("ok");
  });

  it("apodo con marcas HTML, eñes y emojis se conserva tal cual (como texto)", async () => {
    const inf = await informeDe(JSON.stringify(await archivo([registros("p1", "<b>Ñu</b> 🦊")])));
    expect(inf.perfiles[0]?.registros.perfil.apodo).toBe("<b>Ñu</b> 🦊");
  });

  it("no trae apodo_normalizado ni claves desconocidas (es la salida de zod)", async () => {
    const a = await archivo();
    a.perfiles[0].perfil.apodo_normalizado = "otra cosa";
    a.perfiles[0].sesiones[0].clave_rara = "x";
    a.clave_raiz = 1;
    const inf = await informeDe(JSON.stringify(await rehuella(a)));
    const p = inf.perfiles[0]?.registros;
    expect(p && "apodo_normalizado" in p.perfil).toBe(false);
    expect(p && "clave_rara" in (p.sesiones[0] ?? {})).toBe(false);
  });

  it("nunca escribe: no necesita base ni repositorio y deja intactos los perfiles locales", async () => {
    const local = { perfiles: [perfil("p1", "Ana")], ultimaSesionPorPerfil: {} };
    const copia = clon(local);
    await analizar(JSON.stringify(await archivo()), local);
    expect(local).toEqual(copia);
  });
});

describe("tamaño", () => {
  it("más de 10 MB: muy_grande (sin intentar leerlo como JSON)", async () => {
    expect(await errorDe("x".repeat(MAX_BYTES_RESPALDO + 1))).toBe("muy_grande");
  });

  it("se mide en bytes, no en caracteres: 5,3 millones de «ñ» pasan de 10 MB", async () => {
    const texto = "ñ".repeat(MAX_BYTES_RESPALDO / 2 + 10);
    expect(texto.length).toBeLessThan(MAX_BYTES_RESPALDO);
    expect(await errorDe(texto)).toBe("muy_grande");
  });

  it("un respaldo válido justo bajo el límite no se rechaza por tamaño", async () => {
    const texto = JSON.stringify(await archivo());
    const relleno = texto + " ".repeat(MAX_BYTES_RESPALDO - texto.length - 1);
    expect(await errorDe(relleno)).toBe("ok");
  });
});

describe("no es un respaldo de la app", () => {
  const casos: [string, string][] = [
    ["vacío (0 bytes)", ""],
    ["solo espacios", "   \n\t "],
    ["texto cualquiera", "hola, esto no es JSON"],
    ["binario", "\u0000\u0001\u00ff\u00fePNG"],
    ["null", "null"],
    ["número", "42"],
    ["texto JSON", '"lectura-respaldo"'],
    ["arreglo", "[]"],
    ["arreglo con un objeto", '[{"formato":"lectura-respaldo"}]'],
    ["objeto vacío", "{}"],
    ["objeto sin formato", '{"perfiles":[]}'],
    ["otro formato", '{"formato":"otra-app","version_formato":1}'],
    ["formato no es texto", '{"formato":7}'],
  ];
  for (const [nombre, texto] of casos) {
    it(`${nombre}: no_es_respaldo`, async () => {
      expect(await errorDe(texto)).toBe("no_es_respaldo");
    });
  }

  it("un respaldo de verdad con otro `formato` (aunque la huella se recalcule): no_es_respaldo", async () => {
    const a = await archivo();
    a.formato = "lectura-respaldo-v2";
    expect(await errorDe(JSON.stringify(await rehuella(a)))).toBe("no_es_respaldo");
  });
});

describe("huella (dañado o incompleto)", () => {
  it("un carácter cambiado en el apodo: danado", async () => {
    const texto = JSON.stringify(await archivo());
    const alterado = texto.replace('"apodo":"Ana"', '"apodo":"Anb"');
    expect(alterado).not.toBe(texto);
    expect(await errorDe(alterado)).toBe("danado");
  });

  it("un número cambiado (XP): danado", async () => {
    const a = await archivo();
    a.perfiles[0].perfil.xp_total = 41;
    expect(await errorDe(JSON.stringify(a))).toBe("danado");
  });

  it("archivo cortado que sigue siendo JSON (le falta el último perfil): danado", async () => {
    const a = await archivo([registros("p1", "Ana"), registros("p2", "Beto")]);
    a.perfiles.pop();
    expect(await errorDe(JSON.stringify(a))).toBe("danado");
  });

  it("archivo cortado a la mitad (el texto ya no es JSON completo): danado", async () => {
    const texto = JSON.stringify(await archivo([registros("p1", "Ana"), registros("p2", "Beto")]));
    expect(await errorDe(texto.slice(0, Math.floor(texto.length / 2)))).toBe("danado");
  });

  it("le falta una sesión: danado", async () => {
    const a = await archivo();
    a.perfiles[0].sesiones.pop();
    expect(await errorDe(JSON.stringify(a))).toBe("danado");
  });

  it("sin el bloque integridad, sin huella o con huella vacía: danado", async () => {
    const a = await archivo();
    delete a.integridad;
    expect(await errorDe(JSON.stringify(a))).toBe("danado");
    const b = await archivo();
    delete b.integridad.huella;
    expect(await errorDe(JSON.stringify(b))).toBe("danado");
    const c = await archivo();
    c.integridad.huella = "";
    expect(await errorDe(JSON.stringify(c))).toBe("danado");
  });

  it("la misma huella en MAYÚSCULAS no vale (la huella es hexadecimal en minúsculas): danado", async () => {
    const a = await archivo();
    a.integridad.huella = String(a.integridad.huella).toUpperCase();
    expect(await errorDe(JSON.stringify(a))).toBe("danado");
  });

  it("se verifica sobre lo leído: una clave extra sin recalcular la huella la rompe", async () => {
    const a = await archivo();
    a.perfiles[0].perfil.clave_extra = "zod la descartaría";
    expect(await errorDe(JSON.stringify(a))).toBe("danado");
    const b = await archivo();
    b.extra_en_la_raiz = true;
    expect(await errorDe(JSON.stringify(b))).toBe("danado");
  });

  it("el orden de las claves no importa (la huella es canónica)", async () => {
    const a = await archivo();
    const { integridad, perfiles, ...resto } = a;
    const reordenado = { integridad, perfiles, ...resto };
    expect(await errorDe(JSON.stringify(reordenado))).toBe("ok");
  });
});

describe("versión más nueva", () => {
  it("version_formato futura: version_nueva", async () => {
    const a = await archivo();
    a.version_formato = 3; // Bolt 024: la 2 ya es la actual
    expect(await errorDe(JSON.stringify(await rehuella(a)))).toBe("version_nueva");
  });

  it("version_esquema futura: version_nueva", async () => {
    const a = await archivo();
    a.version_esquema = VERSION_ESQUEMA + 1;
    expect(await errorDe(JSON.stringify(await rehuella(a)))).toBe("version_nueva");
  });

  it("se revisa ANTES de la huella: versión futura con huella rota sigue siendo version_nueva", async () => {
    const a = await archivo();
    a.version_formato = 3;
    expect(await errorDe(JSON.stringify(a))).toBe("version_nueva");
  });

  it("se revisa ANTES de zod: una versión futura con estructura desconocida es version_nueva", async () => {
    const futuro = {
      formato: "lectura-respaldo",
      version_formato: 3,
      version_esquema: 7,
      datos_nuevos: { cosas: [1, 2, 3] },
    };
    expect(await errorDe(JSON.stringify(futuro))).toBe("version_nueva");
  });
});

describe("huella correcta pero datos imposibles: datos_invalidos", () => {
  async function conHuella(alterar: (a: Crudo) => void, lista?: RegistrosPerfil[]) {
    const a = await archivo(lista);
    alterar(a);
    return errorDe(JSON.stringify(await rehuella(a)));
  }
  const dos = () => [registros("p1", "Ana"), registros("p2", "Beto")];

  it("una sesión con perfil_id de otro perfil del archivo", async () => {
    expect(await conHuella((a) => (a.perfiles[0].sesiones[0].perfil_id = "p2"), dos())).toBe(
      "datos_invalidos",
    );
  });

  it("una lección o una medalla con perfil_id ajeno (o inexistente)", async () => {
    expect(
      await conHuella((a) => (a.perfiles[0].progreso_leccion[0].perfil_id = "p2"), dos()),
    ).toBe("datos_invalidos");
    expect(await conHuella((a) => (a.perfiles[0].medallas_perfil[0].perfil_id = "nadie"))).toBe(
      "datos_invalidos",
    );
  });

  it("una respuesta de una sesión que no existe", async () => {
    expect(await conHuella((a) => (a.perfiles[0].respuestas[0].sesion_id = "no-existe"))).toBe(
      "datos_invalidos",
    );
  });

  it("una respuesta de una sesión de OTRO perfil del archivo", async () => {
    expect(await conHuella((a) => (a.perfiles[0].respuestas[0].sesion_id = "p2-s1"), dos())).toBe(
      "datos_invalidos",
    );
  });

  it("dos perfiles con el mismo id", async () => {
    expect(
      await conHuella(() => {}, [registros("p1", "Ana"), { ...registros("p1", "Beto") }]),
    ).toBe("datos_invalidos");
  });

  it("dos sesiones con el mismo id (en el mismo perfil o en perfiles distintos)", async () => {
    expect(
      await conHuella((a) => {
        a.perfiles[0].sesiones[1].id = a.perfiles[0].sesiones[0].id;
      }),
    ).toBe("datos_invalidos");
    expect(
      await conHuella((a) => {
        a.perfiles[1].sesiones[0].id = "p1-s1";
        for (const r of a.perfiles[1].respuestas)
          if (r.sesion_id === "p2-s1") r.sesion_id = "p1-s1";
      }, dos()),
    ).toBe("datos_invalidos");
  });

  it("dos respuestas con el mismo id", async () => {
    expect(
      await conHuella((a) => {
        a.perfiles[0].respuestas[1].id = a.perfiles[0].respuestas[0].id;
      }),
    ).toBe("datos_invalidos");
  });

  it("apodo inválido: muy corto, más de 16 letras o solo espacios", async () => {
    for (const apodo of ["A", "Un apodo larguisimo", "     "]) {
      expect(await conHuella((a) => (a.perfiles[0].perfil.apodo = apodo)), apodo).toBe(
        "datos_invalidos",
      );
    }
  });

  it("tipos fuera del esquema (XP como texto, tema desconocido, perfiles que no es lista)", async () => {
    expect(await conHuella((a) => (a.perfiles[0].perfil.xp_total = "40"))).toBe("datos_invalidos");
    expect(await conHuella((a) => (a.perfiles[0].perfil.tema = "rosa"))).toBe("datos_invalidos");
    expect(await conHuella((a) => (a.perfiles = "no soy lista"))).toBe("datos_invalidos");
    expect(await conHuella((a) => (a.perfiles = []))).toBe("datos_invalidos");
  });

  it("largos fuera del esquema (id de 10 000 caracteres)", async () => {
    expect(await conHuella((a) => (a.perfiles[0].perfil.id = "a".repeat(10_000)))).toBe(
      "datos_invalidos",
    );
  });

  it("más de 8 perfiles en el archivo", async () => {
    const nueve = Array.from({ length: 8 }, (_, i) => registros(`p${i}`, `Perfil${i}`));
    expect(
      await conHuella((a) => {
        a.perfiles.push(clon(registros("p9", "Perfil9")));
      }, nueve),
    ).toBe("datos_invalidos");
  });

  it("`__proto__` en el archivo no contamina los objetos de la app", async () => {
    const a = await archivo();
    const texto = JSON.stringify(a).replace(
      '"perfil":{',
      '"perfil":{"__proto__":{"contaminado":true},',
    );
    const conProto = JSON.parse(texto);
    const r = await analizar(JSON.stringify(await rehuella(conProto)));
    expect(({} as Record<string, unknown>).contaminado).toBeUndefined();
    // Se rechaza, o se acepta descartando la clave: nunca llega al perfil que se escribirá.
    if (r.ok) {
      const p = r.informe.perfiles[0]?.registros.perfil as unknown as Record<string, unknown>;
      expect(Object.hasOwn(p, "__proto__")).toBe(false);
      expect(p.contaminado).toBeUndefined();
    } else {
      expect(r.error).toBe("datos_invalidos");
    }
  });
});

describe("avatar desconocido", () => {
  it("se cambia por el zorro y el archivo se acepta", async () => {
    const inf = await informeDe(
      JSON.stringify(await archivo([registros("p1", "Ana", { avatar: "dragon-de-la-v9" })])),
    );
    expect(inf.perfiles[0]?.registros.perfil.avatar).toBe("zorro");
  });

  it("un avatar conocido se conserva", async () => {
    const inf = await informeDe(JSON.stringify(await archivo([registros("p1", "Ana")])));
    expect(inf.perfiles[0]?.registros.perfil.avatar).toBe("gato");
  });
});

describe("choques con los perfiles del equipo", () => {
  const texto = async (lista: RegistrosPerfil[]) => JSON.stringify(await archivo(lista));

  it("sin perfiles locales nada choca", async () => {
    const inf = await informeDe(await texto([registros("p1", "Ana"), registros("p2", "Beto")]));
    expect(inf.perfiles.every((p) => p.choca === null)).toBe(true);
  });

  it("mismo id: choca por id (aunque el apodo sea otro)", async () => {
    const local = perfil("p1", "Anita", { ultima_actividad: null });
    const inf = await informeDe(await texto([registros("p1", "Ana")]), {
      perfiles: [local],
      ultimaSesionPorPerfil: {},
    });
    expect(inf.perfiles[0]?.choca).toEqual({ perfil: local, por: "id", localMasReciente: false });
  });

  it("mismo apodo sin distinguir mayúsculas, tildes ni espacios: choca por apodo", async () => {
    for (const [delArchivo, delEquipo] of [
      ["Mateo", "MATEO"],
      ["Ñandú", "nandu"],
      ["José", "  jose "],
    ] as const) {
      expect(normalizarApodo(delArchivo)).toBe(normalizarApodo(delEquipo));
      const local = perfil("otro-id", delEquipo, { ultima_actividad: null });
      const inf = await informeDe(await texto([registros("p1", delArchivo)]), {
        perfiles: [local],
        ultimaSesionPorPerfil: {},
      });
      expect(inf.perfiles[0]?.choca?.por, `${delArchivo} / ${delEquipo}`).toBe("apodo");
      expect(inf.perfiles[0]?.choca?.perfil.id).toBe("otro-id");
    }
  });

  it("si coincide el id y además el apodo, se informa por id", async () => {
    const inf = await informeDe(await texto([registros("p1", "Ana")]), {
      perfiles: [perfil("p1", "Ana", { ultima_actividad: null })],
      ultimaSesionPorPerfil: {},
    });
    expect(inf.perfiles[0]?.choca?.por).toBe("id");
  });

  it("solo chocan los que coinciden; los demás vienen con choca null", async () => {
    const inf = await informeDe(await texto([registros("p1", "Ana"), registros("p2", "Beto")]), {
      perfiles: [perfil("x", "Beto", { ultima_actividad: null }), perfil("y", "Carla")],
      ultimaSesionPorPerfil: {},
    });
    expect(inf.perfiles.map((p) => p.choca?.perfil.apodo ?? null)).toEqual([null, "Beto"]);
  });

  it("localMasReciente: ultima_actividad local posterior a la fecha del archivo", async () => {
    const inf = await informeDe(await texto([registros("p1", "Ana")]), {
      perfiles: [perfil("p1", "Ana", { ultima_actividad: "2026-12-15" })],
      ultimaSesionPorPerfil: {},
    });
    expect(inf.perfiles[0]?.choca?.localMasReciente).toBe(true);
  });

  it("localMasReciente: alguna sesión local posterior a la fecha del archivo", async () => {
    const inf = await informeDe(await texto([registros("p1", "Ana")]), {
      perfiles: [perfil("p1", "Ana", { ultima_actividad: null })],
      ultimaSesionPorPerfil: { p1: "2026-12-10T08:00:00.000Z" },
    });
    expect(inf.perfiles[0]?.choca?.localMasReciente).toBe(true);
  });

  it("localMasReciente false si todo lo local es anterior al archivo", async () => {
    const inf = await informeDe(await texto([registros("p1", "Ana")]), {
      perfiles: [perfil("otro", "ana", { ultima_actividad: "2026-12-01" })],
      ultimaSesionPorPerfil: { otro: "2026-12-01T08:00:00.000Z" },
    });
    expect(inf.perfiles[0]?.choca).toMatchObject({ por: "apodo", localMasReciente: false });
  });
});
