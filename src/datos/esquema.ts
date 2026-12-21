import Dexie, { type Table } from "dexie";
import type { Perfil } from "./contratos";

/** Fila guardada de un perfil: el contrato más un campo interno para detectar apodos repetidos. */
export type FilaPerfil = Perfil & { apodo_normalizado: string };

export const TABLAS = [
  "perfiles",
  "progreso_leccion",
  "sesiones",
  "respuestas",
  "medallas_perfil",
] as const;

export class BaseLectura extends Dexie {
  perfiles!: Table<FilaPerfil, string>;
  progreso_leccion!: Table<Record<string, unknown>>;
  sesiones!: Table<Record<string, unknown>, string>;
  respuestas!: Table<Record<string, unknown>, string>;
  medallas_perfil!: Table<Record<string, unknown>>;

  constructor(nombre: string) {
    super(nombre);
    // Versión 1 del esquema. Cambiarlo exige una versión nueva con su migración y su prueba.
    this.version(1).stores({
      perfiles: "id, apodo_normalizado, creado_en",
      progreso_leccion: "[perfil_id+leccion_id]",
      sesiones: "id, perfil_id",
      respuestas: "id, sesion_id",
      medallas_perfil: "[perfil_id+medalla_id]",
    });
  }
}

export const abrirBase = (nombreBase: string): BaseLectura => new BaseLectura(nombreBase);
