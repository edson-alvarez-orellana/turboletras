import type { MedallaId } from "../contenido/medallas";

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
  /** Día local (AAAA-MM-DD) en que se cumplió la meta diaria; null si nunca (Bolt 024). */
  meta_cumplida_dia: string | null;
  /** Sonidos de la app (Bolt 027); apagados por defecto, también en perfiles y respaldos viejos. */
  sonidos: boolean;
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
  | "conflicto_ids"
  | "apodo_invalido"
  | "avatar_invalido"
  | "bloqueado" // otra pestaña impide borrar la base
  | "preferencia_invalida"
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
  /**
   * Borra la base completa del dispositivo y deja una nueva y vacía. Solo se llama después de una
   * confirmación explícita en la pantalla de recuperación; nunca lo llama la app por su cuenta.
   * Si otra pestaña no suelta la base, devuelve `bloqueado` sin borrar nada.
   */
  reiniciarDatos(): Promise<Resultado<void>>;
  /** Las filas de progreso de un perfil (Bolt 017). Un perfil sin filas devuelve una lista vacía. */
  obtenerProgreso(perfilId: string): Promise<Resultado<ProgresoLeccion[]>>;
  /**
   * En UNA transacción marca la lección como completada: suma un intento, guarda la mayor
   * comprensión (null no cuenta) y la fecha de la primera vez. Perfil que no existe: `perfil_inexistente`.
   */
  completarLeccion(
    perfilId: string,
    leccionId: string,
    datos: { comprension: number | null; cuando: string },
  ): Promise<Resultado<Premio>>;
  /**
   * En UNA transacción: la sesión, sus respuestas y, si se indica, la lección. Aprobada: queda
   * completada con su comprensión. No aprobada (Bolt 020, D-43): suma un intento y, si no estaba
   * completada, queda en curso; una completada nunca vuelve atrás. Un id solo equivale a aprobada.
   * También anota la actividad del día, la XP y la racha (Bolt 023). Perfil que no existe:
   * `perfil_inexistente`.
   */
  guardarLectura(
    perfilId: string,
    sesion: Omit<Sesion, "id" | "perfil_id">,
    respuestas: Omit<Respuesta, "id" | "sesion_id">[],
    leccion: string | LeccionDeLaLectura | null,
  ): Promise<Resultado<{ sesion: Sesion; premio: Premio }>>;
  /**
   * Cambia solo género, minutos por día, tamaño de letra (Bolt 019), tema y recordatorio de respaldo
   * (Bolt 026) y sonidos (Bolt 027). Un valor fuera de la lista:
   * `preferencia_invalida`, sin escribir nada. Perfil que no existe: `perfil_inexistente`.
   */
  actualizarPreferencias(
    perfilId: string,
    cambios: Partial<
      Pick<
        Perfil,
        | "genero_preferido"
        | "meta_diaria_min"
        | "tamano_letra"
        | "tema"
        | "recordatorio_respaldo"
        | "sonidos"
      >
    >,
  ): Promise<Resultado<Perfil>>;
  /** Todas las lecturas (sesiones) del perfil, sin filtrar; perfil que no existe: lista vacía (Bolt 026). */
  obtenerLecturas(perfilId: string): Promise<Resultado<Sesion[]>>;
  /** El test del punto de partida guardado (la sesión `es_test` más reciente), o null. */
  obtenerPuntoDePartida(perfilId: string): Promise<Resultado<Sesion | null>>;
  /**
   * En UNA transacción (Bolt 024): guarda el resultado de un juego con id nuevo y completa su
   * lección, con la XP, la racha y la meta del día. Perfil que no existe: `perfil_inexistente`.
   */
  guardarJuego(
    perfilId: string,
    resultado: Omit<ResultadoJuego, "id" | "perfil_id">,
  ): Promise<Resultado<Premio>>;
  /** Los minutos de hoy (día local del dispositivo) y la meta del perfil (Bolt 024). */
  obtenerHoy(perfilId: string): Promise<Resultado<{ minutos_hoy: number; meta_min: number }>>;
  /** Las medallas ganadas, en el orden del catálogo; los ids desconocidos se ignoran (Bolt 025). */
  obtenerMedallas(
    perfilId: string,
  ): Promise<Resultado<{ medalla_id: MedallaId; obtenida_en: string }[]>>;
  /**
   * Da, sin celebrar, las medallas que el historial ya cumple y todavía no están guardadas
   * (perfiles de antes del lote C). Devuelve las nuevas; la segunda vez, ninguna.
   */
  revisarMedallas(perfilId: string): Promise<Resultado<MedallaId[]>>;
  /** La lectura más reciente de una lección, o null (checkpoint 2 del lote B: no repetir el texto fallado). */
  obtenerUltimaLectura(perfilId: string, leccionId: string): Promise<Resultado<Sesion | null>>;
  /**
   * En UNA transacción: vuelve a comprobar límite, apodos e ids contra lo que hay en ese momento
   * y aplica cada decisión (clave: id del perfil EN EL ARCHIVO). Si algo falla, no cambia nada.
   */
  importarRespaldo(
    informe: InformeRespaldo,
    decisiones: Record<string, DecisionImportar>,
  ): Promise<Resultado<ResultadoImportacion>>;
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
export type FilaResultadoJuego = { id: string; perfil_id: string } & Record<string, unknown>;

export type RegistrosPerfil = {
  perfil: Perfil; // sin el campo interno apodo_normalizado
  progreso_leccion: FilaProgresoLeccion[];
  sesiones: FilaSesion[];
  respuestas: FilaRespuesta[];
  medallas_perfil: FilaMedalla[];
  /** Desde la versión 2 del esquema (Bolt 024, D-44). */
  resultados_juego: FilaResultadoJuego[];
};

export type Respaldo = {
  formato: "lectura-respaldo";
  version_formato: 2;
  version_esquema: number; // VERSION_ESQUEMA
  exportado_en: string; // ISO 8601, UTC
  app: string; // versión de package.json
  perfiles: RegistrosPerfil[];
  integridad: { algoritmo: "SHA-256"; huella: string }; // hexadecimal en minúsculas
};

// Contratos del Bolt 011 (importar). Detalle: docs/bolts/011-importar-respaldo.md, sección 4.

export type DecisionImportar = "importar" | "reemplazar" | "copia" | "omitir";

/** Un perfil del archivo, ya validado, con lo necesario para el resumen y la decisión. */
export type PerfilDelArchivo = {
  registros: RegistrosPerfil; // ya migrados al esquema actual y validados
  resumen: { sesiones: number; xp: number; medallas: number };
  /** Perfil local con el que choca (mismo id o mismo apodo normalizado), si hay. */
  choca: { perfil: Perfil; por: "id" | "apodo"; localMasReciente: boolean } | null;
};

export type InformeRespaldo = {
  exportado_en: string;
  perfiles: PerfilDelArchivo[];
};

export type ErrorArchivo =
  | "muy_grande"
  | "no_es_respaldo"
  | "danado" // huella que no coincide (cortado o modificado)
  | "version_nueva"
  | "datos_invalidos"
  | "no_verificable"; // el navegador no puede calcular la huella (contexto no seguro)

export type ResultadoImportacion = { apodo: string; como: "nuevo" | "reemplazado" | "copia" }[];

export const MAX_BYTES_RESPALDO = 10 * 1024 * 1024;

export const MAX_PERFILES = 8;
export const VERSION_ESQUEMA = 2;

// Contratos del Bolt 017 (ruta y progreso). Detalle: docs/bolts/017-ruta-y-progreso.md, sección 4.
export type EstadoLeccion = "bloqueada" | "en_curso" | "completada";
export type ProgresoLeccion = {
  perfil_id: string;
  leccion_id: string;
  estado: EstadoLeccion;
  /** 0 a 100; null si la lección no tiene preguntas. */
  mejor_comprension: number | null;
  intentos: number;
  /** La primera vez que se completó. */
  completada_en: string | null;
};

// Contratos del Bolt 018 (test de lectura). Detalle: docs/bolts/018-test-de-lectura.md, sección 4.
export type Sesion = {
  id: string;
  perfil_id: string;
  texto_id: string;
  leccion_id: string | null;
  palabras: number;
  tiempo_ms: number;
  ppm: number | null;
  comprension_pct: number;
  ppm_efectiva: number | null;
  modo: "manual" | "automatico" | "libre";
  tamano_salto: number | null;
  palabras_por_grupo_media: number | null;
  con_guia: boolean;
  ppm_configurada: number | null;
  es_test: boolean;
  fiable: boolean;
  creado_en: string;
};
/** Qué hacer con la lección al guardar una lectura (Bolt 020). */
export type LeccionDeLaLectura = { id: string; aprobada: boolean };

/** Lo que ganó una actividad guardada, para la pantalla de resultados (Bolt 023). */
export type Premio = {
  xp_ganado: number;
  xp_total: number;
  racha_actual: number;
  /** Hoy contó como un día nuevo de racha (la primera actividad del día). */
  racha_subio: boolean;
  uso_gracia: boolean;
  /** La meta del día después de esta actividad (Bolt 024). */
  meta: { minutos_hoy: number; meta_min: number; cumplida_ahora: boolean };
  /** Las medallas que ganó esta actividad, en el orden del catálogo (Bolt 025). */
  medallas_nuevas: MedallaId[];
};

// Contratos del Bolt 024 (meta diaria y resultados de los juegos, D-44).
export type JuegoGuardado = "encuentra_renglon" | "dedo_y_lapiz";
export type ResultadoJuego = {
  id: string;
  perfil_id: string;
  leccion_id: string;
  juego: JuegoGuardado;
  /** Aciertos o líneas: entero de 0 en adelante. */
  puntaje: number;
  /** 8 rondas en «Encuentra tu renglón»; null en «Dedo y lápiz». */
  total: number | null;
  duracion_ms: number;
  creado_en: string;
};
export type Respuesta = {
  id: string;
  sesion_id: string;
  pregunta_id: string;
  opcion_elegida: number;
  correcta: boolean;
};
