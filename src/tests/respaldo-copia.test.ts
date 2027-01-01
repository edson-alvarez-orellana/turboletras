// @QA Bolt 011, historia 2: «Guardar como copia» (apodo con la marca y ids nuevos coherentes).
// Firmas supuestas: apodoDeCopia(apodo: string, apodosOcupados: string[]): string
//                   comoCopia(registros: RegistrosPerfil): RegistrosPerfil
import { describe, expect, it } from "vitest";
import type { RegistrosPerfil } from "../datos/contratos";
import { validarApodo } from "../features/perfiles/apodo";
import { apodoDeCopia, comoCopia } from "../respaldo/copia";

const largo = (t: string) => [...t].length;
const sinSurrogadosSueltos = (t: string) =>
  !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(t);

describe("apodoDeCopia", () => {
  it("añade la marca « (copia)»", () => {
    expect(apodoDeCopia("Mateo", [])).toBe("Mateo (copia)");
    expect(apodoDeCopia("Mateo", ["Mateo"])).toBe("Mateo (copia)");
  });

  it("si « (copia)» ya existe usa « (copia 2)», luego « (copia 3)»", () => {
    expect(apodoDeCopia("Mateo", ["Mateo", "Mateo (copia)"])).toBe("Mateo (copia 2)");
    expect(apodoDeCopia("Mateo", ["Mateo", "Mateo (copia)", "Mateo (copia 2)"])).toBe(
      "Mateo (copia 3)",
    );
  });

  it("compara los ocupados como la app (sin mayúsculas, tildes ni espacios de los extremos)", () => {
    expect(apodoDeCopia("Mateo", ["  MATEO (COPIA) "])).toBe("Mateo (copia 2)");
    expect(apodoDeCopia("Jose", ["José (copia)"])).toBe("Jose (copia 2)");
  });

  it("recorta el apodo para no pasar de 16 letras", () => {
    const r = apodoDeCopia("Valentina Sofia", []);
    expect(r).toBe("Valentin (copia)");
    expect(largo(r)).toBe(16);
  });

  it("con « (copia 2)» recorta un poco más", () => {
    const r = apodoDeCopia("Valentina Sofia", ["Valentin (copia)"]);
    expect(r).toBe("Valent (copia 2)");
    expect(largo(r)).toBe(16);
  });

  it("cada emoji cuenta como una letra y nunca se parte a la mitad", () => {
    const zorros = "🦊".repeat(14);
    const r = apodoDeCopia(zorros, []);
    expect(largo(r)).toBeLessThanOrEqual(16);
    expect(r.endsWith(" (copia)")).toBe(true);
    expect(sinSurrogadosSueltos(r)).toBe(true);
    expect(r).toBe(`${"🦊".repeat(8)} (copia)`);
  });

  it("no deja espacios dobles antes de la marca al recortar", () => {
    const r = apodoDeCopia("Ana     Beatriz", []);
    expect(r).not.toMatch(/\s{2}\(/);
    expect(r.endsWith(" (copia)")).toBe(true);
    expect(largo(r)).toBeLessThanOrEqual(16);
  });

  it("el resultado siempre es un apodo válido y distinto de los ocupados", () => {
    const ocupados = ["Mateo", "Mateo (copia)"];
    for (const apodo of [
      "Mateo",
      "Ña",
      "<b>Ñu</b>",
      "Valentina Sofia",
      "🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊",
    ]) {
      const r = apodoDeCopia(apodo, ocupados);
      expect(validarApodo(r).valido, r).toBe(true);
      expect(ocupados.map((o) => o.toLowerCase())).not.toContain(r.toLowerCase());
    }
  });
});

function registros(): RegistrosPerfil {
  return {
    perfil: {
      id: "p1",
      apodo: "Mateo",
      avatar: "gato",
      genero_preferido: "misterio",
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
      recordatorio_respaldo: false,
      sonidos: false, // Bolt 027
    },
    progreso_leccion: [
      { perfil_id: "p1", leccion_id: "u1-l1", estado: "completada", mejor_comprension: 80 },
      { perfil_id: "p1", leccion_id: "u1-l2", estado: "en_curso" },
    ],
    sesiones: [
      { id: "s1", perfil_id: "p1", ppm: 200, creado_en: "2026-12-02T10:00:00.000Z" },
      { id: "s2", perfil_id: "p1", ppm: 250, creado_en: "2026-12-03T10:00:00.000Z" },
    ],
    respuestas: [
      { id: "r1", sesion_id: "s1", pregunta_id: "q1", correcta: true },
      { id: "r2", sesion_id: "s1", pregunta_id: "q2", correcta: false },
      { id: "r3", sesion_id: "s2", pregunta_id: "q3", correcta: true },
    ],
    medallas_perfil: [{ perfil_id: "p1", medalla_id: "m1", obtenida_en: "2026-12-02" }],
    resultados_juego: [
      {
        id: "j1",
        perfil_id: "p1",
        leccion_id: "u1-l2",
        juego: "dedo_y_lapiz",
        puntaje: 11,
        total: null,
        duracion_ms: 120_000,
        creado_en: "2026-12-03T10:00:00.000Z",
      },
      {
        id: "j2",
        perfil_id: "p1",
        leccion_id: "u1-l3",
        juego: "encuentra_renglon",
        puntaje: 6,
        total: 8,
        duracion_ms: 90_000,
        creado_en: "2026-12-03T10:05:00.000Z",
      },
    ],
  };
}

describe("comoCopia", () => {
  it("da ids nuevos al perfil, a las sesiones y a las respuestas, todos distintos", () => {
    const original = registros();
    const c = comoCopia(original);
    expect(c.perfil.id).not.toBe("p1");
    const idsSesion = c.sesiones.map((s) => s.id);
    const idsRespuesta = c.respuestas.map((r) => r.id);
    expect(idsSesion).toHaveLength(2);
    expect(idsRespuesta).toHaveLength(3);
    for (const id of [...idsSesion, ...idsRespuesta]) {
      expect(["s1", "s2", "r1", "r2", "r3", "p1"]).not.toContain(id);
    }
    const todos = [c.perfil.id, ...idsSesion, ...idsRespuesta];
    expect(new Set(todos).size).toBe(todos.length);
    for (const id of todos) expect(typeof id === "string" && id.length > 0).toBe(true);
  });

  it("todas las referencias apuntan al perfil nuevo", () => {
    const c = comoCopia(registros());
    const nuevo = c.perfil.id;
    expect(c.sesiones.every((s) => s.perfil_id === nuevo)).toBe(true);
    expect(c.progreso_leccion.every((p) => p.perfil_id === nuevo)).toBe(true);
    expect(c.medallas_perfil.every((m) => m.perfil_id === nuevo)).toBe(true);
  });

  it("cada respuesta sigue colgando de la MISMA sesión (con su id nuevo)", () => {
    const c = comoCopia(registros());
    const sesionPorPpm = new Map(c.sesiones.map((s) => [s.ppm, s.id]));
    const deS1 = sesionPorPpm.get(200);
    const deS2 = sesionPorPpm.get(250);
    const porPregunta = Object.fromEntries(c.respuestas.map((r) => [r.pregunta_id, r.sesion_id]));
    expect(porPregunta).toEqual({ q1: deS1, q2: deS1, q3: deS2 });
  });

  it("conserva todo lo demás (ajustes, XP, rachas, contenido de las filas)", () => {
    const original = registros();
    const c = comoCopia(original);
    const { id: _a, ...restoPerfil } = c.perfil;
    const { id: _b, ...restoOriginal } = original.perfil;
    expect({ ...restoPerfil, apodo: original.perfil.apodo }).toEqual(restoOriginal);
    expect(c.sesiones.map(({ id: _i, perfil_id: _p, ...r }) => r)).toEqual(
      original.sesiones.map(({ id: _i, perfil_id: _p, ...r }) => r),
    );
    expect(c.respuestas.map(({ id: _i, sesion_id: _s, ...r }) => r)).toEqual(
      original.respuestas.map(({ id: _i, sesion_id: _s, ...r }) => r),
    );
    expect(c.progreso_leccion.map(({ perfil_id: _p, ...r }) => r)).toEqual(
      original.progreso_leccion.map(({ perfil_id: _p, ...r }) => r),
    );
    expect(c.medallas_perfil.map(({ perfil_id: _p, ...r }) => r)).toEqual(
      original.medallas_perfil.map(({ perfil_id: _p, ...r }) => r),
    );
  });

  it("no modifica los registros de entrada", () => {
    const original = registros();
    comoCopia(original);
    expect(original).toEqual(registros());
  });

  it("dos copias del mismo perfil no comparten ningún id", () => {
    const a = comoCopia(registros());
    const b = comoCopia(registros());
    const ids = (x: RegistrosPerfil) => [
      x.perfil.id,
      ...x.sesiones.map((s) => s.id),
      ...x.respuestas.map((r) => r.id),
    ];
    const comunes = ids(a).filter((id) => ids(b).includes(id));
    expect(comunes).toEqual([]);
  });

  it("perfil sin filas: solo cambia el id del perfil", () => {
    const vacio: RegistrosPerfil = {
      ...registros(),
      progreso_leccion: [],
      sesiones: [],
      respuestas: [],
      medallas_perfil: [],
      resultados_juego: [],
    };
    const c = comoCopia(vacio);
    expect(c.perfil.id).not.toBe("p1");
    expect(c.sesiones).toEqual([]);
    expect(c.respuestas).toEqual([]);
    expect(c.resultados_juego).toEqual([]);
  });

  // @QA Bolt 024 (D-44): los resultados de los juegos se copian como las demás tablas.
  it("Bolt 024: los resultados de los juegos reciben ids nuevos y apuntan al perfil nuevo", () => {
    const original = registros();
    const c = comoCopia(original);
    expect(c.resultados_juego).toHaveLength(2);
    const ids = c.resultados_juego.map((j) => j.id);
    for (const id of ids) expect(["j1", "j2", "p1", "s1", "s2"]).not.toContain(id);
    expect(new Set([...ids, c.perfil.id, ...c.sesiones.map((s) => s.id)]).size).toBe(
      ids.length + 1 + c.sesiones.length,
    );
    expect(c.resultados_juego.every((j) => j.perfil_id === c.perfil.id)).toBe(true);
    // Todo lo demás de cada fila se conserva.
    expect(c.resultados_juego.map(({ id: _i, perfil_id: _p, ...r }) => r)).toEqual(
      original.resultados_juego.map(({ id: _i, perfil_id: _p, ...r }) => r),
    );
    // Dos copias no comparten ids de resultados.
    const otra = comoCopia(registros());
    expect(otra.resultados_juego.map((j) => j.id).filter((id) => ids.includes(id))).toEqual([]);
  });
});
