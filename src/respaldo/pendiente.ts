import type { Perfil } from "../datos/contratos";
import { diaLocal } from "../datos/dia";

/**
 * ¿Hay algún perfil cuyo progreso no está en un respaldo? Lo está si se respaldó y no tuvo
 * actividad en un día posterior al del respaldo. Los dos se comparan como día LOCAL:
 * `ultima_actividad` ya lo es y `ultimo_respaldo` es una fecha-hora ISO (en UTC).
 */
export function hayProgresoSinRespaldo(perfiles: Perfil[]): boolean {
  return perfiles.some((p) => {
    if (!p.ultimo_respaldo) return true;
    return p.ultima_actividad !== null && p.ultima_actividad > diaLocal(p.ultimo_respaldo);
  });
}
