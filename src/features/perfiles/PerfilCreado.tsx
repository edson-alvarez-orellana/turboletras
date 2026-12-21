import { Navigate } from "react-router";
import { EnlaceBoton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { Nota } from "../../diseno/Tarjeta";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { leerReciente } from "./avatares";
import estilos from "./Perfiles.module.css";
import { VistaPreviaAvatar } from "./SelectorAvatar";

export function PerfilCreado() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const perfil = leerReciente();
  if (!perfil) return <Navigate to="/" replace />;
  return (
    <Pantalla>
      <Safy pose="celebrando" tamano={170} />
      <h2 ref={titulo} tabIndex={-1}>
        ¡Perfil creado!
      </h2>
      <div className={estilos.perfil}>
        <div>
          <VistaPreviaAvatar id={perfil.avatarId} testid="avatar-creado" pequeno />
        </div>
        <div>
          {/* El apodo se escribe como texto: React nunca lo interpreta como HTML. */}
          <b>{perfil.apodo}</b>
          <small>Perfil nuevo</small>
        </div>
      </div>
      <Nota>Por ahora tu perfil no se guarda: el guardado llega en un próximo paso.</Nota>
      <EnlaceBoton to="/" variante="enlace">
        Volver al inicio
      </EnlaceBoton>
    </Pantalla>
  );
}
