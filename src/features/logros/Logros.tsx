import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { MEDALLAS, type MedallaId } from "../../contenido/medallas";
import { Pantalla } from "../../diseno/Pantalla";
import { Nota } from "../../diseno/Tarjeta";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { ConNavegacion } from "../ruta/Navegacion";
import estilos from "./Logros.module.css";

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
const MESES_CORTOS = MESES.map((m) => m.slice(0, 3));

/** La fecha local de una medalla: largo para el lector de pantalla, corto a la vista. */
function fechas(iso: string): { larga: string; corta: string } | null {
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return null;
  return {
    larga: `${f.getDate()} de ${MESES[f.getMonth()]}`,
    corta: `${f.getDate()} ${MESES_CORTOS[f.getMonth()]}`,
  };
}

/**
 * Pestaña Logros (Bolt 025, maqueta del Bolt 005): las 8 medallas, las ganadas a color con su
 * fecha y las demás en gris con cómo conseguirlas. Al abrir da, sin celebrar, las que el
 * historial ya cumple.
 */
export function Logros() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const { activo, repositorio } = useDatos();
  const [ganadas, setGanadas] = useState<Map<MedallaId, string> | null>(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    if (!activo) return;
    let vigente = true;
    void (async () => {
      await repositorio.revisarMedallas(activo.id);
      const r = await repositorio.obtenerMedallas(activo.id);
      if (!vigente) return;
      if (r.ok) setGanadas(new Map(r.valor.map((m) => [m.medalla_id, m.obtenida_en])));
      else setFallo(true);
    })();
    return () => {
      vigente = false;
    };
  }, [activo, repositorio]);

  if (!activo) return <Navigate to="/" replace />;

  return (
    <ConNavegacion>
      <Pantalla>
        <h2 ref={titulo} tabIndex={-1}>
          Logros
        </h2>
        {fallo && (
          <div role="alert">
            <Nota>No pudimos leer tus medallas. Tus datos no se tocaron: intenta más tarde.</Nota>
          </div>
        )}
        {ganadas && (
          <>
            <p>
              {ganadas.size} de {MEDALLAS.length} medallas
            </p>
            {/* biome-ignore lint/a11y/noRedundantRoles: Safari quita el rol de lista a una lista sin viñetas */}
            <ul role="list" className={estilos.medallas}>
              {MEDALLAS.map((m) => {
                const cuando = ganadas.get(m.id);
                const f = cuando !== undefined ? fechas(cuando) : null;
                const ganada = cuando !== undefined;
                const nombre = ganada
                  ? `${m.nombre}, ganada${f ? ` el ${f.larga}` : ""}`
                  : `${m.nombre}, aún no: ${m.condicion}`;
                return (
                  <li
                    key={m.id}
                    aria-label={nombre}
                    data-ganada={ganada ? "true" : "false"}
                    className={`${estilos.medalla} ${ganada ? "" : estilos.no}`}
                  >
                    <span aria-hidden="true" data-testid="icono-medalla" className={estilos.icono}>
                      {m.icono}
                    </span>
                    {/* El texto queda a la vista de los lectores de pantalla: algunos ignoran el
                        aria-label de un elemento que no es interactivo. */}
                    <b>{m.nombre}</b>
                    <small>{m.condicion}</small>
                    <span className={estilos.estado}>
                      {ganada ? `✓ Ganada${f ? ` el ${f.corta}` : ""}` : "Aún no"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Pantalla>
    </ConNavegacion>
  );
}
