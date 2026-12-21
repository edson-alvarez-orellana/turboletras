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
  /** Lee los perfiles indicados en una sola transacción de solo lectura. No escribe nada. Un id que no existe no se incluye. */
  leerParaRespaldo(perfilIds: string[]): Promise<Resultado<RegistrosPerfil[]>>;
  /** Marca `ultimo_respaldo` de esos perfiles. Se llama SOLO después de entregar el archivo. Los ids borrados se ignoran. */
  marcarRespaldo(perfilIds: string[], cuando: string): Promise<Resultado<void>>;
}

// Contratos del Bolt 010 (respaldo). El formato completo está en docs/plan-tecnico.md, 5.4.

/** Filas de las tablas de datos: el esquema del archivo (src/respaldo/formato.ts) las valida. */
export type FilaProgresoLeccion = { perfil_id: string; leccion_id: string } & Record<
  string,
  unknown
>;
export type FilaSesion = { id: string; perfil_id: string } & Record<string, unknown>;
export type FilaRespuesta = { id: string; sesion_id: string } & Record<string, unknown>;
export type FilaMedalla = { perfil_id: string; medalla_id: string } & Record<string, unknown>;

export type RegistrosPerfil = {
  perfil: Perfil; // sin el campo interno apodo_normalizado
  progreso_leccion: FilaProgresoLeccion[];
  sesiones: FilaSesion[];
  respuestas: FilaRespuesta[];
  medallas_perfil: FilaMedalla[];
};

export type Respaldo = {
  formato: "lectura-respaldo";
  version_formato: 1;
  version_esquema: number; // VERSION_ESQUEMA
  exportado_en: string; // ISO 8601, UTC
  app: string; // versión de package.json
  perfiles: RegistrosPerfil[];
  integridad: { algoritmo: "SHA-256"; huella: string }; // hexadecimal en minúsculas
};

export const MAX_PERFILES = 8;
export const VERSION_ESQUEMA = 1;
