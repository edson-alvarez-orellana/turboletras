import type { ErrorRepositorio } from "../../datos/contratos";
import { mensajeDeError } from "../perfiles/mensajes";
import type { MotivoRecuperacion } from "./Recuperacion";

/** Qué pasó con los datos y qué se puede hacer (sin nombres técnicos). */
export function textoDeMotivo(motivo: MotivoRecuperacion): string {
  return motivo === "version_desconocida"
    ? "Tus datos están bien, pero son de una versión más nueva de la app. Lo mejor es esperar: prueba de nuevo más tarde, cuando la app se haya actualizado. Si no puedes esperar, puedes recuperar desde un respaldo o empezar de cero, pero se pierde lo que guardaste con la versión nueva."
    : "Los datos guardados en este dispositivo están dañados y la app no puede leerlos. No borramos nada: puedes reintentar, recuperar tu progreso desde un respaldo o empezar de cero.";
}

/** Falló borrar la base (no se cambió nada). */
export function mensajeDeReinicio(error: ErrorRepositorio): string {
  return error === "bloqueado"
    ? mensajeDeError("bloqueado")
    : "No se pudieron borrar los datos. No se cambió nada; prueba de nuevo.";
}

/** Se borró la base pero no se pudo escribir el archivo (el archivo ya revisado se conserva). */
export function mensajeDeEscritura(error: ErrorRepositorio): string {
  // La base ya está vacía: aquí no tiene sentido sugerir borrar perfiles.
  const motivo =
    error === "cuota_llena"
      ? "No queda espacio para guardar en este dispositivo; libera espacio en el dispositivo."
      : error === "no_disponible"
        ? mensajeDeError(error)
        : "No pudimos guardarlo en el dispositivo.";
  return `Tus datos anteriores ya se borraron, pero no se pudo cargar tu respaldo. ${motivo} El archivo está bien: toca «Reintentar» para cargarlo de nuevo, o empieza sin perfiles.`;
}
