import { crearRepositorio, type Repositorio } from "./repositorio";

/**
 * Modo temporal: el mismo repositorio, con las mismas reglas, sobre una base que vive solo en la
 * memoria de esta pestaña. El código de esa base se descarga solo aquí (import dinámico), así que
 * quien usa la app normalmente nunca lo carga. Cada llamada crea una memoria nueva y vacía.
 */
export async function crearRepositorioTemporal(): Promise<Repositorio> {
  const { IDBFactory, IDBKeyRange } = await import("fake-indexeddb");
  return crearRepositorio({ fabrica: { indexedDB: new IDBFactory(), IDBKeyRange } });
}
