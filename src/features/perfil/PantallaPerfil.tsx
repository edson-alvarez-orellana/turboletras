import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { type PuntoEvolucion, puntosDeEvolucion } from "../../curso/evolucion";
import { rachaVisible } from "../../curso/racha";
import type { Perfil } from "../../datos/contratos";
import { diaLocal } from "../../datos/dia";
import { Boton, EnlaceBoton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import estilosPerfiles from "../perfiles/Perfiles.module.css";
import { VistaPreviaAvatar } from "../perfiles/SelectorAvatar";
import { ConNavegacion } from "../ruta/Navegacion";
import { Evolucion } from "./Evolucion";
import estilos from "./Perfil.module.css";

type Datos = {
  perfil: Perfil;
  hoy: { minutos_hoy: number; meta_min: number } | null;
  /** null si no se pudieron leer las lecturas. */
  puntos: PuntoEvolucion[] | null;
};

/**
 * Pestaña Perfil (Bolts 017 y 026): racha, racha máxima, XP, la meta de hoy y tu evolución. Los
 * datos se leen frescos al entrar (los mismos de la ruta); mirar el perfil no escribe nada.
 */
export function PantallaPerfil() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const { activo, repositorio, temporal } = useDatos();
  const navegar = useNavigate();
  const [datos, setDatos] = useState<Datos | null>(null);

  useEffect(() => {
    setDatos(null);
    if (!activo) return;
    let vigente = true;
    void Promise.all([
      repositorio.obtenerPerfil(activo.id),
      repositorio.obtenerHoy(activo.id),
      repositorio.obtenerLecturas(activo.id),
    ]).then(([p, h, l]) => {
      if (!vigente) return;
      setDatos({
        perfil: p.ok && p.valor ? p.valor : activo,
        hoy: h.ok ? h.valor : null,
        puntos: l.ok ? puntosDeEvolucion(l.valor) : null,
      });
    });
    return () => {
      vigente = false;
    };
  }, [activo, repositorio]);

  // Sin perfil activo (recarga, enlace guardado o «atrás» tras borrar), la entrada decide a dónde ir.
  if (!activo) return <Navigate to="/" replace />;

  async function cambiarDePerfil() {
    const r = await repositorio.listarPerfiles();
    // Con un solo perfil no hay a quién elegir: se pasa a crear otro.
    navegar(r.ok && r.valor.length < 2 ? "/crear" : "/elegir");
  }

  const racha = datos ? rachaVisible(datos.perfil, diaLocal(new Date().toISOString())) : 0;
  const hoy = datos?.hoy;

  return (
    <ConNavegacion>
      <Pantalla>
        <Safy pose="saludo" tamano={150} />
        <h2 ref={titulo} tabIndex={-1}>
          Tu perfil
        </h2>
        <div className={estilosPerfiles.perfil}>
          <div>
            <VistaPreviaAvatar id={activo.avatar} testid="avatar-inicio" pequeno />
          </div>
          <div>
            {/* El apodo se escribe como texto: React nunca lo interpreta como HTML. */}
            <b>{activo.apodo}</b>
            <small>
              {temporal
                ? "Modo sin guardar: guarda un respaldo"
                : "Perfil guardado en este dispositivo"}
            </small>
          </div>
        </div>
        {datos && (
          <>
            {/* biome-ignore lint/a11y/useSemanticElements: son cifras, no un formulario; fieldset no corresponde */}
            <div role="group" aria-label="Tu racha y tu XP" className={estilos.cifras}>
              <div className={estilos.cifra}>
                <span>
                  <span aria-hidden="true">🔥</span> {racha}
                </span>
                <small>{racha === 1 ? "día de racha" : "días de racha"}</small>
              </div>
              <div className={estilos.cifra}>
                <span>
                  <span aria-hidden="true">🏆</span> {datos.perfil.racha_maxima}
                </span>
                <small>racha máxima</small>
              </div>
              <div className={estilos.cifra}>
                <span>
                  <span aria-hidden="true">⭐</span> {datos.perfil.xp_total}
                </span>
                <small>XP</small>
              </div>
            </div>
            {hoy && (
              <div className={estilos.tarjeta}>
                <h3>Meta de hoy</h3>
                <p>
                  {hoy.minutos_hoy} de {hoy.meta_min} minutos
                </p>
                <div className={estilos.metaBarra} aria-hidden="true">
                  <i
                    style={{
                      width: `${Math.min(100, (hoy.minutos_hoy / Math.max(1, hoy.meta_min)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}
            <div className={estilos.tarjeta}>
              <h3>Tu evolución</h3>
              {datos.puntos ? (
                <Evolucion puntos={datos.puntos} />
              ) : (
                <p role="alert">No se pudo cargar tu evolución. Tus datos no se tocaron.</p>
              )}
            </div>
          </>
        )}
        <EnlaceBoton to="/ajustes" variante="secundario">
          <span aria-hidden="true">⚙</span> Ajustes
        </EnlaceBoton>
        <EnlaceBoton to="/lector-prueba" variante="secundario">
          Probar el lector (vista previa)
        </EnlaceBoton>
        <EnlaceBoton to="/respaldo" variante="secundario">
          Guardar un respaldo
        </EnlaceBoton>
        <Boton variante="secundario" onClick={() => void cambiarDePerfil()}>
          Cambiar de perfil
        </Boton>
      </Pantalla>
    </ConNavegacion>
  );
}
