import { VERSION_ESQUEMA } from "../datos/contratos";

/**
 * Pasos de migración del archivo: `PASOS[n]` lleva un archivo de la versión n a la n + 1.
 * Cada vez que cambie el esquema de la base se añade un paso y su prueba (skill esquema-datos-local).
 */
const PASOS: Record<number, (archivo: Record<string, unknown>) => Record<string, unknown>> = {
  // 1 → 2 (Bolt 024, D-44): cada perfil recibe su lista de resultados de juego, vacía. Un archivo
  // de la versión 1 editado a mano que ya la trajera no escribe filas raras: se descarta.
  1: (archivo) => ({
    ...archivo,
    version_formato: archivo.version_formato === 1 ? 2 : archivo.version_formato,
    perfiles: Array.isArray(archivo.perfiles)
      ? archivo.perfiles.map((p) =>
          p !== null && typeof p === "object" ? { ...p, resultados_juego: [] } : p,
        )
      : archivo.perfiles,
  }),
};

/** Lleva en memoria un archivo de una versión anterior al esquema actual. Lanza si falta un paso. */
export function migrarRespaldo(archivo: unknown, desdeVersion: number): Record<string, unknown> {
  if (!Number.isInteger(desdeVersion) || desdeVersion < 1)
    throw new Error(`La versión ${desdeVersion} del esquema no existe`);
  let actual = archivo as Record<string, unknown>;
  for (let v = desdeVersion; v < VERSION_ESQUEMA; v++) {
    const paso = PASOS[v];
    if (!paso) throw new Error(`No hay migración desde la versión ${v} del esquema`);
    actual = { ...paso(actual), version_esquema: v + 1 };
  }
  return actual;
}
