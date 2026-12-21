import type { ReactNode } from "react";
import estilos from "./Pantalla.module.css";

/** Columna central de hasta 480 px donde viven todas las pantallas. */
export function Pantalla({ children }: { children: ReactNode }) {
  return <main className={estilos.columna}>{children}</main>;
}
