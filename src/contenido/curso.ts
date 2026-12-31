// Estructura del curso (contenido estático, D-09). Bolt 017: solo la Unidad 0 tiene lecciones;
// la Unidad 1 llega en el lote B. Detalle: docs/bolts/017-ruta-y-progreso.md, sección 4.

export type TipoLeccion = "test_lectura" | "cuestionario_habitos" | "mi_meta";
export type Leccion = { id: string; titulo: string; tipo: TipoLeccion };
export type Unidad = {
  numero: number;
  titulo: string;
  /** Vacía = «Llega pronto». */
  lecciones: Leccion[];
};

export const CURSO: Unidad[] = [
  {
    numero: 0,
    titulo: "Punto de partida",
    lecciones: [
      { id: "u0-l1", titulo: "Test de lectura", tipo: "test_lectura" },
      { id: "u0-l2", titulo: "Detective de hábitos", tipo: "cuestionario_habitos" },
      { id: "u0-l3", titulo: "Mi meta", tipo: "mi_meta" },
    ],
  },
  { numero: 1, titulo: "Guía visual", lecciones: [] },
];

/** Busca una lección por su id en todo el curso. */
export function buscarLeccion(id: string): Leccion | undefined {
  for (const u of CURSO) for (const l of u.lecciones) if (l.id === id) return l;
  return undefined;
}
