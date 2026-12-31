import type { Unidad } from "../contenido/curso";
import type { ProgresoLeccion } from "../datos/contratos";

/** Estado de cada nodo de la ruta (Bolt 017). Función pura. */
export type EstadoNodo = "hecha" | "actual" | "bloqueada";

/**
 * Las lecciones se abren una a una: la primera sin completar es la actual, las anteriores están
 * hechas y las siguientes bloqueadas, aunque alguna figure completada (por ejemplo, desde un
 * respaldo). Solo cuenta el estado «completada»; las filas de lecciones que no existen se ignoran.
 */
export function estadoDeLaRuta(
  curso: Unidad[],
  progreso: ProgresoLeccion[],
): { leccionId: string; estado: EstadoNodo }[] {
  const hechas = new Set(
    progreso.filter((p) => p.estado === "completada").map((p) => p.leccion_id),
  );
  let hayActual = false;
  return curso
    .flatMap((u) => u.lecciones)
    .map((l) => {
      if (hayActual) return { leccionId: l.id, estado: "bloqueada" as const };
      if (hechas.has(l.id)) return { leccionId: l.id, estado: "hecha" as const };
      hayActual = true;
      return { leccionId: l.id, estado: "actual" as const };
    });
}
