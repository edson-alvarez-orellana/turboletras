import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import type { Leccion } from "../../contenido/curso";
import { DURACION_DEDO_Y_LAPIZ_MS, LINEAS_MAXIMAS, leerLineas } from "../../curso/dedo";
import type { Premio } from "../../datos/contratos";
import { Boton } from "../../diseno/Boton";
import { CampoTexto } from "../../diseno/CampoTexto";
import { CuadroConfirmacion } from "../../diseno/CuadroConfirmacion";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { arrancar, crearCronometro, pausar, tiempoActivo } from "../../motor/cronometro";
import { formatoTiempo } from "../../motor/medidas";
import { prepararAudio } from "../../sonido/sonidos";
import { Celebracion } from "../lector/Celebracion";
import { FranjaPremio } from "../lector/FranjaPremio";
import estilos from "../lector/LectorPrueba.module.css";
import propios from "./Leccion.module.css";

type Etapa = "explicacion" | "cuenta" | "pregunta" | "resultado";

/** «2 minutos» si se completó la cuenta; si no, el tiempo real («1:35»). */
const duracion = (ms: number) => (ms >= DURACION_DEDO_Y_LAPIZ_MS ? "2 minutos" : formatoTiempo(ms));

/**
 * Dedo y lápiz (J-1.3; Bolt 021): 2 minutos con un libro en papel siguiendo la línea con el dedo y,
 * al final, cuántas líneas se leyeron (autoinforme). Sin nota mínima; las líneas no se guardan.
 */
export function DedoYLapiz({ leccion }: { leccion: Leccion }) {
  const { activo, repositorio } = useDatos();
  const navegar = useNavigate();
  const titulo = useRef<HTMLHeadingElement>(null);
  const crono = useRef(crearCronometro());
  const [etapa, setEtapa] = useState<Etapa>("explicacion");
  const [pausado, setPausado] = useState(false);
  const [salir, setSalir] = useState(false);
  const [transcurrido, setTranscurrido] = useState(0);
  const [entrada, setEntrada] = useState("");
  const [error, setError] = useState(false);
  const [lineas, setLineas] = useState<number | null>(null);
  const [fallo, setFallo] = useState(false);
  const [premio, setPremio] = useState<Premio | null>(null);
  const pausadoPorSalir = useRef(false);
  const ocupado = useRef(false);
  const botonPausa = useRef<HTMLButtonElement>(null);

  // El título recibe el foco en cada etapa con título (al entrar, la pregunta y el resultado).
  useEffect(() => {
    if (etapa === "cuenta") {
      botonPausa.current?.focus();
      return;
    }
    scrollTo({ top: 0, behavior: "instant" });
    titulo.current?.focus();
  }, [etapa]);

  const terminarCuenta = () => {
    const ahora = performance.now();
    crono.current = pausar(crono.current, ahora);
    setTranscurrido(Math.min(tiempoActivo(crono.current, ahora), DURACION_DEDO_Y_LAPIZ_MS));
    setPausado(false);
    setEtapa("pregunta");
  };

  // La cuenta: se mira el cronómetro cada cuarto de segundo; en pausa no corre.
  // biome-ignore lint/correctness/useExhaustiveDependencies: terminarCuenta solo usa referencias
  useEffect(() => {
    if (etapa !== "cuenta" || pausado) return;
    const reloj = setInterval(() => {
      const t = tiempoActivo(crono.current, performance.now());
      if (t >= DURACION_DEDO_Y_LAPIZ_MS) {
        clearInterval(reloj);
        if (typeof navigator.vibrate === "function") navigator.vibrate(200);
        terminarCuenta();
      } else setTranscurrido(t);
    }, 250);
    return () => clearInterval(reloj);
  }, [etapa, pausado]);

  const pausarCuenta = () => {
    crono.current = pausar(crono.current, performance.now());
    setPausado(true);
  };
  const seguir = () => {
    crono.current = arrancar(crono.current, performance.now());
    setPausado(false);
  };

  // Si la página pasa a segundo plano, la cuenta se pausa sola.
  // biome-ignore lint/correctness/useExhaustiveDependencies: pausarCuenta solo usa referencias
  useEffect(() => {
    if (etapa !== "cuenta" || pausado) return;
    const alCambiar = () => {
      if (document.visibilityState === "hidden") pausarCuenta();
    };
    document.addEventListener("visibilitychange", alCambiar);
    return () => document.removeEventListener("visibilitychange", alCambiar);
  }, [etapa, pausado]);

  const empezar = () => {
    // Dentro del toque: así el sonido del final puede sonar también en Safari (Bolt 027).
    prepararAudio(activo?.sonidos ?? false);
    crono.current = arrancar(crearCronometro(), performance.now());
    setTranscurrido(0);
    setPausado(false);
    setEtapa("cuenta");
  };

  const mover = (d: number) => {
    const n = leerLineas(entrada) ?? 0;
    setEntrada(String(Math.min(LINEAS_MAXIMAS, Math.max(0, n + d))));
    setError(false);
  };

  const terminar = async (n: number | null) => {
    // Un doble toque no debe completar la lección dos veces (sumaría dos intentos).
    if (ocupado.current) return;
    ocupado.current = true;
    setLineas(n);
    let mal = true;
    if (activo) {
      // Se guarda el resultado del juego (Bolt 024): las líneas y el tiempo activo de la cuenta.
      const r = await repositorio.guardarJuego(activo.id, {
        leccion_id: leccion.id,
        juego: "dedo_y_lapiz",
        puntaje: n ?? 0,
        total: null,
        duracion_ms: Math.round(transcurrido),
        creado_en: new Date().toISOString(),
      });
      mal = !r.ok;
      setPremio(r.ok ? r.valor : null);
    }
    setFallo(mal);
    setEtapa("resultado");
  };

  const continuar = () => {
    const n = leerLineas(entrada);
    if (n === null) {
      setError(true);
      return;
    }
    void terminar(n);
  };

  const abrirSalir = () => {
    pausadoPorSalir.current = etapa === "cuenta" && !pausado;
    if (pausadoPorSalir.current) pausarCuenta();
    setSalir(true);
  };
  const cancelarSalir = () => {
    setSalir(false);
    if (pausadoPorSalir.current) seguir();
    pausadoPorSalir.current = false;
  };

  const botonSalir = (
    <button type="button" className={estilos.control} onClick={abrirSalir}>
      <span aria-hidden="true">✕ </span>Salir
    </button>
  );
  const restante = Math.max(0, DURACION_DEDO_Y_LAPIZ_MS - transcurrido);
  // Redondeado hacia arriba al segundo: «Quedan 0:01» hasta el final.
  const restanteMostrado = Math.ceil(restante / 1000) * 1000;

  return (
    <Pantalla>
      {etapa === "explicacion" && (
        <>
          <Safy pose="saludo" tamano={110} animacion="viva" />
          <h2 ref={titulo} tabIndex={-1}>
            {leccion.titulo}
          </h2>
          <p>
            Para esta práctica busca un libro o una revista en papel. Pon el dedo (o un lápiz) bajo
            la línea y llévalo de izquierda a derecha, sin apurarte: tus ojos lo van a seguir. Vas a
            leer durante 2 minutos.
          </p>
          <p>Cuando estés listo, toca Empezar.</p>
          <Boton onClick={empezar}>Empezar</Boton>
          {botonSalir}
        </>
      )}

      {etapa === "cuenta" && (
        <>
          <div className={estilos.barraArriba}>
            {botonSalir}
            <div
              className={estilos.progreso}
              role="progressbar"
              aria-label="Tiempo de la práctica"
              aria-valuemin={0}
              aria-valuemax={DURACION_DEDO_Y_LAPIZ_MS / 1000}
              aria-valuenow={Math.floor(transcurrido / 1000)}
              aria-valuetext={`Quedan ${formatoTiempo(restanteMostrado)}`}
            >
              <div
                className={estilos.progresoLleno}
                style={{ width: `${(transcurrido / DURACION_DEDO_Y_LAPIZ_MS) * 100}%` }}
              />
            </div>
          </div>
          <Safy pose="pensando" tamano={110} />
          <p>Quedan {formatoTiempo(restanteMostrado)}</p>
          <Boton ref={botonPausa} onClick={pausado ? seguir : pausarCuenta}>
            {pausado ? "Seguir" : "Pausa"}
          </Boton>
          <Boton variante="secundario" onClick={terminarCuenta}>
            Terminé antes
          </Boton>
        </>
      )}

      {etapa === "pregunta" && (
        <>
          <h2 ref={titulo} tabIndex={-1}>
            ¿Cuántas líneas leíste?
          </h2>
          <CampoTexto
            id="lineas"
            etiqueta="Líneas leídas"
            inputMode="numeric"
            autoComplete="off"
            value={entrada}
            aria-invalid={error}
            aria-describedby={error ? "lineas-error" : undefined}
            onChange={(e) => {
              setEntrada(e.target.value);
              setError(false);
            }}
          />
          <div className={propios.pasos}>
            <button
              type="button"
              className={`${estilos.control} ${propios.paso}`}
              aria-label="Una línea menos"
              onClick={() => mover(-1)}
            >
              −
            </button>
            <button
              type="button"
              className={`${estilos.control} ${propios.paso}`}
              aria-label="Una línea más"
              onClick={() => mover(1)}
            >
              +
            </button>
          </div>
          {error && (
            <p id="lineas-error" role="alert">
              Escribe un número de 0 a {LINEAS_MAXIMAS}
            </p>
          )}
          <Boton onClick={continuar}>Continuar</Boton>
          <Boton variante="secundario" onClick={() => void terminar(null)}>
            No llevé la cuenta
          </Boton>
        </>
      )}

      {etapa === "resultado" && (
        <>
          {fallo && (
            <div role="alert">
              <p>No pudimos guardar tu avance en este dispositivo. Igual puedes verlo aquí.</p>
            </div>
          )}
          <Safy pose="celebrando" tamano={90} animacion={premio ? "festejo" : undefined} />
          <Celebracion premio={premio} aprobada sonidos={activo?.sonidos ?? false} />
          <h2 ref={titulo} tabIndex={-1}>
            ¡Lección completada!
          </h2>
          {premio && <FranjaPremio premio={premio} aprobo />}
          <p>
            {lineas === null
              ? `Practicaste ${duracion(transcurrido)} con el dedo como guía.`
              : `Leíste ${lineas} ${lineas === 1 ? "línea" : "líneas"} en ${duracion(transcurrido)} con el dedo como guía.`}
          </p>
          <p>Esa es la misma idea del punto rojo: tu ojo va donde va tu dedo.</p>
          <Boton onClick={() => navegar("/inicio")}>Continuar</Boton>
        </>
      )}

      {salir && (
        <CuadroConfirmacion
          titulo="¿Salir?"
          textoConfirmar="Salir"
          textoCancelar="Seguir practicando"
          alConfirmar={() => navegar("/inicio")}
          alCancelar={cancelarSalir}
        >
          <p>La práctica empieza de nuevo la próxima vez.</p>
        </CuadroConfirmacion>
      )}
    </Pantalla>
  );
}
