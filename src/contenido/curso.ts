// Estructura del curso (contenido estático, D-09). La única fuente es curso.json, que también lee
// scripts/validar-contenido.mjs para comprobar que los textos de cada lección existen.
// Detalle: docs/bolts/017-ruta-y-progreso.md, sección 4, y docs/bolts/020-luciernaga-y-nota-minima.md.
import datos from "./curso.json" with { type: "json" };

export type TipoLeccion =
  | "test_lectura"
  | "cuestionario_habitos"
  | "mi_meta"
  /** J-1.1 y J-1.4: lectura con el punto rojo, mini test y nota mínima (D-43). */
  | "lectura_guiada"
  /** J-1.2 (Bolt 021). */
  | "encuentra_renglon"
  /** J-1.3 (Bolt 021). */
  | "dedo_y_lapiz";
export type Leccion = {
  id: string;
  titulo: string;
  tipo: TipoLeccion;
  /** Ids de textos.json, en orden de intento (solo en las lecciones que leen un texto). */
  textos?: string[];
};
export type Unidad = {
  numero: number;
  titulo: string;
  /** Vacía = «Llega pronto». */
  lecciones: Leccion[];
};

export const CURSO = datos as Unidad[];

/** Busca una lección por su id en todo el curso. */
export function buscarLeccion(id: string): Leccion | undefined {
  for (const u of CURSO) for (const l of u.lecciones) if (l.id === id) return l;
  return undefined;
}
