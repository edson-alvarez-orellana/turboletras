import { useEffect, useState } from "react";
import { useDatos } from "../../app/DatosContexto";
import { diaLocal } from "../../datos/dia";
import { Boton, EnlaceBoton } from "../../diseno/Boton";
import { debeRecordarRespaldo } from "../../respaldo/recordatorio";
import estilos from "./Ruta.module.css";

/** Perfiles que tocaron «Más tarde»: el aviso vuelve la próxima vez que se abre la app. */
const postergados = new Set<string>();

/**
 * El aviso amable de respaldo en la ruta (Bolt 026, plan-tecnico.md 5.4). No bloquea nada; se
 * apaga en Ajustes.
 */
export function RecordatorioRespaldo() {
  const { activo, repositorio } = useDatos();
  const [texto, setTexto] = useState<string | null>(null);

  useEffect(() => {
    setTexto(null);
    if (!activo || postergados.has(activo.id)) return;
    let vigente = true;
    void (async () => {
      const p = await repositorio.obtenerPerfil(activo.id);
      if (!vigente || !p.ok || !p.valor) return;
      const perfil = p.valor;
      // Las sesiones solo cuentan si nunca se guardó un respaldo.
      let sesiones = 0;
      if (perfil.recordatorio_respaldo && !perfil.ultimo_respaldo) {
        const l = await repositorio.obtenerLecturas(activo.id);
        if (!vigente || !l.ok) return;
        sesiones = l.valor.length;
      }
      if (!debeRecordarRespaldo(perfil, sesiones, diaLocal(new Date().toISOString()))) return;
      setTexto(
        perfil.ultimo_respaldo
          ? "Hace más de dos semanas que no guardas un respaldo. Guarda uno para no perder tu avance."
          : "Todavía no guardaste un respaldo. Guárdalo en un archivo para no perder tu avance.",
      );
    })();
    return () => {
      vigente = false;
    };
  }, [activo, repositorio]);

  if (!activo || !texto) return null;
  return (
    <section className={estilos.recordatorio} aria-label="Recordatorio de respaldo">
      <h3>
        <span aria-hidden="true">💾</span> Guarda un respaldo
      </h3>
      <p>{texto}</p>
      <div className={estilos.recordatorioBotones}>
        <EnlaceBoton to="/respaldo">Guardar respaldo</EnlaceBoton>
        <Boton
          variante="secundario"
          onClick={() => {
            postergados.add(activo.id);
            setTexto(null);
          }}
        >
          Más tarde
        </Boton>
      </div>
    </section>
  );
}
