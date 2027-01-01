import { useEffect, useRef, useState } from "react";
import type { Pregunta } from "../../contenido/textos";
import { Boton } from "../../diseno/Boton";
import { tocar } from "../../sonido/sonidos";
import estilos from "./Evaluacion.module.css";

/**
 * Preguntas de comprensión, una por pantalla (decisión 3 del Bolt 016). Al elegir se ve enseguida
 * si se acertó; la respuesta ya no se puede cambiar. Al terminar devuelve los aciertos y la opción
 * elegida en cada pregunta, en orden.
 */
export function Preguntas({
  preguntas,
  alTerminar,
  sonidos = false,
}: {
  preguntas: Pregunta[];
  alTerminar: (aciertos: number, elegidas: number[]) => void;
  /** Con los sonidos encendidos, un «tic» al elegir (Bolt 027). */
  sonidos?: boolean;
}) {
  const [indice, setIndice] = useState(0);
  const [elegida, setElegida] = useState<number | null>(null);
  const [aciertos, setAciertos] = useState(0);
  const [elegidas, setElegidas] = useState<number[]>([]);
  const enunciado = useRef<HTMLHeadingElement>(null);
  const continuar = useRef<HTMLButtonElement>(null);

  const p = preguntas[indice];

  // Cada pregunta nueva pone el foco en su enunciado.
  // biome-ignore lint/correctness/useExhaustiveDependencies: el cambio de pregunta es el motivo
  useEffect(() => {
    enunciado.current?.focus();
  }, [indice]);

  // Al responder, el foco pasa a «Continuar» en cuanto aparece.
  useEffect(() => {
    if (elegida !== null) continuar.current?.focus();
  }, [elegida]);

  if (!p) return null;
  const respondida = elegida !== null;
  const acerto = elegida === p.correcta;

  const elegir = (k: number) => {
    if (respondida) return;
    tocar("respuesta", sonidos);
    setElegida(k);
    setElegidas((e) => [...e, k]);
    if (k === p.correcta) setAciertos((a) => a + 1);
  };

  const siguiente = () => {
    const total = aciertos;
    if (indice + 1 >= preguntas.length) {
      alTerminar(total, elegidas);
      return;
    }
    setElegida(null);
    setIndice(indice + 1);
  };

  return (
    <section className={estilos.preguntas} key={p.id}>
      <p className={estilos.numero}>
        Pregunta {indice + 1} de {preguntas.length}
      </p>
      <h2 ref={enunciado} tabIndex={-1} className={estilos.enunciado}>
        {p.enunciado}
      </h2>
      <div className={estilos.opciones}>
        {p.opciones.map((o, k) => {
          const esCorrecta = respondida && k === p.correcta;
          const esElegida = elegida === k;
          return (
            <button
              key={o}
              type="button"
              className={`${estilos.opcion} ${esCorrecta ? estilos.correcta : ""} ${
                esElegida && !esCorrecta ? estilos.elegidaMal : ""
              }`}
              disabled={respondida}
              aria-pressed={respondida ? esElegida : undefined}
              data-correcta={esCorrecta ? "true" : undefined}
              onClick={() => elegir(k)}
            >
              {o}
              {esCorrecta && <span aria-hidden="true"> ✓</span>}
            </button>
          );
        })}
      </div>
      <div role="status" className={estilos.aviso}>
        {respondida &&
          (acerto ? (
            <p className={estilos.bien}>
              <span aria-hidden="true">✓ </span>¡Muy bien!
            </p>
          ) : (
            <p className={estilos.casi}>Casi. La respuesta era: {p.opciones[p.correcta]}</p>
          ))}
      </div>
      {respondida && (
        <Boton ref={continuar} onClick={siguiente}>
          Continuar
        </Boton>
      )}
    </section>
  );
}
