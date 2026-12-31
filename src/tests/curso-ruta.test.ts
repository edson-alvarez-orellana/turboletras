// @QA Bolt 017, historia 2: la función pura estadoDeLaRuta y el contenido estático del curso.
// Contratos (docs/bolts/017-ruta-y-progreso.md, sección 4):
//   src/contenido/curso.ts  -> TipoLeccion, Leccion, Unidad, CURSO
//   src/curso/ruta.ts       -> EstadoNodo, estadoDeLaRuta(curso, progreso)
// Solo cuenta como hecha una fila con estado "completada"; "en_curso" o "bloqueada" no.
import { describe, expect, it } from "vitest";
import { CURSO, type Unidad } from "../contenido/curso";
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

  it("la Unidad 1 es «Guía visual» y todavía no tiene lecciones (franja «Llega pronto»)", () => {
    const u1 = CURSO.find((u) => u.numero === 1);
    expect(u1?.titulo).toBe("Guía visual");
    expect(u1?.lecciones).toEqual([]);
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

describe("estadoDeLaRuta con el CURSO real", () => {
  it("sin progreso: Test de lectura es la actual y las otras dos están bloqueadas", () => {
    expect(estadoDeLaRuta(CURSO, [])).toEqual([
      { leccionId: "u0-l1", estado: "actual" },
      { leccionId: "u0-l2", estado: "bloqueada" },
      { leccionId: "u0-l3", estado: "bloqueada" },
    ]);
  });

  it("con la primera completada: hecha, actual, bloqueada", () => {
    expect(estados(estadoDeLaRuta(CURSO, [fila("u0-l1")]))).toEqual([
      "u0-l1:hecha",
      "u0-l2:actual",
      "u0-l3:bloqueada",
    ]);
  });

  it("con las tres completadas: todas hechas y ninguna actual", () => {
    const r = estadoDeLaRuta(CURSO, [fila("u0-l1"), fila("u0-l2"), fila("u0-l3")]);
    expect(estados(r)).toEqual(["u0-l1:hecha", "u0-l2:hecha", "u0-l3:hecha"]);
    expect(r.some((n) => n.estado === "actual")).toBe(false);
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
