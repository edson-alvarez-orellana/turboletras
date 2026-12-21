import { mensajeDeError } from "../perfiles/mensajes";
import type { ErrorRespaldo } from "./useGuardarRespaldo";

/** Texto para la persona cuando guardar el respaldo falla (sin nombres técnicos). */
export function mensajeDeRespaldo(error: ErrorRespaldo): string {
  switch (error) {
    case "huella":
      return "Este navegador no puede preparar el archivo de forma segura. Abre la app desde su dirección de internet (https) e inténtalo de nuevo.";
    case "entrega":
      return "No se pudo guardar el archivo. Tus datos siguen intactos; prueba de nuevo.";
    case "formato":
      return "No se pudo armar el archivo con tus datos. No se guardó nada; prueba de nuevo.";
    case "no_disponible":
    case "cuota_llena":
      return mensajeDeError(error);
    default:
      return "No se pudo guardar el respaldo. Tus datos siguen intactos; prueba de nuevo.";
  }
}
