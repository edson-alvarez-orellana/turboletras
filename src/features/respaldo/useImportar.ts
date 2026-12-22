import { useCallback, useRef, useState } from "react";
import { useDatos } from "../../app/DatosContexto";
import {
  type DecisionImportar,
  type ErrorArchivo,
  type ErrorRepositorio,
  type InformeRespaldo,
  MAX_BYTES_RESPALDO,
  type Resultado,
  type ResultadoImportacion,
} from "../../datos/contratos";
import { analizarRespaldo, type DatosLocales } from "../../respaldo/analizar";

export type EstadoImportar =
  | { tipo: "inicial" }
  | { tipo: "revisando" }
  | { tipo: "archivo_malo"; error: ErrorArchivo }
  /** No se pudieron leer los perfiles de este equipo (para comparar) o falló la importación. */
  | { tipo: "fallo"; etapa: "revisar" | "importar"; error: ErrorRepositorio }
  | {
      tipo: "resumen";
      informe: InformeRespaldo;
      decisiones: Record<string, DecisionImportar>;
      locales: number;
      importando: boolean;
    }
  | { tipo: "listo"; resultado: ResultadoImportacion };

/** Lo que hace falta del equipo para detectar choques y progreso más reciente. */
async function leerLocales(
  repositorio: ReturnType<typeof useDatos>["repositorio"],
): Promise<Resultado<DatosLocales>> {
  const lista = await repositorio.listarPerfiles();
  if (!lista.ok) return lista;
  const filas = await repositorio.leerParaRespaldo(lista.valor.map((p) => p.id));
  if (!filas.ok) return filas;
  const ultimaSesionPorPerfil: Record<string, string> = {};
  for (const r of filas.valor) {
    for (const s of r.sesiones) {
      const creado = typeof s.creado_en === "string" ? s.creado_en : "";
      const actual = ultimaSesionPorPerfil[r.perfil.id];
      if (creado && (!actual || creado > actual)) ultimaSesionPorPerfil[r.perfil.id] = creado;
    }
  }
  return { ok: true, valor: { perfiles: lista.valor, ultimaSesionPorPerfil } };
}

/** La secuencia de importar: elegir → revisar (sin escribir) → decidir → importar. */
export function useImportar() {
  const { repositorio } = useDatos();
  const [estado, setEstado] = useState<EstadoImportar>({ tipo: "inicial" });
  // Cada archivo elegido abre un turno nuevo: la respuesta de un archivo anterior se descarta.
  const turno = useRef(0);
  const texto = useRef<string | null>(null);
  const enCurso = useRef(false);

  const revisar = useCallback(
    async (contenido: string, mio: number) => {
      setEstado({ tipo: "revisando" });
      const locales = await leerLocales(repositorio);
      if (mio !== turno.current) return;
      if (!locales.ok) {
        setEstado({ tipo: "fallo", etapa: "revisar", error: locales.error });
        return;
      }
      const analisis = await analizarRespaldo(contenido, locales.valor);
      if (mio !== turno.current) return;
      if (!analisis.ok) {
        setEstado({ tipo: "archivo_malo", error: analisis.error });
        return;
      }
      // Ante un choque viene elegida la copia: es la única opción que nunca pierde nada.
      const decisiones = Object.fromEntries(
        analisis.informe.perfiles.map((p) => [
          p.registros.perfil.id,
          p.choca ? ("copia" as const) : ("importar" as const),
        ]),
      );
      setEstado({
        tipo: "resumen",
        informe: analisis.informe,
        decisiones,
        locales: locales.valor.perfiles.length,
        importando: false,
      });
    },
    [repositorio],
  );

  const elegirArchivo = useCallback(
    async (archivo: File) => {
      const mio = ++turno.current;
      texto.current = null;
      // El tamaño se mira antes de leer: un archivo enorme nunca se carga en memoria.
      if (archivo.size > MAX_BYTES_RESPALDO) {
        setEstado({ tipo: "archivo_malo", error: "muy_grande" });
        return;
      }
      setEstado({ tipo: "revisando" });
      let contenido: string;
      try {
        contenido = await archivo.text();
      } catch {
        if (mio === turno.current) setEstado({ tipo: "archivo_malo", error: "no_es_respaldo" });
        return;
      }
      if (mio !== turno.current) return;
      texto.current = contenido;
      await revisar(contenido, mio);
    },
    [revisar],
  );

  const decidir = useCallback((perfilId: string, decision: DecisionImportar) => {
    setEstado((e) =>
      e.tipo === "resumen" && !e.importando
        ? { ...e, decisiones: { ...e.decisiones, [perfilId]: decision } }
        : e,
    );
  }, []);

  const importar = useCallback(async () => {
    if (estado.tipo !== "resumen" || enCurso.current) return;
    enCurso.current = true;
    const { informe, decisiones } = estado;
    setEstado({ ...estado, importando: true });
    const r = await repositorio.importarRespaldo(informe, decisiones);
    enCurso.current = false;
    setEstado(
      r.ok
        ? { tipo: "listo", resultado: r.valor }
        : { tipo: "fallo", etapa: "importar", error: r.error },
    );
  }, [estado, repositorio]);

  /** Vuelve a revisar el mismo archivo (lo que hay en el equipo pudo cambiar). */
  const reintentar = useCallback(async () => {
    const contenido = texto.current;
    if (contenido === null) {
      setEstado({ tipo: "inicial" });
      return;
    }
    await revisar(contenido, ++turno.current);
  }, [revisar]);

  return { estado, elegirArchivo, decidir, importar, reintentar };
}
