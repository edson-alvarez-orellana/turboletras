import { Navigate, useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { Boton, EnlaceBoton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { BorrarPerfil } from "../perfiles/BorrarPerfil";
import estilos from "../perfiles/Perfiles.module.css";
import { VistaPreviaAvatar } from "../perfiles/SelectorAvatar";
import { ConNavegacion } from "../ruta/Navegacion";

/** Pestaña Perfil (Bolt 017): lo que antes estaba en inicio. Logros y ajustes llegan en el lote C. */
export function PantallaPerfil() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const { activo, repositorio, temporal } = useDatos();
  const navegar = useNavigate();
  // Sin perfil activo (recarga, enlace guardado o «atrás» tras borrar), la entrada decide a dónde ir.
  if (!activo) return <Navigate to="/" replace />;

  async function cambiarDePerfil() {
    const r = await repositorio.listarPerfiles();
    // Con un solo perfil no hay a quién elegir: se pasa a crear otro.
    navegar(r.ok && r.valor.length < 2 ? "/crear" : "/elegir");
  }

  return (
    <ConNavegacion>
      <Pantalla>
        <Safy pose="saludo" tamano={150} />
        <h2 ref={titulo} tabIndex={-1}>
          Tu perfil
        </h2>
        <div className={estilos.perfil}>
          <div>
            <VistaPreviaAvatar id={activo.avatar} testid="avatar-inicio" pequeno />
          </div>
          <div>
            {/* El apodo se escribe como texto: React nunca lo interpreta como HTML. */}
            <b>{activo.apodo}</b>
            <small>
              {temporal
                ? "Modo sin guardar: guarda un respaldo"
                : "Perfil guardado en este dispositivo"}
            </small>
          </div>
        </div>
        <EnlaceBoton to="/lector-prueba" variante="secundario">
          Probar el lector (vista previa)
        </EnlaceBoton>
        <Boton variante="secundario" onClick={() => void cambiarDePerfil()}>
          Cambiar de perfil
        </Boton>
        <EnlaceBoton to="/respaldo" variante="secundario">
          Guardar un respaldo
        </EnlaceBoton>
        <BorrarPerfil perfil={activo} />
      </Pantalla>
    </ConNavegacion>
  );
}
