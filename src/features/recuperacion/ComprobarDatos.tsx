import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { ErrorDatos } from "../perfiles/ErrorDatos";
import estilos from "../perfiles/Perfiles.module.css";
import { AvisoSinGuardar } from "./AvisoSinGuardar";
import { type MotivoRecuperacion, Recuperacion } from "./Recuperacion";

type Estado =
  | { tipo: "comprobando"; reintentos: number }
  | { tipo: "lista" }
  | { tipo: "recuperar"; motivo: MotivoRecuperacion; reintentos: number }
  | { tipo: "error"; reintentos: number }
  /** El navegador no deja guardar: se ofrece el modo temporal. */
  | { tipo: "sin_guardar"; reintentos: number };

/**
 * Al abrir la app, en cualquier dirección, comprueba una vez que los datos se puedan abrir.
 * Si la base está dañada o es de una versión más nueva, muestra la recuperación en lugar de la
 * pantalla pedida; ante un fallo pasajero solo deja reintentar. Nunca borra nada por su cuenta.
 */
export function ComprobarDatos({ children }: { children: ReactNode }) {
  const { repositorio, usarSinGuardar } = useDatos();
  const [estado, setEstado] = useState<Estado>({ tipo: "comprobando", reintentos: 0 });
  const [probando, setProbando] = useState(false);
  const navegar = useNavigate();
  // El repositorio vigente: al pasar al modo temporal cambia, y la respuesta tardía de una
  // comprobación con el repositorio anterior se descarta.
  const vigente = useRef(repositorio);
  vigente.current = repositorio;

  const comprobar = useCallback(
    async (reintentos: number) => {
      const r = await repositorio.listarPerfiles();
      if (vigente.current !== repositorio) return;
      setProbando(false);
      if (!r.ok && r.error === "no_disponible") setEstado({ tipo: "sin_guardar", reintentos });
      else if (r.ok) {
        setEstado({ tipo: "lista" });
        // Si se arregló al reintentar, se sigue a la entrada normal.
        if (reintentos > 0) navegar("/", { replace: true });
      } else if (r.error === "base_danada" || r.error === "version_desconocida")
        setEstado({ tipo: "recuperar", motivo: r.error, reintentos });
      else setEstado({ tipo: "error", reintentos });
    },
    [repositorio, navegar],
  );

  useEffect(() => {
    void comprobar(0);
  }, [comprobar]);

  const reintentar = (reintentos: number) => {
    if (probando) return;
    setProbando(true);
    void comprobar(reintentos + 1);
  };
  const listo = useCallback(() => setEstado({ tipo: "lista" }), []);

  switch (estado.tipo) {
    case "comprobando":
      return null;
    case "lista":
      return <>{children}</>;
    case "sin_guardar":
      return (
        <>
          {probando && <Probando />}
          <AvisoSinGuardar
            reintentos={estado.reintentos}
            alReintentar={() => reintentar(estado.reintentos)}
            alUsarSinGuardar={async () => {
              const r = await usarSinGuardar();
              // El repositorio cambia y la comprobación vuelve a correr sola, ahora en memoria.
              if (r.ok) navegar("/", { replace: true });
              return r.ok;
            }}
          />
        </>
      );
    case "error":
      return (
        <>
          {probando && <Probando />}
          <ErrorDatos
            key={estado.reintentos}
            reintentos={estado.reintentos}
            alReintentar={() => reintentar(estado.reintentos)}
          />
        </>
      );
    case "recuperar":
      return (
        <>
          {probando && <Probando />}
          <Recuperacion
            motivo={estado.motivo}
            reintentos={estado.reintentos}
            alReintentar={() => reintentar(estado.reintentos)}
            alListo={listo}
          />
        </>
      );
  }
}

/** Se ve mientras se vuelve a intentar abrir los datos. */
function Probando() {
  return (
    <p role="status" className={estilos.centro}>
      Probando de nuevo…
    </p>
  );
}
