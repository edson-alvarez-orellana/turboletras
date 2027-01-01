import { useEffect, useState } from "react";
import { useDatos } from "../../app/DatosContexto";
import { rachaVisible } from "../../curso/racha";
import type { Perfil } from "../../datos/contratos";
import { diaLocal } from "../../datos/dia";
import estilos from "./Contadores.module.css";

export const nombreRacha = (n: number) => (n === 1 ? "1 día de racha" : `${n} días de racha`);

/**
 * La racha y la XP arriba de la ruta (Bolt 023, maqueta del Bolt 005). Se leen frescas del
 * perfil guardado al entrar: mirar la ruta no escribe nada.
 */
export function Contadores() {
  const { activo, repositorio } = useDatos();
  // Empieza vacío: el perfil del contexto puede estar viejo (la XP de antes de la última lectura).
  const [perfil, setPerfil] = useState<Perfil | null>(null);

  useEffect(() => {
    setPerfil(null);
    if (!activo) return;
    let vigente = true;
    void repositorio.obtenerPerfil(activo.id).then((r) => {
      if (vigente && r.ok && r.valor) setPerfil(r.valor);
    });
    return () => {
      vigente = false;
    };
  }, [activo, repositorio]);

  if (!perfil) return null;
  const racha = rachaVisible(perfil, diaLocal(new Date().toISOString()));
  return (
    <div className={estilos.contadores}>
      <div role="img" aria-label={nombreRacha(racha)} className={estilos.contador}>
        <span aria-hidden="true">🔥 {racha}</span>
        <small aria-hidden="true">{racha === 1 ? "día de racha" : "días de racha"}</small>
      </div>
      <div role="img" aria-label={`${perfil.xp_total} XP`} className={estilos.contador}>
        <span aria-hidden="true">⭐ {perfil.xp_total}</span>
        <small aria-hidden="true">XP</small>
      </div>
    </div>
  );
}
