import type { RegistrosPerfil } from "../datos/contratos";
import { normalizarApodo } from "../datos/normalizar";
import { APODO_MAX } from "../features/perfiles/apodo";

const marca = (n: number) => (n === 1 ? " (copia)" : ` (copia ${n})`);

/**
 * Apodo de una copia: «Mateo (copia)», o «(copia 2)», «(copia 3)»… si ya existe. Recorta el apodo
 * (por letras: un emoji cuenta una y nunca se parte) para no pasar de 16 letras.
 */
export function apodoDeCopia(apodo: string, apodosOcupados: string[]): string {
  const ocupados = new Set(apodosOcupados.map(normalizarApodo));
  const letras = [...apodo.trim()];
  for (let n = 1; ; n++) {
    const sufijo = marca(n);
    const base = letras
      .slice(0, APODO_MAX - [...sufijo].length)
      .join("")
      .trimEnd();
    const candidato = `${base}${sufijo}`;
    if (!ocupados.has(normalizarApodo(candidato))) return candidato;
  }
}

/** Los mismos datos con ids nuevos (perfil, sesiones, respuestas y juegos) y sus referencias al día. */
export function comoCopia(registros: RegistrosPerfil): RegistrosPerfil {
  const perfilId = crypto.randomUUID();
  const sesionNueva = new Map(registros.sesiones.map((s) => [s.id, crypto.randomUUID()]));
  return {
    perfil: { ...registros.perfil, id: perfilId },
    progreso_leccion: registros.progreso_leccion.map((f) => ({ ...f, perfil_id: perfilId })),
    sesiones: registros.sesiones.map((s) => ({
      ...s,
      id: sesionNueva.get(s.id) ?? crypto.randomUUID(),
      perfil_id: perfilId,
    })),
    respuestas: registros.respuestas.map((r) => ({
      ...r,
      id: crypto.randomUUID(),
      sesion_id: sesionNueva.get(r.sesion_id) ?? r.sesion_id,
    })),
    medallas_perfil: registros.medallas_perfil.map((m) => ({ ...m, perfil_id: perfilId })),
    resultados_juego: registros.resultados_juego.map((j) => ({
      ...j,
      id: crypto.randomUUID(),
      perfil_id: perfilId,
    })),
  };
}
