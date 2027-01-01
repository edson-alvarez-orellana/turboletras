import type { ReactNode } from "react";
import { NavLink } from "react-router";
import estilos from "./Navegacion.module.css";

/**
 * Pantallas con la barra principal (Ruta, Logros y Perfil). En móvil y tablet va abajo, fija; en
 * escritorio, como menú a la izquierda (diseno-ui.md, 5.8).
 */
export function ConNavegacion({ children }: { children: ReactNode }) {
  return (
    <div className={estilos.marco}>
      <nav aria-label="Principal" className={estilos.barra}>
        <NavLink to="/inicio" className={estilos.enlace}>
          <span aria-hidden="true">🏠</span>
          Ruta
        </NavLink>
        <NavLink to="/logros" className={estilos.enlace}>
          <span aria-hidden="true">🏅</span>
          Logros
        </NavLink>
        <NavLink to="/perfil" className={estilos.enlace}>
          <span aria-hidden="true">👤</span>
          Perfil
        </NavLink>
      </nav>
      <div>{children}</div>
    </div>
  );
}
