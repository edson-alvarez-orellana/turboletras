import Dexie, { type Table } from "dexie";
import type { Perfil } from "./contratos";

/** Fila guardada de un perfil: el contrato más un campo interno para detectar apodos repetidos. */
export type FilaPerfil = Perfil & { apodo_normalizado: string };

/** Las tablas de la versión 1 del esquema (publicada hasta el lote B). */
export const TABLAS_V1 = [
  "perfiles",
  "progreso_leccion",
  "sesiones",
  "respuestas",
  "medallas_perfil",
] as const;

/** Las tablas del esquema actual (versión 2, Bolt 024, D-44). */
export const TABLAS = [...TABLAS_V1, "resultados_juego"] as const;

export class BaseLectura extends Dexie {
  perfiles!: Table<FilaPerfil, string>;
  progreso_leccion!: Table<Record<string, unknown>>;
  sesiones!: Table<Record<string, unknown>, string>;
  respuestas!: Table<Record<string, unknown>, string>;
  medallas_perfil!: Table<Record<string, unknown>>;
  resultados_juego!: Table<Record<string, unknown>, string>;

  constructor(nombre: string, fabrica?: FabricaIndexedDB) {
    // Sin fábrica, Dexie usa el IndexedDB del navegador; el modo temporal pasa una en memoria.
    super(
      nombre,
      fabrica ? { indexedDB: fabrica.indexedDB, IDBKeyRange: fabrica.IDBKeyRange } : {},
    );
    // Versión 1 del esquema (publicada hasta el lote B). Nunca se edita: cada cambio es una
    // versión nueva con su migración y su prueba (skill esquema-datos-local).
    const v1 = {
      perfiles: "id, apodo_normalizado, creado_en",
      progreso_leccion: "[perfil_id+leccion_id]",
      sesiones: "id, perfil_id",
      respuestas: "id, sesion_id",
      medallas_perfil: "[perfil_id+medalla_id]",
    };
    this.version(1).stores(v1);
    // Versión 2 (Bolt 024, D-44): solo agrega los resultados de los juegos; no transforma filas.
    // Los perfiles viejos no tienen `meta_cumplida_dia`: se lee como null.
    this.version(2).stores({ ...v1, resultados_juego: "id, perfil_id" });
  }
}

/** De dónde sale IndexedDB: el del navegador o uno en memoria (modo temporal). */
export type FabricaIndexedDB = { indexedDB: IDBFactory; IDBKeyRange: typeof IDBKeyRange };

export const abrirBase = (nombreBase: string, fabrica?: FabricaIndexedDB): BaseLectura =>
  new BaseLectura(nombreBase, fabrica);
