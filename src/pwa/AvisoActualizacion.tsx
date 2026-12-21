import { useRegisterSW } from "virtual:pwa-register/react";
import estilos from "./AvisoActualizacion.module.css";

/**
 * Avisa cuando hay una versión nueva de la app y deja que la persona decida cuándo actualizar.
 * Nunca recarga por su cuenta. Si el Service Worker no se puede registrar, la app sigue funcionando.
 */
export function AvisoActualizacion() {
  const {
    needRefresh: [hayVersionNueva],
    updateServiceWorker,
  } = useRegisterSW({ onRegisterError: () => {} });

  if (!hayVersionNueva) return null;
  return (
    <div className={estilos.aviso} role="status">
      <p className={estilos.texto}>Hay una versión nueva.</p>
      <button type="button" className={estilos.boton} onClick={() => updateServiceWorker(true)}>
        Actualizar
      </button>
    </div>
  );
}
