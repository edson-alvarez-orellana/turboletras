import {
  type ErrorArchivo,
  type InformeRespaldo,
  MAX_BYTES_RESPALDO,
  type Perfil,
  type PerfilDelArchivo,
  type RegistrosPerfil,
  VERSION_ESQUEMA,
} from "../datos/contratos";
import { diaLocal } from "../datos/dia";
import { normalizarApodo } from "../datos/normalizar";
import { validarApodo } from "../features/perfiles/apodo";
import { AVATARES } from "../features/perfiles/avatares";
import { esquemaRespaldo, VERSION_FORMATO } from "./formato";
import { verificarHuella } from "./huella";
import { migrarRespaldo } from "./migrar";

export type DatosLocales = {
  perfiles: Perfil[];
  /** id de perfil local → `creado_en` de su sesión más reciente. */
  ultimaSesionPorPerfil: Record<string, string>;
};

export type ResultadoAnalisis =
  { ok: true; informe: InformeRespaldo } | { ok: false; error: ErrorArchivo };

const fallo = (error: ErrorArchivo): ResultadoAnalisis => ({ ok: false, error });

function esObjeto(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function pesaDemasiado(texto: string): boolean {
  // Cada carácter ocupa al menos un byte: si ya hay más caracteres que el límite, sobra contar.
  if (texto.length > MAX_BYTES_RESPALDO) return true;
  return new TextEncoder().encode(texto).length > MAX_BYTES_RESPALDO;
}

/** Coherencia interna: cada fila pertenece a su perfil y no hay ids, apodos ni filas repetidos. */
function esCoherente(perfiles: RegistrosPerfil[]): boolean {
  const perfilesVistos = new Set<string>();
  const apodosVistos = new Set<string>();
  const sesionesVistas = new Set<string>();
  const respuestasVistas = new Set<string>();
  const juegosVistos = new Set<string>();
  for (const r of perfiles) {
    const id = r.perfil.id;
    if (perfilesVistos.has(id)) return false;
    perfilesVistos.add(id);
    const apodo = normalizarApodo(r.perfil.apodo);
    if (apodosVistos.has(apodo)) return false;
    apodosVistos.add(apodo);
    // Una lección o una medalla aparece una sola vez por perfil (es la clave de su tabla).
    const lecciones = r.progreso_leccion.map((f) => String(f.leccion_id));
    const medallas = r.medallas_perfil.map((f) => String(f.medalla_id));
    if (new Set(lecciones).size !== lecciones.length) return false;
    if (new Set(medallas).size !== medallas.length) return false;
    const filasDelPerfil = [
      ...r.progreso_leccion,
      ...r.sesiones,
      ...r.medallas_perfil,
      ...r.resultados_juego,
    ];
    if (filasDelPerfil.some((f) => f.perfil_id !== id)) return false;
    const sesionesDelPerfil = new Set<string>();
    for (const s of r.sesiones) {
      if (sesionesVistas.has(s.id)) return false;
      sesionesVistas.add(s.id);
      sesionesDelPerfil.add(s.id);
    }
    for (const j of r.resultados_juego) {
      if (juegosVistos.has(j.id)) return false;
      juegosVistos.add(j.id);
    }
    for (const x of r.respuestas) {
      if (respuestasVistas.has(x.id) || !sesionesDelPerfil.has(x.sesion_id)) return false;
      respuestasVistas.add(x.id);
    }
  }
  return true;
}

function chocaCon(
  registros: RegistrosPerfil,
  local: DatosLocales,
  exportadoEn: string,
): PerfilDelArchivo["choca"] {
  const porId = local.perfiles.find((p) => p.id === registros.perfil.id);
  const apodo = normalizarApodo(registros.perfil.apodo);
  const porApodo = local.perfiles.find((p) => normalizarApodo(p.apodo) === apodo);
  const perfil = porId ?? porApodo;
  if (!perfil) return null;
  // Día LOCAL, igual que `ultima_actividad` (con el día UTC, en la noche se corría un día).
  const diaArchivo = diaLocal(exportadoEn);
  const ultimaSesion = local.ultimaSesionPorPerfil[perfil.id];
  const localMasReciente =
    (perfil.ultima_actividad !== null && perfil.ultima_actividad > diaArchivo) ||
    (ultimaSesion !== undefined && ultimaSesion > exportadoEn);
  return { perfil, por: porId ? "id" : "apodo", localMasReciente };
}

/**
 * Revisa un archivo de respaldo entero, SIN escribir nada (plan-tecnico 5.4). El orden importa:
 * tamaño → JSON → formato → versión → huella sobre lo leído → esquema → coherencia → apodos.
 */
export async function analizarRespaldo(
  texto: string,
  local: DatosLocales,
): Promise<ResultadoAnalisis> {
  if (pesaDemasiado(texto)) return fallo("muy_grande");

  let crudo: unknown;
  try {
    crudo = JSON.parse(texto);
  } catch {
    // Si parece un respaldo cortado a medias, se avisa que está dañado, no que es otra cosa.
    return fallo(texto.includes('"lectura-respaldo"') ? "danado" : "no_es_respaldo");
  }
  if (!esObjeto(crudo) || crudo.formato !== "lectura-respaldo") return fallo("no_es_respaldo");

  const { version_formato: formato, version_esquema: esquema } = crudo;
  if (
    (typeof formato === "number" && formato > VERSION_FORMATO) ||
    (typeof esquema === "number" && esquema > VERSION_ESQUEMA)
  )
    return fallo("version_nueva");

  try {
    if (!(await verificarHuella(crudo))) return fallo("danado");
  } catch {
    return fallo("no_verificable");
  }

  let migrado: unknown;
  try {
    migrado = migrarRespaldo(crudo, typeof esquema === "number" ? esquema : Number.NaN);
  } catch {
    return fallo("datos_invalidos");
  }

  // Lo que sigue usa la salida de zod: sin claves desconocidas ni campos internos.
  const validado = esquemaRespaldo.safeParse(migrado);
  if (!validado.success || !esCoherente(validado.data.perfiles)) return fallo("datos_invalidos");

  const perfiles: PerfilDelArchivo[] = [];
  for (const r of validado.data.perfiles) {
    const apodo = validarApodo(r.perfil.apodo);
    if (!apodo.valido) return fallo("datos_invalidos");
    const avatar = AVATARES.some((a) => a.id === r.perfil.avatar) ? r.perfil.avatar : "zorro";
    const registros: RegistrosPerfil = {
      ...r,
      perfil: { ...r.perfil, apodo: apodo.apodo, avatar },
    };
    perfiles.push({
      registros,
      resumen: {
        sesiones: r.sesiones.length,
        xp: r.perfil.xp_total,
        medallas: r.medallas_perfil.length,
      },
      choca: chocaCon(registros, local, validado.data.exportado_en),
    });
  }
  return { ok: true, informe: { exportado_en: validado.data.exportado_en, perfiles } };
}
