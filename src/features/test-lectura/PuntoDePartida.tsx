import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { TEST_INICIAL } from "../../contenido/textos";
import type { Sesion } from "../../datos/contratos";
import { Boton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { formatoTiempo } from "../../motor/medidas";
import estilosE from "../lector/Evaluacion.module.css";

/**
 * El test ya hecho (Bolt 018, decisión 4): no se repite; se muestra lo guardado. Si la lección
 * figura hecha pero no hay sesión (por ejemplo, de un respaldo viejo), se ve sin números.
 */
/** Una sesión importada de un respaldo puede venir incompleta: sin estos datos no se muestran números. */
function esCompleta(s: Sesion): boolean {
  const numero = (v: unknown) => typeof v === "number" && Number.isFinite(v);
  const nulo = (v: unknown) => v === null || numero(v);
  return (
    numero(s.comprension_pct) &&
    numero(s.tiempo_ms) &&
    nulo(s.ppm) &&
    nulo(s.ppm_efectiva) &&
    typeof s.creado_en === "string" &&
    !Number.isNaN(Date.parse(s.creado_en))
  );
}

export function PuntoDePartida() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const { activo, repositorio } = useDatos();
  const navegar = useNavigate();
  const [s, setS] = useState<Sesion | null | undefined>(undefined);
  useEffect(() => {
    if (!activo) return;
    let vigente = true;
    void repositorio.obtenerPuntoDePartida(activo.id).then((r) => {
      if (vigente) setS(r.ok && r.valor && esCompleta(r.valor) ? r.valor : null);
    });
    return () => {
      vigente = false;
    };
  }, [activo, repositorio]);
  const preguntas = TEST_INICIAL.preguntas.length;
  const aciertos = s ? Math.round((s.comprension_pct / 100) * preguntas) : 0;
  return (
    <Pantalla>
      <h2 ref={titulo} tabIndex={-1}>
        Tu punto de partida
      </h2>
      {s && (
        <>
          <p>
            {new Date(s.creado_en).toLocaleDateString("es", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
          <dl className={estilosE.cifras}>
            <div>
              <dt>Comprensión</dt>
              <dd>
                {aciertos} de {preguntas}
              </dd>
            </div>
            {s.ppm_efectiva !== null && (
              <div>
                <dt>PPM efectiva</dt>
                <dd>{Math.round(s.ppm_efectiva)}</dd>
              </div>
            )}
          </dl>
          <ul>
            {s.ppm !== null && <li>Velocidad {Math.round(s.ppm)} PPM</li>}
            <li>Tiempo {formatoTiempo(s.tiempo_ms)}</li>
          </ul>
          {!s.fiable && (
            <p className={estilosE.nota}>
              Leíste muy rápido para lo que recordaste. Prueba un poco más despacio.
            </p>
          )}
        </>
      )}
      {s === null && <p>Ya hiciste este test.</p>}
      <Boton onClick={() => navegar("/inicio")}>Volver a la ruta</Boton>
    </Pantalla>
  );
}
