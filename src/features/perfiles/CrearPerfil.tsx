import { type FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { type ErrorRepositorio, MAX_PERFILES } from "../../datos/contratos";
import { pedirAlmacenamientoPersistente } from "../../datos/persistencia";
import { Boton, EnlaceBoton } from "../../diseno/Boton";
import { CampoTexto } from "../../diseno/CampoTexto";
import { Pantalla } from "../../diseno/Pantalla";
import { Nota } from "../../diseno/Tarjeta";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { validarApodo } from "./apodo";
import { AVATARES } from "./avatares";
import { mensajeDeError } from "./mensajes";
import estilos from "./Perfiles.module.css";
import { SelectorAvatar, VistaPreviaAvatar } from "./SelectorAvatar";

function mensajeDeCreacion(error: ErrorRepositorio): string {
  if (error === "apodo_repetido") return "Ya hay un perfil con ese apodo en este dispositivo.";
  if (error === "limite_perfiles")
    return `Llegaste al máximo de ${MAX_PERFILES} perfiles en este dispositivo.`;
  return `No se pudo guardar tu perfil. ${mensajeDeError(error)}`;
}

// Los errores que se arreglan cambiando el apodo no ofrecen «Reintentar».
const SE_PUEDE_REINTENTAR = (e: ErrorRepositorio) =>
  e !== "apodo_repetido" && e !== "limite_perfiles";

export function CrearPerfil() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const navegar = useNavigate();
  const { repositorio, fijarActivo } = useDatos();
  const [avatarId, setAvatarId] = useState<string>(AVATARES[0]?.id ?? "zorro");
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<ErrorRepositorio | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [lleno, setLleno] = useState(false);
  const enCurso = useRef(false);
  const resultado = validarApodo(texto);

  useEffect(() => {
    let vigente = true;
    repositorio.listarPerfiles().then((r) => {
      if (vigente && r.ok) setLleno(r.valor.length >= MAX_PERFILES);
    });
    return () => {
      vigente = false;
    };
  }, [repositorio]);

  async function guardar() {
    if (!resultado.valido || enCurso.current || lleno) return;
    enCurso.current = true;
    setGuardando(true);
    setError(null);
    const r = await repositorio.crearPerfil({ apodo: resultado.apodo, avatar: avatarId });
    setGuardando(false);
    if (!r.ok) {
      enCurso.current = false;
      setError(r.error);
      if (r.error === "limite_perfiles") setLleno(true);
      return;
    }
    const todos = await repositorio.listarPerfiles();
    // Solo con el primer perfil se pide almacenamiento persistente (sin ningún aviso propio).
    if (todos.ok && todos.valor.length === 1) void pedirAlmacenamientoPersistente();
    fijarActivo(r.valor);
    navegar("/creado");
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    void guardar();
  }

  const mensaje = error ? mensajeDeCreacion(error) : resultado.mensaje;
  const malo = error !== null || (!resultado.valido && resultado.mensaje !== "");

  return (
    <Pantalla>
      <EnlaceBoton to="/" variante="volver">
        ← Volver
      </EnlaceBoton>
      <h2 ref={titulo} tabIndex={-1}>
        Crea tu perfil
      </h2>
      {lleno && (
        <p className={estilos.aviso}>
          Llegaste al máximo de {MAX_PERFILES} perfiles en este dispositivo. Para crear otro, borra
          uno que ya no uses (el enlace «Borrar este perfil» está en su pantalla de inicio).
        </p>
      )}
      <form onSubmit={enviar} noValidate>
        <VistaPreviaAvatar id={avatarId} />
        <SelectorAvatar valor={avatarId} alCambiar={setAvatarId} />
        <CampoTexto
          id="apodo"
          etiqueta="Tu apodo"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setError(null);
          }}
          maxLength={20}
          autoComplete="off"
          placeholder="Por ejemplo: Mateo"
          aria-describedby="apodo-ayuda apodo-estado"
        />
        <p className={estilos.ayuda} id="apodo-ayuda">
          Usa un apodo, no tu nombre completo.
        </p>
        <p
          className={malo ? `${estilos.estado} ${estilos.malo}` : estilos.estado}
          id="apodo-estado"
          role="status"
          aria-live="polite"
        >
          {mensaje}
        </p>
        {error && SE_PUEDE_REINTENTAR(error) && (
          <Boton variante="secundario" onClick={() => void guardar()} disabled={guardando}>
            Reintentar
          </Boton>
        )}
        <Boton type="submit" disabled={!resultado.valido || guardando || lleno}>
          Listo
        </Boton>
      </form>
      <Nota centrada>
        Sin correo, sin contraseña y sin edad. Tu perfil vive solo en este dispositivo.
      </Nota>
    </Pantalla>
  );
}
