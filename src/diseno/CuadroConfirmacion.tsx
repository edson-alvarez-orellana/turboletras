import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef } from "react";
import { Boton } from "./Boton";
import estilos from "./CuadroConfirmacion.module.css";

/**
 * Cuadro de confirmación (alertdialog): foco inicial en Cancelar, foco atrapado, Escape y tocar
 * fuera cancelan, y al cerrarse el foco vuelve a quien lo abrió. Para acciones que no se pueden
 * deshacer.
 */
export function CuadroConfirmacion({
  titulo,
  children,
  textoConfirmar,
  alConfirmar,
  alCancelar,
  textoCancelar = "Cancelar",
}: {
  textoCancelar?: string;
  titulo: string;
  children: ReactNode;
  textoConfirmar: string;
  alConfirmar: () => void;
  alCancelar: () => void;
}) {
  const idTitulo = useId();
  const idTexto = useId();
  const cuadro = useRef<HTMLDivElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Al cerrarse, el foco vuelve a quien abrió el cuadro (si sigue en la pantalla).
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelar.current?.focus();
    return () => {
      if (previo?.isConnected) previo.focus();
    };
  }, []);

  function alTeclear(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      alCancelar();
      return;
    }
    if (e.key !== "Tab") return;
    const botones = [...(cuadro.current?.querySelectorAll<HTMLElement>("button") ?? [])];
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
    // biome-ignore lint/a11y/noStaticElementInteractions: el fondo solo cancela con un toque; el teclado usa Escape y Cancelar
    <div
      className={estilos.fondo}
      onClick={(e) => {
        if (e.target === e.currentTarget) alCancelar();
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
          {titulo}
        </h2>
        <div id={idTexto}>{children}</div>
        <Boton ref={cancelar} onClick={alCancelar}>
          {textoCancelar}
        </Boton>
        <Boton variante="secundario" onClick={alConfirmar}>
          {textoConfirmar}
        </Boton>
      </div>
    </div>
  );
}
