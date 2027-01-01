import { z } from "zod";
import { MAX_PERFILES, type Respaldo } from "../datos/contratos";

// La app prohíbe `eval` en su política de seguridad (CSP): zod no debe intentar compilar validadores.
z.config({ jitless: true });

/** Versión de la estructura del archivo. Solo cambia si cambia la estructura (plan-tecnico 5.4). */
export const VERSION_FORMATO = 2;

// Límites generosos pero finitos: el archivo es una entrada no confiable (se valida al importar).
const MAX_FILAS = 100_000;
const id = z.string().min(1).max(100);
const texto = (max: number) => z.string().max(max);
const fecha = z.string().max(40);
const numero = z.number().finite();

const perfil = z.object({
  id,
  apodo: z.string().min(1).max(60),
  avatar: z.string().min(1).max(60),
  genero_preferido: z.enum(["misterio", "aventura", "ciencia_ficcion", "mezclar"]),
  xp_total: numero.min(0),
  racha_actual: numero.min(0),
  racha_maxima: numero.min(0),
  ultima_actividad: fecha.nullable(),
  gracia_usada_semana: texto(20).nullable(),
  meta_diaria_min: numero.min(0),
  tamano_letra: z.enum(["pequena", "normal", "grande"]),
  tema: z.enum(["auto", "claro", "oscuro"]),
  creado_en: fecha,
  ultimo_respaldo: fecha.nullable(),
  recordatorio_respaldo: z.boolean(),
  // Desde el Bolt 024: un perfil sin el campo (archivo migrado de la versión 1) queda en null.
  meta_cumplida_dia: fecha.nullable().default(null),
  // Desde el Bolt 027: un perfil sin el campo (archivo de antes) queda con los sonidos apagados.
  sonidos: z.boolean().default(false),
});

const progresoLeccion = z.object({
  perfil_id: id,
  leccion_id: id,
  estado: texto(30).optional(),
  mejor_comprension: numero.nullable().optional(),
  intentos: numero.optional(),
  completada_en: fecha.nullable().optional(),
});

const sesion = z.object({
  id,
  perfil_id: id,
  texto_id: texto(100).optional(),
  leccion_id: id.nullable().optional(),
  palabras: numero.optional(),
  tiempo_ms: numero.optional(),
  ppm: numero.nullable().optional(),
  comprension_pct: numero.optional(),
  ppm_efectiva: numero.nullable().optional(),
  modo: texto(30).optional(),
  tamano_salto: numero.nullable().optional(),
  palabras_por_grupo_media: numero.nullable().optional(),
  con_guia: z.boolean().optional(),
  ppm_configurada: numero.nullable().optional(),
  es_test: z.boolean().optional(),
  fiable: z.boolean().optional(),
  creado_en: fecha.optional(),
});

const respuesta = z.object({
  id,
  sesion_id: id,
  pregunta_id: id.optional(),
  opcion_elegida: z.union([numero, texto(100)]).optional(),
  correcta: z.boolean().optional(),
});

const medalla = z.object({
  perfil_id: id,
  medalla_id: id,
  obtenida_en: fecha.optional(),
});

// Bolt 024 (D-44): el resultado de un juego. Todos los campos son obligatorios.
const resultadoJuego = z.object({
  id,
  perfil_id: id,
  leccion_id: id,
  juego: z.enum(["encuentra_renglon", "dedo_y_lapiz"]),
  puntaje: z.number().int().min(0),
  total: z.number().int().min(0).nullable(),
  // Un juego no dura más de un día: un archivo editado a mano no puede inflar la meta.
  duracion_ms: numero.min(0).max(86_400_000),
  creado_en: fecha,
});

/** Única definición del formato del archivo: la usa la exportación y la usará la importación. */
export const esquemaRespaldo = z.object({
  formato: z.literal("lectura-respaldo"),
  version_formato: z.literal(VERSION_FORMATO),
  version_esquema: z.number().int().min(1),
  exportado_en: fecha,
  app: texto(40),
  perfiles: z
    .array(
      z.object({
        perfil,
        progreso_leccion: z.array(progresoLeccion).max(MAX_FILAS),
        sesiones: z.array(sesion).max(MAX_FILAS),
        respuestas: z.array(respuesta).max(MAX_FILAS * 10),
        medallas_perfil: z.array(medalla).max(MAX_FILAS),
        resultados_juego: z.array(resultadoJuego).max(MAX_FILAS),
      }),
    )
    .min(1)
    .max(MAX_PERFILES),
  integridad: z.object({
    algoritmo: z.literal("SHA-256"),
    huella: z.string().regex(/^[0-9a-f]{64}$/),
  }),
});

// Si el esquema se aparta del contrato de tipos (contratos.ts), la compilación lo avisa aquí.
export const esquemaComoContrato: z.ZodType<Respaldo> = esquemaRespaldo;
