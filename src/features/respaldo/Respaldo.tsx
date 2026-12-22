import { useState } from "react";
import { Navigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { Boton, EnlaceBoton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { nombreArchivo } from "../../respaldo/nombre";
import { textoUltimoRespaldo } from "../../respaldo/ultimo";
import { ErrorDatos } from "../perfiles/ErrorDatos";
import { mensajeDeError } from "../perfiles/mensajes";
import { useListaPerfiles } from "../perfiles/useListaPerfiles";
import { mensajeDeRespaldo } from "./mensajes";
import estilos from "./Respaldo.module.css";
import { useGuardarRespaldo } from "./useGuardarRespaldo";

/** Pantalla Respaldo: guarda un archivo con el progreso de este perfil o de todos. */
export function Respaldo() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const { activo } = useDatos();
  const { estado: lista, recargar } = useListaPerfiles();
  const { estado, guardar, reiniciar, guardando } = useGuardarRespaldo();
  const [quien, setQuien] = useState<"este" | "todos">("este");
  // Marcas anotadas en esta visita, para mostrarlas sin volver a leer la lista.
  const [marcas, setMarcas] = useState<Record<string, string>>({});

  // Sin perfil activo (recarga o enlace guardado), la entrada decide a dónde ir.
  if (!activo) return <Navigate to="/" replace />;
  if (lista.tipo === "error") return <ErrorDatos alReintentar={recargar} />;

  const perfiles = lista.tipo === "listo" ? lista.perfiles : [];
  const actual = perfiles.find((p) => p.id === activo.id) ?? activo;
  const ultimo = marcas[activo.id] ?? actual.ultimo_respaldo;
  const nombre = nombreArchivo(quien === "todos" ? "todos" : activo.apodo, new Date());
  const cuantos = Math.max(perfiles.length, 1);

  async function alGuardar() {
    // Con «Todos…» hay que esperar a la lista: sin ella no se sabe qué perfiles incluir.
    if (guardando || !activo || lista.tipo !== "listo") return;
    const ids = quien === "todos" ? perfiles.map((p) => p.id) : [activo.id];
    const r = await guardar(ids, nombre);
    if (r?.estado === "guardado" && r.marcado) {
      const cuando = r.cuando;
      setMarcas((m) => ({ ...m, ...Object.fromEntries(ids.map((id) => [id, cuando])) }));
    }
  }

  return (
    <Pantalla>
      <EnlaceBoton to="/inicio" variante="volver">
        ← Volver
      </EnlaceBoton>
      <h2 ref={titulo} tabIndex={-1}>
        Respaldo
      </h2>
      <p>
        Un archivo con tu progreso, para recuperarlo si cambias de celular o se borran los datos del
        navegador.
      </p>
      <div className={estilos.tarjeta}>
        <h3>Último respaldo</h3>
        <div className={estilos.ultimo}>{textoUltimoRespaldo(ultimo, new Date())}</div>
      </div>
      <div className={estilos.tarjeta}>
        <h3>Qué contiene el archivo</h3>
        <ul>
          <li>Tu apodo y tu avatar.</li>
          <li>Tu progreso y tus ajustes.</li>
          <li>Tus lecturas y tus respuestas.</li>
          <li>Tus medallas.</li>
        </ul>
        <p className={estilos.nota}>
          No lleva correo ni nombre real. <b>La app no lo envía a ningún lado:</b> lo guardas tú
          donde quieras. Quien tenga el archivo podrá ver tu apodo y tu historial de lectura.
        </p>
      </div>
      <fieldset className={estilos.grupo}>
        <legend>¿De quién es el respaldo?</legend>
        <label className={estilos.opcion}>
          <input
            type="radio"
            name="quien"
            checked={quien === "este"}
            onChange={() => {
              setQuien("este");
              reiniciar();
            }}
          />
          <span>
            {/* El apodo se escribe como texto: React nunca lo interpreta como HTML. */}
            <b>Solo este perfil ({activo.apodo})</b>
            <small>El perfil que tienes abierto.</small>
          </span>
        </label>
        <label className={estilos.opcion}>
          <input
            type="radio"
            name="quien"
            checked={quien === "todos"}
            onChange={() => {
              setQuien("todos");
              reiniciar();
            }}
          />
          <span>
            <b>Todos los perfiles de este equipo ({cuantos})</b>
            <small>Útil si cambias de equipo.</small>
          </span>
        </label>
      </fieldset>
      <p className={estilos.nota}>Nombre del archivo:</p>
      <code className={estilos.nombre}>{nombre}</code>
      {estado.tipo === "error" && (
        <p className={estilos.error} role="alert">
          {mensajeDeRespaldo(estado.error)}
        </p>
      )}
      {estado.tipo === "guardado" && (
        <p className={estilos.ok} role="status">
          Respaldo guardado
          {!estado.marcado &&
            (estado.errorMarca === "cuota_llena"
              ? `. ${mensajeDeError("cuota_llena")}`
              : ". No pudimos anotar la fecha, pero el archivo ya está guardado.")}
        </p>
      )}
      <Boton onClick={() => void alGuardar()} aria-disabled={guardando || lista.tipo !== "listo"}>
        {estado.tipo === "error" ? "Reintentar" : "Guardar respaldo"}
      </Boton>
      <EnlaceBoton to="/importar" variante="secundario">
        Importar un respaldo
      </EnlaceBoton>
    </Pantalla>
  );
}
