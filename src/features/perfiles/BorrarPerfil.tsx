import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import type { ErrorRepositorio, Perfil } from "../../datos/contratos";
import { Boton } from "../../diseno/Boton";
import estilos from "./BorrarPerfil.module.css";
import { mensajeDeError } from "./mensajes";

function Confirmacion({
  perfil,
  alCerrar,
  alBorrar,
  error,
  ocupado,
}: {
  perfil: Perfil;
  alCerrar: () => void;
  alBorrar: () => void;
  error: ErrorRepositorio | null;
  ocupado: boolean;
}) {
  const idTitulo = useId();
  const idTexto = useId();
  const cuadro = useRef<HTMLDivElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelar.current?.focus();
  }, []);

  function alTeclear(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      if (!ocupado) alCerrar();
      return;
    }
    if (e.key !== "Tab") return;
    const botones = [
      ...(cuadro.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? []),
    ];
    const primero = botones[0];
    const ultimo = botones[botones.length - 1];
    if (!primero || !ultimo) return;
    if (e.shiftKey && document.activeElement === primero) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero.focus();
    }
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: el fondo solo cierra con un toque; el teclado usa Escape y Cancelar
    <div
      className={estilos.fondo}
      onClick={(e) => {
        if (e.target === e.currentTarget && !ocupado) alCerrar();
      }}
      onKeyDown={alTeclear}
    >
      <div
        ref={cuadro}
        className={estilos.cuadro}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={idTexto}
      >
        <h2 id={idTitulo} className={estilos.titulo}>
          ¿Borrar el perfil de {perfil.apodo}?
        </h2>
        <p id={idTexto}>Se borra todo su progreso y no se puede deshacer.</p>
        {error && (
          <p className={estilos.error} role="alert">
            {mensajeDeError(error)}
          </p>
        )}
        {/* aria-disabled (y no disabled) para que el foco no se pierda mientras se borra. */}
        <Boton ref={cancelar} onClick={() => !ocupado && alCerrar()} aria-disabled={ocupado}>
          Cancelar
        </Boton>
        <Boton variante="secundario" onClick={() => !ocupado && alBorrar()} aria-disabled={ocupado}>
          {error ? "Reintentar" : "Borrar"}
        </Boton>
      </div>
    </div>
  );
}

/** El enlace «Borrar este perfil» y su cuadro de confirmación (igual para todos los perfiles). */
export function BorrarPerfil({ perfil }: { perfil: Perfil }) {
  const { repositorio, fijarActivo } = useDatos();
  const navegar = useNavigate();
  const abridor = useRef<HTMLButtonElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<ErrorRepositorio | null>(null);

  function cerrar() {
    setAbierto(false);
    setError(null);
    // El foco vuelve a quien abrió el cuadro, una vez que el cuadro ya no está.
    queueMicrotask(() => abridor.current?.focus());
  }

  async function borrar() {
    if (ocupado) return;
    setOcupado(true);
    const r = await repositorio.borrarPerfil(perfil.id);
    setOcupado(false);
    // Si ya no existía (se borró desde otra pestaña), el resultado es el mismo: ya no está.
    if (r.ok || r.error === "perfil_inexistente") {
      fijarActivo(null);
      navegar("/", { replace: true });
    } else {
      setError(r.error);
    }
  }

  return (
    <>
      <Boton ref={abridor} variante="enlace" onClick={() => setAbierto(true)}>
        Borrar este perfil
      </Boton>
      {abierto && (
        <Confirmacion
          perfil={perfil}
          alCerrar={cerrar}
          alBorrar={borrar}
          error={error}
          ocupado={ocupado}
        />
      )}
    </>
  );
}
