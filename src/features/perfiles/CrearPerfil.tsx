import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import { Boton, EnlaceBoton } from "../../diseno/Boton";
import { CampoTexto } from "../../diseno/CampoTexto";
import { Pantalla } from "../../diseno/Pantalla";
import { Nota } from "../../diseno/Tarjeta";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { validarApodo } from "./apodo";
import { AVATARES, guardarReciente } from "./avatares";
import estilos from "./Perfiles.module.css";
import { SelectorAvatar, VistaPreviaAvatar } from "./SelectorAvatar";

export function CrearPerfil() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const navegar = useNavigate();
  const [avatarId, setAvatarId] = useState<string>(AVATARES[0]?.id ?? "zorro");
  const [texto, setTexto] = useState("");
  const resultado = validarApodo(texto);

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!resultado.valido) return;
    guardarReciente({ apodo: resultado.apodo, avatarId });
    navegar("/creado");
  }

  return (
    <Pantalla>
      <EnlaceBoton to="/" variante="volver">
        ← Volver
      </EnlaceBoton>
      <h2 ref={titulo} tabIndex={-1}>
        Crea tu perfil
      </h2>
      <form onSubmit={enviar} noValidate>
        <VistaPreviaAvatar id={avatarId} />
        <SelectorAvatar valor={avatarId} alCambiar={setAvatarId} />
        <CampoTexto
          id="apodo"
          etiqueta="Tu apodo"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={20}
          autoComplete="off"
          placeholder="Por ejemplo: Mateo"
          aria-describedby="apodo-ayuda apodo-estado"
        />
        <p className={estilos.ayuda} id="apodo-ayuda">
          Usa un apodo, no tu nombre completo.
        </p>
        <p
          className={
            resultado.valido || !resultado.mensaje
              ? estilos.estado
              : `${estilos.estado} ${estilos.malo}`
          }
          id="apodo-estado"
          role="status"
          aria-live="polite"
        >
          {resultado.mensaje}
        </p>
        <Boton type="submit" disabled={!resultado.valido}>
          Listo
        </Boton>
      </form>
      <Nota centrada>
        Sin correo, sin contraseña y sin edad. Tu perfil vive solo en este dispositivo.
      </Nota>
    </Pantalla>
  );
}
