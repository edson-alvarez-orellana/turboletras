import type { CSSProperties } from "react";
import type { PuntoEvolucion } from "../../curso/evolucion";
import estilos from "./Perfil.module.css";

export const MENSAJE_SIN_LECTURAS =
  "Aún no hay lecturas. Empieza con tu próxima lección y aquí verás cómo avanzas.";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
/** «AAAA-MM-DD» → «2 ene». */
function fechaCorta(dia: string): string {
  const [, m, d] = dia.split("-").map(Number);
  return `${d} ${MESES[(m ?? 1) - 1]}`;
}

/**
 * «Tu evolución» (Bolt 026): una barra por lectura con la PPM efectiva arriba y la comprensión
 * debajo (la velocidad nunca va sola), y la misma información en una tabla.
 */
export function Evolucion({ puntos }: { puntos: PuntoEvolucion[] }) {
  if (puntos.length === 0) return <p className={estilos.nota}>{MENSAJE_SIN_LECTURAS}</p>;
  const maximo = Math.max(1, ...puntos.map((p) => p.ppm_efectiva));
  const etiqueta = `Gráfico de barras con ${
    puntos.length === 1 ? "tu última lectura" : `tus últimas ${puntos.length} lecturas`
  }: PPM efectiva y comprensión. Los datos están en la tabla de abajo.`;
  return (
    <>
      <div className={estilos.grafico} role="img" aria-label={etiqueta}>
        {puntos.map((p) => (
          <div key={p.sesion_id} className={estilos.columna} data-testid="evolucion-columna">
            <div className={estilos.zona}>
              <span className={estilos.valor}>{p.ppm_efectiva}</span>
              <i
                className={estilos.barra}
                data-testid="evolucion-barra"
                // El alto es proporcional a la PPM efectiva (CSS: --r × alto máximo).
                style={{ "--r": p.ppm_efectiva / maximo } as CSSProperties}
              />
            </div>{" "}
            <span className={estilos.pct}>{p.comprension_pct} %</span>
            {p.es_punto_de_partida && (
              <span className={estilos.partida} aria-hidden="true" title="Punto de partida">
                ⚑
              </span>
            )}
          </div>
        ))}
      </div>
      <p className={estilos.nota}>
        Altura: <b>PPM efectiva</b> (velocidad × comprensión). Abajo: tu comprensión en cada
        lectura.{puntos.some((p) => p.es_punto_de_partida) && " ⚑: tu punto de partida."}
      </p>
      <details className={estilos.detalles}>
        <summary>Ver los datos en una tabla</summary>
        <table className={estilos.tabla}>
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              <th scope="col">Comprensión</th>
              <th scope="col">PPM efectiva</th>
            </tr>
          </thead>
          <tbody>
            {puntos.map((p) => (
              <tr key={p.sesion_id}>
                <td>
                  {fechaCorta(p.dia)}
                  {p.es_punto_de_partida && " (punto de partida)"}
                </td>
                <td>{p.comprension_pct} %</td>
                <td>{p.ppm_efectiva}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
