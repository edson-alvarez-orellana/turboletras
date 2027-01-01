import { useEffect, useState } from "react";
import { MEDALLAS } from "../../contenido/medallas";
import { celebracionDe } from "../../curso/celebracion";
import type { Premio } from "../../datos/contratos";
import { tocar } from "../../sonido/sonidos";
import estilos from "./Celebracion.module.css";

/** Cuánto dura el confeti en pantalla (ms). La animación termina antes. */
const DURA_CONFETI = 1800;
const COLORES = ["var(--primary)", "var(--accent)", "#facc15", "#a78bfa", "#14b8a6"];
const PIEZAS = Array.from({ length: 24 }, (_, i) => ({
  izquierda: (i * 41) % 100,
  retraso: ((i * 7) % 5) * 0.06,
  color: COLORES[i % COLORES.length],
  giro: (i * 53) % 360,
}));

const sinMovimiento = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * La celebración del resultado (Bolt 027): el anillo de la meta, las medallas nuevas y, al terminar
 * una unidad, confeti durante menos de 2 segundos. Todo es decorativo y no recibe el foco; el texto
 * se anuncia una sola vez en un `role="status"`. Sin premio (guardar falló), nada.
 */
export function Celebracion({
  premio,
  aprobada,
  terminaUnidad = false,
  sonidos,
}: {
  premio: Premio | null;
  aprobada: boolean;
  terminaUnidad?: boolean;
  sonidos: boolean;
}) {
  const { celebracion, avisos } = celebracionDe(premio, { aprobada, terminaUnidad });
  const [anuncio, setAnuncio] = useState("");
  const [confeti, setConfeti] = useState(false);
  const texto = avisos.map((a) => a.texto).join(". ");
  const hayMedalla = avisos.some((a) => a.tipo === "medalla");

  // Al aparecer: el anuncio (se llena después de montar, para que se lea una vez), el sonido y el
  // confeti de la unidad, que se va solo.
  // biome-ignore lint/correctness/useExhaustiveDependencies: solo al aparecer el resultado
  useEffect(() => {
    if (celebracion === "ninguna") return;
    setAnuncio(texto);
    if (celebracion !== "animo") tocar("completar", sonidos);
    if (hayMedalla) tocar("medalla", sonidos);
    if (celebracion !== "unidad" || sinMovimiento()) return;
    setConfeti(true);
    const t = setTimeout(() => setConfeti(false), DURA_CONFETI);
    return () => clearTimeout(t);
  }, [celebracion]);

  if (celebracion === "ninguna" || !premio) return null;
  const medallas = premio.medallas_nuevas
    .map((id) => MEDALLAS.find((m) => m.id === id))
    .filter((m) => m !== undefined);
  return (
    <>
      <div
        data-testid="celebracion"
        data-celebracion={celebracion}
        className={estilos.celebracion}
        aria-hidden="true"
      >
        {premio.meta.cumplida_ahora && (
          <span data-testid="anillo-meta" className={estilos.anillo}>
            <svg viewBox="0 0 48 48" focusable="false" aria-hidden="true">
              <circle cx="24" cy="24" r="20" className={estilos.pista} />
              <circle cx="24" cy="24" r="20" className={estilos.trazo} />
            </svg>
            <span className={estilos.diana}>🎯</span>
          </span>
        )}
        {medallas.map((m) => (
          <span key={m.id} data-testid="medalla-nueva" className={estilos.medalla}>
            {m.icono}
          </span>
        ))}
        {confeti && (
          <div data-testid="confeti" className={estilos.confeti} aria-hidden="true">
            {PIEZAS.map((p) => (
              <i
                key={`${p.izquierda}-${p.giro}`}
                style={{
                  left: `${p.izquierda}%`,
                  animationDelay: `${p.retraso}s`,
                  background: p.color,
                  rotate: `${p.giro}deg`,
                }}
              />
            ))}
          </div>
        )}
      </div>
      <p role="status" className={estilos.paraLectores}>
        {anuncio}
      </p>
    </>
  );
}
