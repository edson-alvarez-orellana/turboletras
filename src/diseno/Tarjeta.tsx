import type { ReactNode } from "react";
import estilos from "./Tarjeta.module.css";

export function Tarjeta({ children }: { children: ReactNode }) {
  return <div className={estilos.tarjeta}>{children}</div>;
}

export function Nota({ children, centrada = false }: { children: ReactNode; centrada?: boolean }) {
  return (
    <p className={centrada ? `${estilos.nota} ${estilos.centro}` : estilos.nota}>{children}</p>
  );
}
