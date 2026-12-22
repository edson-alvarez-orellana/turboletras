import { type ChangeEvent, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { Boton } from "../../diseno/Boton";
import { CuadroConfirmacion } from "../../diseno/CuadroConfirmacion";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import estilos from "../respaldo/Importar.module.css";
import { mensajeDeArchivo } from "../respaldo/mensajesImportar";
import { Listo, TarjetaPerfil } from "../respaldo/ResumenRespaldo";
import { mensajeDeEscritura, mensajeDeReinicio, textoDeMotivo } from "./mensajesRecuperacion";
import { useRecuperacion } from "./useRecuperacion";

/** Por qué se muestra la pantalla de recuperación. */
export type MotivoRecuperacion = "base_danada" | "version_desconocida";

/**
 * «No pudimos abrir tus datos»: reintentar, recuperar desde un respaldo o empezar de cero.
 * Las dos últimas borran la base, así que siempre piden confirmación antes.
 */
export function Recuperacion({
  motivo,
  reintentos,
  alReintentar,
  alListo,
}: {
  motivo: MotivoRecuperacion;
  reintentos: number;
  alReintentar: () => void;
  /** La base ya se puede usar: la app vuelve a sus pantallas normales. */
  alListo: () => void;
}) {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const { fijarActivo } = useDatos();
  const navegar = useNavigate();
  const { estado, elegirArchivo, recuperar, reintentarEscritura, empezarDeCero, volver } =
    useRecuperacion();
  const [confirmando, setConfirmando] = useState<"recuperar" | "cero" | null>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const nueva = motivo === "version_desconocida";

  if (estado.tipo === "listo") return <Listo resultado={estado.resultado} alContinuar={alListo} />;

  function alElegir(e: ChangeEvent<HTMLInputElement>) {
    const elegido = e.target.files?.[0];
    e.target.value = "";
    if (elegido) void elegirArchivo(elegido);
  }

  async function alEmpezarDeCero() {
    setConfirmando(null);
    if (await empezarDeCero()) {
      fijarActivo(null);
      alListo();
      navegar("/", { replace: true });
    }
  }

  const trabajando = estado.tipo === "trabajando" || estado.tipo === "revisando";

  return (
    <Pantalla>
      <Safy pose="pensando" tamano={110} />
      <h2 ref={titulo} tabIndex={-1}>
        No pudimos abrir tus datos
      </h2>

      {estado.tipo === "resumen" ? (
        <>
          <p>
            Esto contiene tu respaldo. Al recuperarlo, reemplaza los datos que no se pueden abrir.
          </p>
          {estado.informe.perfiles.map((item) => (
            <TarjetaPerfil
              key={item.registros.perfil.id}
              item={item}
              exportadoEn={estado.informe.exportado_en}
            />
          ))}
          <Boton onClick={() => setConfirmando("recuperar")}>Recuperar</Boton>
          <Boton variante="secundario" onClick={volver}>
            Volver
          </Boton>
        </>
      ) : estado.tipo === "no_escrito" ? (
        <>
          <p className={estilos.aviso} role="alert">
            {mensajeDeEscritura(estado.error)}
          </p>
          <Boton onClick={() => void reintentarEscritura()}>Reintentar</Boton>
          {/* La base ya está vacía y sana: se puede seguir sin perfiles. */}
          <Boton
            variante="secundario"
            onClick={() => {
              fijarActivo(null);
              alListo();
              navegar("/", { replace: true });
            }}
          >
            Empezar sin perfiles
          </Boton>
        </>
      ) : (
        <>
          <p role="alert">
            {reintentos > 0 && "Sigue sin abrirse. "}
            {textoDeMotivo(motivo)}
          </p>
          {estado.tipo === "archivo_malo" && (
            <p className={estilos.aviso} role="alert">
              {mensajeDeArchivo(estado.error)}
            </p>
          )}
          {estado.tipo === "no_reiniciada" && (
            <p className={estilos.aviso} role="alert">
              {mensajeDeReinicio(estado.error)}
            </p>
          )}
          {trabajando && (
            <p className={estilos.nota} role="status">
              {estado.tipo === "revisando" ? "Revisando el archivo…" : "Un momento…"}
            </p>
          )}
          <Boton
            onClick={() => {
              if (!trabajando) alReintentar();
            }}
            aria-disabled={trabajando}
          >
            Reintentar
          </Boton>
          <Boton
            variante="secundario"
            aria-disabled={trabajando}
            onClick={() => {
              if (!trabajando) archivo.current?.click();
            }}
          >
            Recuperar desde un respaldo
          </Boton>
          <input
            ref={archivo}
            type="file"
            accept=".json,application/json"
            hidden
            tabIndex={-1}
            aria-label="Elegir el archivo de respaldo"
            onChange={alElegir}
          />
          <Boton
            variante="secundario"
            aria-disabled={trabajando}
            onClick={() => {
              if (!trabajando) setConfirmando("cero");
            }}
          >
            Empezar de cero
          </Boton>
        </>
      )}

      {confirmando === "recuperar" && estado.tipo === "resumen" && (
        <CuadroConfirmacion
          titulo="¿Reemplazar tus datos?"
          textoConfirmar="Recuperar"
          alCancelar={() => setConfirmando(null)}
          alConfirmar={() => {
            setConfirmando(null);
            void recuperar(estado.informe);
          }}
        >
          <p>
            Los datos que no se pueden abrir se borran y se reemplazan por los de tu respaldo. No se
            puede deshacer.
          </p>
          {nueva && (
            <p className={estilos.aviso}>Se pierde lo que guardaste con la versión nueva.</p>
          )}
        </CuadroConfirmacion>
      )}
      {confirmando === "cero" && (
        <CuadroConfirmacion
          titulo="¿Empezar de cero?"
          textoConfirmar="Borrar todo"
          alCancelar={() => setConfirmando(null)}
          alConfirmar={() => void alEmpezarDeCero()}
        >
          <p>
            Se borran todos los perfiles de este dispositivo y no se puede deshacer. Si tienes un
            respaldo, mejor usa «Recuperar desde un respaldo».
          </p>
          {nueva && (
            <p className={estilos.aviso}>Se pierde lo que guardaste con la versión nueva.</p>
          )}
        </CuadroConfirmacion>
      )}
    </Pantalla>
  );
}
