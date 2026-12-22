import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import type { Perfil } from "../../datos/contratos";
import { EnlaceBoton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { ErrorDatos } from "./ErrorDatos";
import estilos from "./Perfiles.module.css";
import { VistaPreviaAvatar } from "./SelectorAvatar";
import { useListaPerfiles } from "./useListaPerfiles";

function ListaPerfiles({ perfiles }: { perfiles: Perfil[] }) {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const { fijarActivo, repositorio } = useDatos();
  const navegar = useNavigate();
  return (
    <Pantalla>
      <h2 ref={titulo} tabIndex={-1}>
        ¿Quién eres?
      </h2>
      <ul className={estilos.lista}>
        {perfiles.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className={estilos.tarjetaPerfil}
              onClick={async () => {
                // Otra pestaña pudo borrar este perfil: si ya no está, se vuelve a decidir desde cero.
                const r = await repositorio.obtenerPerfil(p.id);
                if (r.ok && r.valor) {
                  fijarActivo(r.valor);
                  navegar("/inicio");
                } else {
                  navegar("/", { replace: true });
                }
              }}
            >
              <span className={estilos.avatarChico}>
                <VistaPreviaAvatar id={p.avatar} testid="avatar-tarjeta" pequeno />
              </span>
              {/* El apodo se escribe como texto: React nunca lo interpreta como HTML. */}
              <b>{p.apodo}</b>
            </button>
          </li>
        ))}
      </ul>
      <EnlaceBoton to="/crear" variante="secundario">
        + Nuevo perfil
      </EnlaceBoton>
      <EnlaceBoton to="/importar" variante="enlace">
        Ya tengo un respaldo
      </EnlaceBoton>
    </Pantalla>
  );
}

function SinPerfiles() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  return (
    <Pantalla>
      <EnlaceBoton to="/" variante="volver">
        ← Volver
      </EnlaceBoton>
      <Safy pose="pensando" tamano={120} />
      <h2 ref={titulo} tabIndex={-1}>
        Aquí todavía no hay perfiles
      </h2>
      <p className={estilos.centro}>Los perfiles se guardan solo en este dispositivo.</p>
      <EnlaceBoton to="/crear">Crear un perfil</EnlaceBoton>
      <EnlaceBoton to="/importar" variante="secundario">
        Ya tengo un respaldo
      </EnlaceBoton>
    </Pantalla>
  );
}

/** «¿Quién eres?»: una tarjeta por perfil guardado en este dispositivo. */
export function Elegir() {
  const { estado, recargar } = useListaPerfiles();
  if (estado.tipo === "error") return <ErrorDatos alReintentar={recargar} />;
  if (estado.tipo === "cargando") return null;
  return estado.perfiles.length === 0 ? (
    <SinPerfiles />
  ) : (
    <ListaPerfiles perfiles={estado.perfiles} />
  );
}
