import { type ChangeEvent, useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import {
  type DecisionImportar,
  MAX_PERFILES,
  type PerfilDelArchivo,
  type ResultadoImportacion,
} from "../../datos/contratos";
import { Boton, EnlaceBoton } from "../../diseno/Boton";
import { CuadroConfirmacion } from "../../diseno/CuadroConfirmacion";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { VistaPreviaAvatar } from "../perfiles/SelectorAvatar";
import estilos from "./Importar.module.css";
import { mensajeDeArchivo, mensajeDeImportacion, mensajeDeRevision } from "./mensajesImportar";
import { useImportar } from "./useImportar";

const fechaCorta = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function fechaDe(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : fechaCorta.format(d);
}

const OPCIONES: { valor: DecisionImportar; nombre: string; detalle: string }[] = [
  {
    valor: "reemplazar",
    nombre: "Reemplazar",
    detalle: "El perfil de este equipo se cambia por el del archivo.",
  },
  {
    valor: "copia",
    nombre: "Guardar como copia",
    detalle: "Se crea un perfil nuevo y no se toca el que ya tienes.",
  },
  { valor: "omitir", nombre: "Omitir", detalle: "No importar este perfil." },
];

function TarjetaPerfil({
  item,
  exportadoEn,
  decision,
  alDecidir,
}: {
  item: PerfilDelArchivo;
  exportadoEn: string;
  decision: DecisionImportar;
  alDecidir: (d: DecisionImportar) => void;
}) {
  const { perfil } = item.registros;
  return (
    <div className={estilos.tarjeta} data-testid="resumen-perfil">
      <div className={estilos.cabeza}>
        <VistaPreviaAvatar id={perfil.avatar} testid="avatar-resumen" pequeno />
        {/* El apodo se escribe como texto: React nunca lo interpreta como HTML. */}
        <b>{perfil.apodo}</b>
      </div>
      <ul className={estilos.datos}>
        <li>Sesiones de lectura: {item.resumen.sesiones}</li>
        <li>XP: {item.resumen.xp}</li>
        <li>Medallas: {item.resumen.medallas}</li>
        <li>Guardado el {fechaDe(exportadoEn)}</li>
      </ul>
      {item.choca ? (
        <>
          <p className={estilos.choca}>
            Ya hay un perfil «{item.choca.perfil.apodo}» en este equipo.
          </p>
          <fieldset className={estilos.grupo}>
            <legend>¿Qué hacemos con él?</legend>
            {OPCIONES.map((o) => (
              <label key={o.valor} className={estilos.opcion}>
                <input
                  type="radio"
                  name={`decision-${perfil.id}`}
                  checked={decision === o.valor}
                  onChange={() => alDecidir(o.valor)}
                />
                <span>
                  <b>{o.nombre}</b>
                  <small>{o.detalle}</small>
                </span>
              </label>
            ))}
          </fieldset>
        </>
      ) : (
        <label className={estilos.opcion}>
          <input
            type="checkbox"
            checked={decision === "omitir"}
            onChange={(e) => alDecidir(e.target.checked ? "omitir" : "importar")}
          />
          <span>Omitir este perfil</span>
        </label>
      )}
    </div>
  );
}

const COMO: Record<ResultadoImportacion[number]["como"], string> = {
  nuevo: "perfil nuevo",
  reemplazado: "reemplazado",
  copia: "guardado como copia",
};

function Listo({ resultado }: { resultado: ResultadoImportacion }) {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const { fijarActivo } = useDatos();
  const navegar = useNavigate();
  return (
    <Pantalla>
      <Safy pose="saludo" tamano={130} />
      <h2 ref={titulo} tabIndex={-1}>
        ¡Listo!
      </h2>
      <p>Recuperamos tu progreso:</p>
      <ul>
        {resultado.map((r) => (
          <li key={r.apodo}>
            <b>{r.apodo}</b>: {COMO[r.como]}
          </li>
        ))}
      </ul>
      <Boton
        onClick={() => {
          // La entrada decide: con un perfil entra directo, con varios pregunta «¿Quién eres?».
          fijarActivo(null);
          navegar("/", { replace: true });
        }}
      >
        Continuar
      </Boton>
    </Pantalla>
  );
}

/** Pantalla «Importar respaldo»: revisa el archivo, muestra el resumen y aplica las decisiones. */
export function Importar() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const { estado, elegirArchivo, decidir, importar, reintentar } = useImportar();
  const [confirmando, setConfirmando] = useState(false);
  const botonImportar = useRef<HTMLButtonElement>(null);
  const idNoCaben = useId();

  if (estado.tipo === "listo") return <Listo resultado={estado.resultado} />;

  function alElegir(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    // Se limpia para que elegir el mismo archivo otra vez también se revise.
    e.target.value = "";
    if (archivo) void elegirArchivo(archivo);
  }

  const resumen = estado.tipo === "resumen" ? estado : null;
  const decisiones = resumen ? Object.entries(resumen.decisiones) : [];
  const entran = decisiones.filter(([, d]) => d !== "omitir").length;
  const reemplazados = resumen
    ? resumen.informe.perfiles.filter(
        (p) => p.choca && resumen.decisiones[p.registros.perfil.id] === "reemplazar",
      )
    : [];
  const quedan = resumen ? resumen.locales - reemplazados.length : 0;
  const libres = MAX_PERFILES - quedan;
  const noCaben = resumen !== null && quedan + entran > MAX_PERFILES;
  const bloqueado = !resumen || resumen.importando || entran === 0 || noCaben;

  function alImportar() {
    if (bloqueado) return;
    if (reemplazados.length > 0) setConfirmando(true);
    else void importar();
  }

  return (
    <Pantalla>
      <EnlaceBoton
        to="/"
        variante="volver"
        onClick={(e) => {
          // Se llega desde la Bienvenida, «¿Quién eres?» o Respaldo: se vuelve a donde se estaba.
          if (ubicacion.key !== "default") {
            e.preventDefault();
            navegar(-1);
          }
        }}
      >
        ← Volver
      </EnlaceBoton>
      <Safy pose="pensando" tamano={110} />
      <h2 ref={titulo} tabIndex={-1}>
        Importar respaldo
      </h2>
      <p>Recupera tu progreso desde el archivo que guardaste.</p>
      <label className={estilos.elegir}>
        {/* Mientras se importa no se puede elegir otro archivo: se perdería el «¡Listo!». */}
        <input
          type="file"
          accept=".json,application/json"
          onChange={alElegir}
          disabled={resumen?.importando === true}
        />
        <span>📄 Elegir el archivo de respaldo</span>
      </label>
      <p className={estilos.nota}>
        🔒 El archivo se revisa antes de usarlo. Si algo falla, no se cambia nada de tu progreso.
      </p>

      {estado.tipo === "revisando" && (
        <p className={estilos.nota} role="status">
          Revisando el archivo…
        </p>
      )}
      {estado.tipo === "archivo_malo" && (
        <p className={estilos.aviso} role="alert">
          {mensajeDeArchivo(estado.error)}
        </p>
      )}
      {estado.tipo === "fallo" && (
        <>
          <p className={estilos.aviso} role="alert">
            {estado.etapa === "revisar"
              ? mensajeDeRevision(estado.error)
              : mensajeDeImportacion(estado.error)}
          </p>
          <Boton variante="secundario" onClick={() => void reintentar()}>
            Reintentar
          </Boton>
        </>
      )}

      {resumen && (
        <>
          <h3>Esto contiene el archivo</h3>
          {resumen.informe.perfiles.map((item) => (
            <TarjetaPerfil
              key={item.registros.perfil.id}
              item={item}
              exportadoEn={resumen.informe.exportado_en}
              decision={resumen.decisiones[item.registros.perfil.id] ?? "omitir"}
              alDecidir={(d) => decidir(item.registros.perfil.id, d)}
            />
          ))}
          {noCaben && (
            <p className={estilos.aviso} id={idNoCaben} role="status">
              En este equipo caben {MAX_PERFILES} perfiles y ya hay {quedan}.{" "}
              {libres <= 0
                ? "No cabe ninguno más"
                : `Solo ${libres === 1 ? "cabe 1 más" : `caben ${libres} más`}`}
              : omite algún perfil para seguir.
            </p>
          )}
          <Boton
            ref={botonImportar}
            onClick={alImportar}
            aria-disabled={bloqueado}
            aria-describedby={noCaben ? idNoCaben : undefined}
          >
            Importar
          </Boton>
        </>
      )}

      {confirmando && resumen && (
        <CuadroConfirmacion
          titulo={
            reemplazados.length === 1
              ? `¿Reemplazar el perfil de ${reemplazados[0]?.choca?.perfil.apodo}?`
              : "¿Reemplazar estos perfiles?"
          }
          textoConfirmar="Reemplazar"
          alCancelar={() => {
            setConfirmando(false);
            botonImportar.current?.focus();
          }}
          alConfirmar={() => {
            setConfirmando(false);
            void importar();
          }}
        >
          <p>
            Se cambia el progreso de {reemplazados.map((p) => p.choca?.perfil.apodo).join(", ")} en
            este equipo por el del archivo. No se puede deshacer.
          </p>
          {reemplazados.some((p) => p.choca?.localMasReciente) && (
            <p className={estilos.aviso}>Tienes progreso más reciente que este archivo.</p>
          )}
        </CuadroConfirmacion>
      )}
    </Pantalla>
  );
}
