import { useCallback, useRef, useState } from "react";
import { useDatos } from "../../app/DatosContexto";
import {
  type ErrorArchivo,
  type ErrorRepositorio,
  type InformeRespaldo,
  MAX_BYTES_RESPALDO,
  type ResultadoImportacion,
} from "../../datos/contratos";
import { analizarRespaldo } from "../../respaldo/analizar";

export type EstadoRecuperacion =
  | { tipo: "inicio" }
  | { tipo: "revisando" }
  | { tipo: "archivo_malo"; error: ErrorArchivo }
  /** Borrar la base falló: no se cambió nada. */
  | { tipo: "no_reiniciada"; error: ErrorRepositorio }
  | { tipo: "resumen"; informe: InformeRespaldo }
  | { tipo: "trabajando" }
  /** La base ya se borró, pero el archivo no se pudo escribir: se puede reintentar solo eso. */
  | { tipo: "no_escrito"; informe: InformeRespaldo; error: ErrorRepositorio }
  | { tipo: "listo"; resultado: ResultadoImportacion };

/** Lo que pasa en la pantalla de recuperación. Nada se borra sin pasar por una confirmación. */
export function useRecuperacion() {
  const { repositorio } = useDatos();
  const [estado, setEstado] = useState<EstadoRecuperacion>({ tipo: "inicio" });
  // Un toque doble (o una confirmación repetida) ejecuta una sola vez.
  const enCurso = useRef(false);
  const turno = useRef(0);

  const elegirArchivo = useCallback(async (archivo: File) => {
    const mio = ++turno.current;
    if (archivo.size > MAX_BYTES_RESPALDO) {
      setEstado({ tipo: "archivo_malo", error: "muy_grande" });
      return;
    }
    setEstado({ tipo: "revisando" });
    let texto: string;
    try {
      texto = await archivo.text();
    } catch {
      if (mio === turno.current) setEstado({ tipo: "archivo_malo", error: "no_es_respaldo" });
      return;
    }
    // Se revisa contra un equipo vacío: la base actual no se puede leer y se va a reemplazar.
    const analisis = await analizarRespaldo(texto, { perfiles: [], ultimaSesionPorPerfil: {} });
    if (mio !== turno.current) return;
    setEstado(
      analisis.ok
        ? { tipo: "resumen", informe: analisis.informe }
        : { tipo: "archivo_malo", error: analisis.error },
    );
  }, []);

  const escribir = useCallback(
    async (informe: InformeRespaldo) => {
      const decisiones = Object.fromEntries(
        informe.perfiles.map((p) => [p.registros.perfil.id, "importar" as const]),
      );
      const r = await repositorio.importarRespaldo(informe, decisiones);
      setEstado(
        r.ok
          ? { tipo: "listo", resultado: r.valor }
          : { tipo: "no_escrito", informe, error: r.error },
      );
    },
    [repositorio],
  );

  /** Borra la base que no se puede abrir y escribe el respaldo ya revisado. */
  const recuperar = useCallback(
    async (informe: InformeRespaldo) => {
      if (enCurso.current) return;
      enCurso.current = true;
      turno.current++;
      setEstado({ tipo: "trabajando" });
      const reinicio = await repositorio.reiniciarDatos();
      if (!reinicio.ok) setEstado({ tipo: "no_reiniciada", error: reinicio.error });
      else await escribir(informe);
      enCurso.current = false;
    },
    [repositorio, escribir],
  );

  /** Tras borrar la base, vuelve a escribir el mismo archivo (sin pedirlo de nuevo). */
  const reintentarEscritura = useCallback(async () => {
    if (enCurso.current || estado.tipo !== "no_escrito") return;
    enCurso.current = true;
    const { informe } = estado;
    setEstado({ tipo: "trabajando" });
    await escribir(informe);
    enCurso.current = false;
  }, [estado, escribir]);

  /** Borra todo. Devuelve true si se pudo (entonces la app sigue a la Bienvenida). */
  const empezarDeCero = useCallback(async (): Promise<boolean> => {
    if (enCurso.current) return false;
    enCurso.current = true;
    turno.current++;
    setEstado({ tipo: "trabajando" });
    const r = await repositorio.reiniciarDatos();
    enCurso.current = false;
    if (!r.ok) setEstado({ tipo: "no_reiniciada", error: r.error });
    return r.ok;
  }, [repositorio]);

  const volver = useCallback(() => {
    turno.current++;
    setEstado({ tipo: "inicio" });
  }, []);

  return { estado, elegirArchivo, recuperar, reintentarEscritura, empezarDeCero, volver };
}
