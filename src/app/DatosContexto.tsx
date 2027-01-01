import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Perfil, Resultado } from "../datos/contratos";
import { crearRepositorio, type Repositorio } from "../datos/repositorio";
import { crearRepositorioTemporal } from "../datos/temporal";
import { hayProgresoSinRespaldo } from "../respaldo/pendiente";
import { aplicarTema } from "./tema";

type Contexto = {
  repositorio: Repositorio;
  /** Perfil con el que se está usando la app. Solo vive en memoria: nunca se recuerda entre aperturas. */
  activo: Perfil | null;
  fijarActivo: (perfil: Perfil | null) => void;
  /** true en el modo temporal: nada se guarda en el dispositivo. */
  temporal: boolean;
  /** Cambia al repositorio en memoria. Solo desde el aviso, por decisión de la persona. */
  usarSinGuardar: () => Promise<Resultado<void>>;
};

const Datos = createContext<Contexto | null>(null);

/** Métodos que no cambian nada: después de ellos no hace falta mirar los perfiles de nuevo. */
const LECTURAS = new Set([
  "listarPerfiles",
  "obtenerPerfil",
  "tieneProgreso",
  "leerParaRespaldo",
  "obtenerProgreso",
  "obtenerPuntoDePartida",
  "obtenerUltimaLectura",
  "obtenerHoy",
  "obtenerMedallas",
  "obtenerLecturas",
  "cerrar",
]);

/**
 * Envuelve el repositorio del modo temporal: después de cada escritura guarda en memoria la lista
 * de perfiles, para que el aviso al salir (que no puede esperar a la base) sepa si falta un respaldo.
 */
function conSeguimiento(repo: Repositorio, alCambiar: (perfiles: Perfil[]) => void): Repositorio {
  const envuelto: Record<string, unknown> = { ...repo };
  // Si dos escrituras terminan en desorden, gana la lista leída por la última.
  let turno = 0;
  for (const [nombre, metodo] of Object.entries(repo)) {
    if (typeof metodo !== "function" || LECTURAS.has(nombre)) continue;
    envuelto[nombre] = async (...argumentos: unknown[]) => {
      const resultado = await (metodo as (...a: unknown[]) => Promise<unknown>)(...argumentos);
      const mio = ++turno;
      const lista = await repo.listarPerfiles();
      if (lista.ok && mio === turno) alCambiar(lista.valor);
      return resultado;
    };
  }
  return envuelto as unknown as Repositorio;
}

export function DatosProvider({
  children,
  repositorio,
}: {
  children: ReactNode;
  repositorio?: Repositorio;
}) {
  const [repo, setRepo] = useState(() => repositorio ?? crearRepositorio());
  const [activo, fijarActivo] = useState<Perfil | null>(null);
  const [temporal, setTemporal] = useState(false);
  const perfilesTemporales = useRef<Perfil[]>([]);
  // Un toque doble en «Usar sin guardar» crea una sola base en memoria.
  const cambiando = useRef<Promise<Resultado<void>> | null>(null);

  const usarSinGuardar = useCallback(() => {
    if (!cambiando.current) {
      cambiando.current = (async (): Promise<Resultado<void>> => {
        try {
          const enMemoria = await crearRepositorioTemporal();
          setRepo(
            conSeguimiento(enMemoria, (perfiles) => {
              perfilesTemporales.current = perfiles;
            }),
          );
          fijarActivo(null);
          setTemporal(true);
          return { ok: true, valor: undefined };
        } catch {
          // Por ejemplo, sin conexión y sin el archivo en caché: se puede volver a intentar.
          cambiando.current = null;
          return { ok: false, error: "desconocido" };
        }
      })();
    }
    return cambiando.current;
  }, []);

  // En el modo temporal, cerrar o recargar con progreso sin respaldar pide el aviso del navegador.
  useEffect(() => {
    if (!temporal) return;
    const alSalir = (e: BeforeUnloadEvent) => {
      if (!hayProgresoSinRespaldo(perfilesTemporales.current)) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", alSalir);
    return () => window.removeEventListener("beforeunload", alSalir);
  }, [temporal]);

  // El tema es de cada perfil (Bolt 026): sin perfil activo, «Automático» (sigue al sistema).
  const tema = activo?.tema ?? "auto";
  useEffect(() => aplicarTema(tema), [tema]);

  const valor = useMemo(
    () => ({ repositorio: repo, activo, fijarActivo, temporal, usarSinGuardar }),
    [repo, activo, temporal, usarSinGuardar],
  );
  return <Datos.Provider value={valor}>{children}</Datos.Provider>;
}

export function useDatos(): Contexto {
  const c = useContext(Datos);
  if (!c) throw new Error("Falta el DatosProvider");
  return c;
}
