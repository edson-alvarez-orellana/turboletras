/** Orden de los grupos en el modo manual (motor-lector.md, sección 3). Funciones puras. */
export type EstadoAvance = { indice: number; total: number; terminado: boolean };

export function iniciarAvance(total: number): EstadoAvance {
  return { indice: 0, total, terminado: false };
}

/** Desde el último grupo, marca `terminado`; después de terminar no cambia. */
export function siguiente(estado: EstadoAvance): EstadoAvance {
  if (estado.terminado) return estado;
  if (estado.indice >= estado.total - 1) return { ...estado, terminado: true };
  return { ...estado, indice: estado.indice + 1 };
}

/** No retrocede en el primer grupo, ni después de terminar, ni si está bloqueado (Unidad 2). */
export function anterior(
  estado: EstadoAvance,
  opciones: { retrocesoPermitido: boolean },
): EstadoAvance {
  if (!opciones.retrocesoPermitido || estado.terminado || estado.indice <= 0) return estado;
  return { ...estado, indice: estado.indice - 1 };
}
