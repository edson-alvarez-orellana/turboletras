import type { ErrorRepositorio } from "../../datos/contratos";

/** Texto para la persona cuando una operación con los datos falla (sin nombres técnicos). */
export function mensajeDeError(error: ErrorRepositorio): string {
  switch (error) {
    case "no_disponible":
      return "Este navegador no deja guardar datos ahora (¿estás en una ventana privada?).";
    case "cuota_llena":
      return "No queda espacio para guardar en este dispositivo. Guarda un respaldo y borra los perfiles que ya no uses, o libera espacio en el dispositivo.";
    case "bloqueado":
      return "Cierra las otras pestañas de TurboLetras y prueba de nuevo.";
    default:
      return "No se pudo completar. Tus datos no se tocaron; prueba de nuevo.";
  }
}
