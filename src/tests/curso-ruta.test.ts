// @QA Bolt 017, historia 2: la función pura estadoDeLaRuta y el contenido estático del curso.
// Contratos (docs/bolts/017-ruta-y-progreso.md, sección 4):
//   src/contenido/curso.ts  -> TipoLeccion, Leccion, Unidad, CURSO
//   src/curso/ruta.ts       -> EstadoNodo, estadoDeLaRuta(curso, progreso)
// Solo cuenta como hecha una fila con estado "completada"; "en_curso" o "bloqueada" no.
//
// Bolt 020 (docs/bolts/020-luciernaga-y-nota-minima.md): la Unidad 1 «Guía visual» ya tiene sus 4
// lecciones y la franja «Llega pronto» pasa a la Unidad 2 «Adiós a las regresiones». La estructura
// del curso vive en src/contenido/curso.json; curso.ts la importa y la tipa (Leccion.textos son ids
// de textos.json, en orden de intento).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buscarLeccion, CURSO, type Unidad } from "../contenido/curso";
import { TEXTOS } from "../contenido/textos";
import { estadoDeLaRuta } from "../curso/ruta";
import type { EstadoLeccion, ProgresoLeccion } from "../datos/contratos";

const PERFIL = "perfil-1";

function fila(
  leccion_id: string,
  estado: EstadoLeccion = "completada",
  extra: Partial<ProgresoLeccion> = {},
): ProgresoLeccion {
  return {
    perfil_id: PERFIL,
    leccion_id,
    estado,
    mejor_comprension: estado === "completada" ? 80 : null,
    intentos: estado === "completada" ? 1 : 0,
    completada_en: estado === "completada" ? "2026-12-31T10:00:00.000Z" : null,
    ...extra,
  };
}

/** Un curso de prueba con dos unidades con lecciones, una vacía y otra más. */
const CURSO_PRUEBA: Unidad[] = [
  {
    numero: 0,
    titulo: "Cero",
    lecciones: [
      { id: "a", titulo: "A", tipo: "test_lectura" },
      { id: "b", titulo: "B", tipo: "cuestionario_habitos" },
    ],
  },
  { numero: 1, titulo: "Vacía", lecciones: [] },
  {
    numero: 2,
    titulo: "Dos",
    lecciones: [
      { id: "c", titulo: "C", tipo: "mi_meta" },
      { id: "d", titulo: "D", tipo: "test_lectura" },
    ],
  },
];

const estados = (r: { leccionId: string; estado: string }[]) =>
  r.map((n) => `${n.leccionId}:${n.estado}`);

describe("CURSO (contenido estático)", () => {
  it("la Unidad 0 es «Punto de partida» con sus tres lecciones en orden, ids y tipos fijados", () => {
    const u0 = CURSO.find((u) => u.numero === 0);
    expect(u0?.titulo).toBe("Punto de partida");
    expect(u0?.lecciones).toEqual([
      { id: "u0-l1", titulo: "Test de lectura", tipo: "test_lectura" },
      { id: "u0-l2", titulo: "Detective de hábitos", tipo: "cuestionario_habitos" },
      { id: "u0-l3", titulo: "Mi meta", tipo: "mi_meta" },
    ]);
  });

  it("la Unidad 1 es «Guía visual» con sus 4 lecciones en orden, ids, tipos y textos fijados", () => {
    const u1 = CURSO.find((u) => u.numero === 1);
    expect(u1?.titulo).toBe("Guía visual");
    const practica = ["practica-1", "practica-2", "practica-3"];
    expect(u1?.lecciones.map(({ id, titulo, tipo }) => ({ id, titulo, tipo }))).toEqual([
      { id: "u1-l1", titulo: "Luciérnaga", tipo: "lectura_guiada" },
      { id: "u1-l2", titulo: "Encuentra tu renglón", tipo: "encuentra_renglon" },
      { id: "u1-l3", titulo: "Dedo y lápiz", tipo: "dedo_y_lapiz" },
      { id: "u1-l4", titulo: "Capítulo guiado", tipo: "lectura_guiada" },
    ]);
    expect(u1?.lecciones[0]?.textos).toEqual(practica);
    expect(u1?.lecciones[1]?.textos).toEqual(practica);
    // «Dedo y lápiz» no lee textos. Bolt 022: «Capítulo guiado» lee los capítulos 1 de los tres
    // géneros (el orden en que se ofrecen lo da capitulosEnOrden, no esta lista).
    expect(u1?.lecciones[2]?.textos ?? []).toEqual([]);
    expect(u1?.lecciones[3]?.textos).toEqual([
      "cap1-misterio",
      "cap1-aventura",
      "cap1-ciencia-ficcion",
    ]);
  });

  it("la Unidad 2 es «Adiós a las regresiones» y todavía no tiene lecciones (franja «Llega pronto»)", () => {
    const u2 = CURSO.find((u) => u.numero === 2);
    expect(u2?.titulo).toBe("Adiós a las regresiones");
    expect(u2?.lecciones).toEqual([]);
  });

  it("las lecciones de la Unidad 0 no traen textos", () => {
    for (const l of CURSO.find((u) => u.numero === 0)?.lecciones ?? [])
      expect(l.textos ?? [], l.id).toEqual([]);
  });

  it("cada texto de una lección existe en textos.json, es de práctica o capítulo y no se repite en la lista", () => {
    const porId = new Map(TEXTOS.map((t) => [t.id, t]));
    for (const l of CURSO.flatMap((u) => u.lecciones)) {
      const lista = l.textos ?? [];
      expect(new Set(lista).size, `${l.id}: textos repetidos`).toBe(lista.length);
      for (const id of lista) {
        const t = porId.get(id);
        expect(t, `${l.id}: falta el texto ${id} en textos.json`).toBeDefined();
        expect(["practica", "capitulo"], `${l.id}: ${id}`).toContain(t?.uso);
        expect(t?.es_test, `${l.id}: ${id}`).toBe(false);
      }
    }
  });

  it("buscarLeccion encuentra las lecciones de la Unidad 1 y no inventa otras", () => {
    expect(buscarLeccion("u1-l1")).toMatchObject({ id: "u1-l1", tipo: "lectura_guiada" });
    expect(buscarLeccion("u1-l4")).toMatchObject({ id: "u1-l4", titulo: "Capítulo guiado" });
    expect(buscarLeccion("u1-l5")).toBeUndefined();
    expect(buscarLeccion("u1l1")).toBeUndefined();
  });

  it("CURSO es lo que dice src/contenido/curso.json (la única fuente de la estructura)", () => {
    const crudo: unknown = JSON.parse(
      readFileSync(join(process.cwd(), "src", "contenido", "curso.json"), "utf8"),
    );
    const unidades = Array.isArray(crudo) ? crudo : (crudo as { unidades?: unknown }).unidades;
    expect(Array.isArray(unidades), "curso.json: una lista de unidades").toBe(true);
    expect(CURSO).toEqual(unidades);
  });

  it("las unidades van en orden por número, empezando en 0, y los ids de lección no se repiten", () => {
    expect(CURSO.map((u) => u.numero)).toEqual(
      [...CURSO.map((u) => u.numero)].sort((a, b) => a - b),
    );
    expect(CURSO[0]?.numero).toBe(0);
    const ids = CURSO.flatMap((u) => u.lecciones.map((l) => l.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

const U1_BLOQUEADA = ["u1-l1:bloqueada", "u1-l2:bloqueada", "u1-l3:bloqueada", "u1-l4:bloqueada"];

describe("estadoDeLaRuta con el CURSO real", () => {
  it("sin progreso: Test de lectura es la actual y todo lo demás (también la Unidad 1) está bloqueado", () => {
    expect(estadoDeLaRuta(CURSO, [])).toEqual([
      { leccionId: "u0-l1", estado: "actual" },
      { leccionId: "u0-l2", estado: "bloqueada" },
      { leccionId: "u0-l3", estado: "bloqueada" },
      { leccionId: "u1-l1", estado: "bloqueada" },
      { leccionId: "u1-l2", estado: "bloqueada" },
      { leccionId: "u1-l3", estado: "bloqueada" },
      { leccionId: "u1-l4", estado: "bloqueada" },
    ]);
  });

  it("con la primera completada: hecha, actual y el resto bloqueadas", () => {
    expect(estados(estadoDeLaRuta(CURSO, [fila("u0-l1")]))).toEqual([
      "u0-l1:hecha",
      "u0-l2:actual",
      "u0-l3:bloqueada",
      ...U1_BLOQUEADA,
    ]);
  });

  it("con la Unidad 0 completa: Luciérnaga es la actual y las otras tres de la Unidad 1 bloqueadas", () => {
    const r = estadoDeLaRuta(CURSO, [fila("u0-l1"), fila("u0-l2"), fila("u0-l3")]);
    expect(estados(r)).toEqual([
      "u0-l1:hecha",
      "u0-l2:hecha",
      "u0-l3:hecha",
      "u1-l1:actual",
      "u1-l2:bloqueada",
      "u1-l3:bloqueada",
      "u1-l4:bloqueada",
    ]);
    expect(r.filter((n) => n.estado === "actual")).toHaveLength(1);
  });

  it("Luciérnaga en curso (falló la nota mínima) sigue como actual; nada se abre", () => {
    const r = estadoDeLaRuta(CURSO, [
      fila("u0-l1"),
      fila("u0-l2"),
      fila("u0-l3"),
      fila("u1-l1", "en_curso", { intentos: 2, mejor_comprension: 40 }),
    ]);
    expect(estados(r).slice(3)).toEqual([
      "u1-l1:actual",
      "u1-l2:bloqueada",
      "u1-l3:bloqueada",
      "u1-l4:bloqueada",
    ]);
  });

  it("Luciérnaga completada: hecha, y «Encuentra tu renglón» pasa a ser la actual", () => {
    const r = estadoDeLaRuta(CURSO, [fila("u0-l1"), fila("u0-l2"), fila("u0-l3"), fila("u1-l1")]);
    expect(estados(r).slice(3)).toEqual([
      "u1-l1:hecha",
      "u1-l2:actual",
      "u1-l3:bloqueada",
      "u1-l4:bloqueada",
    ]);
  });

  it("Luciérnaga completada sin la Unidad 0 (respaldo raro): la regla manda, el test es la actual", () => {
    const r = estadoDeLaRuta(CURSO, [fila("u1-l1")]);
    expect(estados(r)).toEqual([
      "u0-l1:actual",
      "u0-l2:bloqueada",
      "u0-l3:bloqueada",
      ...U1_BLOQUEADA,
    ]);
  });

  it("Bolt 022: «Dedo y lápiz» hecha deja «Capítulo guiado» como actual; en curso (falló) sigue actual", () => {
    const base = [fila("u0-l1"), fila("u0-l2"), fila("u0-l3"), fila("u1-l1"), fila("u1-l2")];
    expect(estados(estadoDeLaRuta(CURSO, [...base, fila("u1-l3")])).slice(3)).toEqual([
      "u1-l1:hecha",
      "u1-l2:hecha",
      "u1-l3:hecha",
      "u1-l4:actual",
    ]);
    const r = estadoDeLaRuta(CURSO, [
      ...base,
      fila("u1-l3"),
      fila("u1-l4", "en_curso", { intentos: 3, mejor_comprension: 40 }),
    ]);
    expect(estados(r).slice(3)).toEqual([
      "u1-l1:hecha",
      "u1-l2:hecha",
      "u1-l3:hecha",
      "u1-l4:actual",
    ]);
  });

  it("Bolt 022: «Capítulo guiado» es la última lección de la Unidad 1 y, hecha, la unidad queda completa", () => {
    const u1 = CURSO.find((u) => u.numero === 1);
    expect(u1?.lecciones.at(-1)?.id).toBe("u1-l4");
    const r = estadoDeLaRuta(
      CURSO,
      ["u0-l1", "u0-l2", "u0-l3", "u1-l1", "u1-l2", "u1-l3", "u1-l4"].map((id) => fila(id)),
    );
    expect(estados(r).slice(3)).toEqual([
      "u1-l1:hecha",
      "u1-l2:hecha",
      "u1-l3:hecha",
      "u1-l4:hecha",
    ]);
    expect(r.some((n) => n.estado === "actual")).toBe(false);
  });

  it("todo el curso hecho: ninguna actual", () => {
    const todas = CURSO.flatMap((u) => u.lecciones.map((l) => fila(l.id)));
    const r = estadoDeLaRuta(CURSO, todas);
    expect(r).toHaveLength(7);
    expect(r.every((n) => n.estado === "hecha")).toBe(true);
  });
});

describe("estadoDeLaRuta (función pura)", () => {
  it("sin progreso: la primera lección del curso es la actual y el resto bloqueadas, saltando unidades vacías", () => {
    expect(estados(estadoDeLaRuta(CURSO_PRUEBA, []))).toEqual([
      "a:actual",
      "b:bloqueada",
      "c:bloqueada",
      "d:bloqueada",
    ]);
  });

  it("a mitad: la primera sin completar es la actual; las anteriores hechas; las siguientes bloqueadas", () => {
    expect(estados(estadoDeLaRuta(CURSO_PRUEBA, [fila("a"), fila("b")]))).toEqual([
      "a:hecha",
      "b:hecha",
      "c:actual",
      "d:bloqueada",
    ]);
  });

  it("todo hecho: ninguna es actual", () => {
    const r = estadoDeLaRuta(
      CURSO_PRUEBA,
      ["a", "b", "c", "d"].map((id) => fila(id)),
    );
    expect(estados(r)).toEqual(["a:hecha", "b:hecha", "c:hecha", "d:hecha"]);
  });

  it("devuelve una entrada por lección, en el orden del curso, aunque el progreso venga desordenado", () => {
    const r = estadoDeLaRuta(CURSO_PRUEBA, [fila("b"), fila("a")]);
    expect(r.map((n) => n.leccionId)).toEqual(["a", "b", "c", "d"]);
  });

  it("ignora las filas de lecciones que no existen en el curso", () => {
    const r = estadoDeLaRuta(CURSO_PRUEBA, [fila("u1l1"), fila("zzz"), fila("a")]);
    expect(estados(r)).toEqual(["a:hecha", "b:actual", "c:bloqueada", "d:bloqueada"]);
  });

  it("solo una fila desconocida: es como no tener progreso", () => {
    expect(estadoDeLaRuta(CURSO_PRUEBA, [fila("no-existe")])).toEqual(
      estadoDeLaRuta(CURSO_PRUEBA, []),
    );
  });

  it("solo cuenta el estado «completada»: una fila en_curso o bloqueada no hace la lección hecha", () => {
    expect(estados(estadoDeLaRuta(CURSO_PRUEBA, [fila("a", "en_curso")]))).toEqual([
      "a:actual",
      "b:bloqueada",
      "c:bloqueada",
      "d:bloqueada",
    ]);
    expect(estados(estadoDeLaRuta(CURSO_PRUEBA, [fila("a"), fila("b", "bloqueada")]))).toEqual([
      "a:hecha",
      "b:actual",
      "c:bloqueada",
      "d:bloqueada",
    ]);
  });

  it("una lección completada «salteada» (la anterior sin completar) no cambia la regla: la primera sin completar es la actual", () => {
    // Puede llegar así en un respaldo importado (entrada no confiable). La regla del plan manda:
    // antes de la actual, hechas; después, bloqueadas.
    expect(estados(estadoDeLaRuta(CURSO_PRUEBA, [fila("b")]))).toEqual([
      "a:actual",
      "b:bloqueada",
      "c:bloqueada",
      "d:bloqueada",
    ]);
  });

  it("filas repetidas de la misma lección no duplican nodos", () => {
    const r = estadoDeLaRuta(CURSO_PRUEBA, [fila("a"), fila("a")]);
    expect(r).toHaveLength(4);
    expect(r[0]).toEqual({ leccionId: "a", estado: "hecha" });
  });

  it("un curso sin lecciones devuelve una lista vacía", () => {
    expect(estadoDeLaRuta([{ numero: 0, titulo: "Nada", lecciones: [] }], [])).toEqual([]);
    expect(estadoDeLaRuta([], [fila("a")])).toEqual([]);
  });

  it("es pura: no modifica el curso ni el progreso y da lo mismo al repetirse", () => {
    const curso = structuredClone(CURSO_PRUEBA);
    const progreso = [fila("a"), fila("x")];
    const copiaCurso = structuredClone(curso);
    const copiaProgreso = structuredClone(progreso);
    const r1 = estadoDeLaRuta(curso, progreso);
    const r2 = estadoDeLaRuta(curso, progreso);
    expect(r1).toEqual(r2);
    expect(curso).toEqual(copiaCurso);
    expect(progreso).toEqual(copiaProgreso);
  });
});
