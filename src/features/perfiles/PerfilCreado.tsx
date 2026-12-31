import { Navigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { EnlaceBoton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { Nota } from "../../diseno/Tarjeta";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { BorrarPerfil } from "./BorrarPerfil";
import estilos from "./Perfiles.module.css";
import { VistaPreviaAvatar } from "./SelectorAvatar";

export function PerfilCreado() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const { activo, temporal } = useDatos();
  // Sin perfil activo (recarga o «atrás» tras borrar) no hay nada que mostrar: se vuelve a la entrada.
  if (!activo) return <Navigate to="/" replace />;
  return (
    <Pantalla>
      <Safy pose="celebrando" tamano={170} />
      <h2 ref={titulo} tabIndex={-1}>
        ¡Perfil creado!
      </h2>
      <div className={estilos.perfil}>
        <div>
          <VistaPreviaAvatar id={activo.avatar} testid="avatar-creado" pequeno />
        </div>
        <div>
          {/* El apodo se escribe como texto: React nunca lo interpreta como HTML. */}
          <b>{activo.apodo}</b>
          <small>Perfil nuevo</small>
        </div>
      </div>
      <Nota>
        {temporal
          ? "Este navegador no guarda: tu perfil se pierde al cerrar la pestaña, salvo que guardes un respaldo."
          : "Tu perfil quedó guardado en este dispositivo."}
      </Nota>
      <EnlaceBoton to="/leccion/u0-l1">Ir al punto de partida</EnlaceBoton>
      <EnlaceBoton to="/inicio" variante="enlace">
        Más tarde
      </EnlaceBoton>
      <BorrarPerfil perfil={activo} />
    </Pantalla>
  );
}
