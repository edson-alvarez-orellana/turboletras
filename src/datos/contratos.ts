// Contratos de datos del Bolt 009 (solo tipos y constantes, sin lógica).
// Detalle y motivos: docs/bolts/009-perfiles-guardados.md, sección 4.

export type GeneroPreferido = "misterio" | "aventura" | "ciencia_ficcion" | "mezclar";
export type TamanoLetra = "pequena" | "normal" | "grande";
export type Tema = "auto" | "claro" | "oscuro";

export type Perfil = {
  id: string;
  apodo: string;
  avatar: string;
  genero_preferido: GeneroPreferido;
  xp_total: number;
  racha_actual: number;
  racha_maxima: number;
  ultima_actividad: string | null;
  gracia_usada_semana: string | null;
  meta_diaria_min: number;
  tamano_letra: TamanoLetra;
  tema: Tema;
  creado_en: string;
  ultimo_respaldo: string | null;
  recordatorio_respaldo: boolean;
};

export type DatosPerfilNuevo = { apodo: string; avatar: string };

export type ErrorRepositorio =
  | "no_disponible"
  | "cuota_llena"
  | "base_danada"
  | "version_desconocida"
  | "apodo_repetido"
  | "limite_perfiles"
  | "perfil_inexistente"
  | "apodo_invalido"
  | "avatar_invalido"
  | "desconocido";

/** El repositorio nunca lanza hacia las pantallas: devuelve un resultado. */
export type Resultado<T> = { ok: true; valor: T } | { ok: false; error: ErrorRepositorio };

export interface RepositorioProgreso {
  /** Del perfil más antiguo al más reciente. */
  listarPerfiles(): Promise<Resultado<Perfil[]>>;
  obtenerPerfil(id: string): Promise<Resultado<Perfil | null>>;
  crearPerfil(datos: DatosPerfilNuevo): Promise<Resultado<Perfil>>;
  /** XP mayor que 0 o alguna sesión: decide si se ofrece guardar un respaldo antes de borrar. */
  tieneProgreso(id: string): Promise<Resultado<boolean>>;
  /** Borra el perfil y todas sus filas en una sola transacción. */
  borrarPerfil(id: string): Promise<Resultado<void>>;
}

export const MAX_PERFILES = 8;
export const VERSION_ESQUEMA = 1;
