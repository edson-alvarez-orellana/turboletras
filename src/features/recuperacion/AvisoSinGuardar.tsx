import { useRef, useState } from "react";
import { Boton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import estilos from "../perfiles/Perfiles.module.css";

/** El navegador no deja guardar: se explica y se ofrece usar la app sin guardar (modo temporal). */
export function AvisoSinGuardar({
  reintentos,
  alReintentar,
  alUsarSinGuardar,
}: {
  reintentos: number;
  alReintentar: () => void;
  /** Devuelve false si no se pudo entrar al modo temporal. */
  alUsarSinGuardar: () => Promise<boolean>;
}) {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const [entrando, setEntrando] = useState(false);
  const [fallo, setFallo] = useState(false);
  // Un ref y no solo el estado: dos toques en el mismo cuadro no deben pasar los dos.
  const enCurso = useRef(false);

  async function usar() {
    if (enCurso.current) return;
    enCurso.current = true;
    setEntrando(true);
    setFallo(false);
    if (!(await alUsarSinGuardar())) {
      enCurso.current = false;
      setEntrando(false);
      setFallo(true);
    }
  }

  return (
    <Pantalla>
      <Safy pose="pensando" tamano={110} />
      <h2 ref={titulo} tabIndex={-1}>
        No podemos guardar en este navegador
      </h2>
      {/* La clave cambia con cada reintento para que el lector de pantalla vuelva a anunciarlo. */}
      <p key={reintentos} className={estilos.centro} role="alert">
        {reintentos > 0 && "Sigue sin dejar guardar. "}
        Este navegador no deja que la app guarde datos en el dispositivo. Suele pasar en una ventana
        privada o si el navegador está configurado para no guardar datos de los sitios.
      </p>
      <p className={estilos.centro}>
        Puedes usar la app sin guardar: todo lo que hagas se pierde al cerrar esta pestaña, salvo
        que guardes un respaldo antes.
      </p>
      {fallo && (
        <p className={estilos.centro} role="alert">
          No se pudo preparar el modo sin guardar. Prueba de nuevo.
        </p>
      )}
      <Boton onClick={() => void usar()} aria-disabled={entrando}>
        Usar sin guardar
      </Boton>
      <Boton
        variante="secundario"
        onClick={() => {
          if (!enCurso.current) alReintentar();
        }}
        aria-disabled={entrando}
      >
        Reintentar
      </Boton>
    </Pantalla>
  );
}
