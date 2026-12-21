import type { ErrorRepositorio } from "../../datos/contratos";

/** Texto para la persona cuando una operación con los datos falla (sin nombres técnicos). */
export function mensajeDeError(error: ErrorRepositorio): string {
  switch (error) {
    case "no_disponible":
      return "Este navegador no deja guardar datos ahora (¿estás en una ventana privada?).";
    case "cuota_llena":
      return "No hay espacio libre en este dispositivo para guardar.";
    default:
      return "No se pudo completar. Tus datos no se tocaron; prueba de nuevo.";
  }
}
