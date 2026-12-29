import type { Perfil } from "../datos/contratos";

/**
 * ¿Hay algún perfil cuyo progreso no está en un respaldo? Lo está si se respaldó y no tuvo
 * actividad en un día posterior al del respaldo (`ultima_actividad` es un día, sin hora).
 */
export function hayProgresoSinRespaldo(perfiles: Perfil[]): boolean {
  return perfiles.some((p) => {
    if (!p.ultimo_respaldo) return true;
    return p.ultima_actividad !== null && p.ultima_actividad > p.ultimo_respaldo.slice(0, 10);
  });
}
