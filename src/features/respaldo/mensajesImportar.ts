import type { ErrorArchivo, ErrorRepositorio } from "../../datos/contratos";
import { mensajeDeError } from "../perfiles/mensajes";

/** Por qué un archivo no sirve (sin nombres técnicos). */
export function mensajeDeArchivo(error: ErrorArchivo): string {
  switch (error) {
    case "muy_grande":
      return "El archivo es demasiado grande para ser un respaldo.";
    case "no_es_respaldo":
      return "Este archivo no es un respaldo de TurboLetras.";
    case "danado":
      return "Este archivo está dañado o incompleto. Prueba con otra copia del respaldo.";
    case "version_nueva":
      return "Este archivo es de una versión más nueva de la app; actualízala e inténtalo de nuevo.";
    case "datos_invalidos":
      return "Este archivo tiene datos que no podemos leer. No se cambió nada.";
    case "no_verificable":
      return "Aquí no podemos revisar el archivo de forma segura. Abre la app desde su enlace de siempre e inténtalo de nuevo.";
  }
}

/** Por qué no se pudieron leer los perfiles del equipo para comparar (no se cambió nada). */
export function mensajeDeRevision(error: ErrorRepositorio): string {
  return `No pudimos revisar los perfiles de este equipo. ${mensajeDeError(error)}`;
}

/** Por qué no se pudo importar (nunca se cambió nada). */
export function mensajeDeImportacion(error: ErrorRepositorio): string {
  switch (error) {
    case "apodo_repetido":
      return "En este equipo ya hay otro perfil con uno de esos apodos. No se cambió nada: toca «Reintentar» y elige «Guardar como copia» u «Omitir» para ese perfil.";
    case "limite_perfiles":
      return "Esos perfiles ya no caben en este equipo. No se cambió nada: toca «Reintentar» para revisar el archivo de nuevo.";
    case "cuota_llena":
      return `${mensajeDeError(error)} No se cambió nada.`;
    case "conflicto_ids":
      return "El archivo choca con datos de otro perfil de este equipo. No se cambió nada.";
    default:
      return `No se pudo importar. ${mensajeDeError(error)}`;
  }
}
