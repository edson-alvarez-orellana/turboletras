import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import type {
  DecisionImportar,
  PerfilDelArchivo,
  ResultadoImportacion,
} from "../../datos/contratos";
import { Boton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { VistaPreviaAvatar } from "../perfiles/SelectorAvatar";
import estilos from "./Importar.module.css";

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

export function TarjetaPerfil({
  item,
  exportadoEn,
  decision,
  alDecidir,
}: {
  item: PerfilDelArchivo;
  exportadoEn: string;
  /** Sin decisión (recuperación) la tarjeta solo muestra el resumen. */
  decision?: DecisionImportar;
  alDecidir?: (d: DecisionImportar) => void;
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
      {!alDecidir ? null : item.choca ? (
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

export function Listo({
  resultado,
  alContinuar,
}: {
  resultado: ResultadoImportacion;
  /** Se llama antes de ir a la entrada (la recuperación avisa que la base ya se puede usar). */
  alContinuar?: () => void;
}) {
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
          alContinuar?.();
          navegar("/", { replace: true });
        }}
      >
        Continuar
      </Boton>
    </Pantalla>
  );
}
