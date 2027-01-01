import { type ReactNode, useEffect, useRef } from "react";
import { Boton, EnlaceBoton } from "../../diseno/Boton";
import { formatoTiempo } from "../../motor/medidas";
import { notaNoFiable, type ResultadoLectura } from "../../motor/resultado";
import estilos from "./Evaluacion.module.css";

/**
 * Resultados de la lectura (diseno-ui.md, 5.7). La velocidad nunca aparece sin la comprensión al
 * lado; en automático no hay velocidad medida, solo la configurada (plan-tecnico.md, 6.1). Las
 * lecciones (Bolt 020) cambian el título, suman líneas debajo de las cifras y ponen sus botones.
 */
export function Resultados({
  resultado: r,
  alLeerOtraVez,
  alContinuar,
  titulo: textoTitulo = "Tus resultados",
  extra,
  acciones,
}: {
  resultado: ResultadoLectura;
  alLeerOtraVez?: () => void;
  alContinuar?: () => void;
  titulo?: string;
  extra?: ReactNode;
  acciones?: ReactNode;
}) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titulo.current?.focus();
  }, []);

  return (
    <section className={estilos.resultados}>
      <h2 ref={titulo} tabIndex={-1}>
        {textoTitulo}
      </h2>
      <dl className={estilos.cifras}>
        <div className={estilos.cifra}>
          <dt>Comprensión</dt>
          <dd>
            {r.aciertos} de {r.preguntas}
          </dd>
        </div>
        {r.ppmEfectiva !== null && (
          <div className={`${estilos.cifra} ${estilos.destacada}`}>
            <dt>PPM efectiva</dt>
            <dd>{Math.round(r.ppmEfectiva)}</dd>
          </div>
        )}
      </dl>
      <ul className={estilos.detalle}>
        {r.ppm !== null && <li>Velocidad {Math.round(r.ppm)} PPM</li>}
        {r.ppmConfigurada !== null && (
          <li>Velocidad configurada: {r.ppmConfigurada} PPM (no es una medición)</li>
        )}
        <li>Tiempo {formatoTiempo(r.tiempoMs)}</li>
      </ul>
      {!r.fiable && <p className={estilos.nota}>{notaNoFiable(r.ppm)}</p>}
      {extra}
      {acciones ? (
        acciones
      ) : alContinuar ? (
        <Boton onClick={alContinuar}>Continuar</Boton>
      ) : (
        <>
          <Boton onClick={alLeerOtraVez}>Leer otra vez</Boton>
          <EnlaceBoton to="/inicio" variante="secundario">
            Volver
          </EnlaceBoton>
        </>
      )}
    </section>
  );
}
