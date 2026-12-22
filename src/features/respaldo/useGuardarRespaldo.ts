import { useCallback, useRef, useState } from "react";
import { useDatos } from "../../app/DatosContexto";
import type { ErrorRepositorio, RepositorioProgreso } from "../../datos/contratos";
import { armarRespaldo } from "../../respaldo/armar";
import { entregarArchivo } from "../../respaldo/entregar";
import { esquemaRespaldo } from "../../respaldo/formato";

export type ErrorRespaldo = ErrorRepositorio | "huella" | "formato" | "entrega";

export type ResultadoGuardado =
  | {
      estado: "guardado";
      cuando: string;
      marcado: boolean;
      /** Por qué no se pudo anotar la fecha (el archivo igual se entregó). */
      errorMarca?: ErrorRepositorio;
    }
  | { estado: "cancelado" }
  | { estado: "error"; error: ErrorRespaldo };

/**
 * La secuencia completa: leer, armar, validar, entregar y, solo si se entregó, marcar.
 * Nunca lanza hacia la pantalla: todo fallo vuelve como `estado: "error"`.
 */
export async function guardarRespaldo(opciones: {
  repositorio: Pick<RepositorioProgreso, "leerParaRespaldo" | "marcarRespaldo">;
  perfilIds: string[];
  nombre: string;
  ahora?: Date;
  versionApp?: string;
}): Promise<ResultadoGuardado> {
  const { repositorio, perfilIds, nombre } = opciones;
  const ahora = opciones.ahora ?? new Date();
  const versionApp = opciones.versionApp ?? __VERSION_APP__;
  try {
    const leidos = await repositorio.leerParaRespaldo(perfilIds);
    if (!leidos.ok) return { estado: "error", error: leidos.error };
    if (leidos.valor.length === 0) return { estado: "error", error: "perfil_inexistente" };

    let respaldo: Awaited<ReturnType<typeof armarRespaldo>>;
    try {
      respaldo = await armarRespaldo(leidos.valor, ahora, versionApp);
    } catch {
      return { estado: "error", error: "huella" };
    }
    // El archivo se comprueba con el mismo esquema que usará la importación antes de entregarlo.
    if (!esquemaRespaldo.safeParse(respaldo).success) return { estado: "error", error: "formato" };

    let entrega: Awaited<ReturnType<typeof entregarArchivo>>;
    try {
      entrega = await entregarArchivo(nombre, JSON.stringify(respaldo, null, 2));
    } catch {
      return { estado: "error", error: "entrega" };
    }
    if (entrega === "cancelado") return { estado: "cancelado" };

    // Solo después de entregar se anota la fecha; si esto falla, el archivo ya está en manos del usuario.
    const cuando = ahora.toISOString();
    const marca = await repositorio.marcarRespaldo(
      leidos.valor.map((r) => r.perfil.id),
      cuando,
    );
    return marca.ok
      ? { estado: "guardado", cuando, marcado: true }
      : { estado: "guardado", cuando, marcado: false, errorMarca: marca.error };
  } catch {
    return { estado: "error", error: "desconocido" };
  }
}

export type EstadoUi =
  | { tipo: "inactivo" }
  | { tipo: "guardando" }
  | { tipo: "guardado"; cuando: string; marcado: boolean; errorMarca?: ErrorRepositorio }
  | { tipo: "cancelado" }
  | { tipo: "error"; error: ErrorRespaldo };

/** Para las pantallas: guarda y recuerda el estado; un segundo toque mientras guarda no hace nada. */
export function useGuardarRespaldo() {
  const { repositorio } = useDatos();
  const [estado, setEstado] = useState<EstadoUi>({ tipo: "inactivo" });
  const enCurso = useRef(false);

  const guardar = useCallback(
    async (perfilIds: string[], nombre: string): Promise<ResultadoGuardado | null> => {
      if (enCurso.current) return null;
      enCurso.current = true;
      setEstado({ tipo: "guardando" });
      const r = await guardarRespaldo({ repositorio, perfilIds, nombre });
      enCurso.current = false;
      setEstado(
        r.estado === "guardado"
          ? { tipo: "guardado", cuando: r.cuando, marcado: r.marcado, errorMarca: r.errorMarca }
          : r.estado === "cancelado"
            ? { tipo: "cancelado" }
            : { tipo: "error", error: r.error },
      );
      return r;
    },
    [repositorio],
  );

  /** Vuelve a «inactivo» (por ejemplo, al cerrar un cuadro o cambiar la elección). */
  const reiniciar = useCallback(() => {
    if (!enCurso.current) setEstado({ tipo: "inactivo" });
  }, []);

  return { estado, guardar, reiniciar, guardando: estado.tipo === "guardando" };
}
