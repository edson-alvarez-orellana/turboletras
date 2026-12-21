import { useCallback, useEffect, useState } from "react";
import { useDatos } from "../../app/DatosContexto";
import type { Perfil } from "../../datos/contratos";

export type EstadoLista =
  { tipo: "cargando" } | { tipo: "error" } | { tipo: "listo"; perfiles: Perfil[] };

/** Lee la lista de perfiles guardados. `recargar` vuelve a leerla (por ejemplo, tras «Reintentar»). */
export function useListaPerfiles(): { estado: EstadoLista; recargar: () => void } {
  const { repositorio } = useDatos();
  const [estado, setEstado] = useState<EstadoLista>({ tipo: "cargando" });
  const [intento, setIntento] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `intento` solo sirve para volver a leer
  useEffect(() => {
    let vigente = true;
    setEstado({ tipo: "cargando" });
    repositorio.listarPerfiles().then((r) => {
      if (!vigente) return;
      setEstado(r.ok ? { tipo: "listo", perfiles: r.valor } : { tipo: "error" });
    });
    return () => {
      vigente = false;
    };
  }, [repositorio, intento]);

  const recargar = useCallback(() => setIntento((n) => n + 1), []);
  return { estado, recargar };
}
