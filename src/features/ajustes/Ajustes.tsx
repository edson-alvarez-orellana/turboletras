import { useEffect, useId, useRef, useState } from "react";
import { Navigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import { aplicarTema } from "../../app/tema";
import type { GeneroPreferido, Perfil, TamanoLetra, Tema } from "../../datos/contratos";
import { EnlaceBoton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { tocar } from "../../sonido/sonidos";
import { BorrarPerfil } from "../perfiles/BorrarPerfil";
import { ConNavegacion } from "../ruta/Navegacion";
import estilos from "./Ajustes.module.css";

export const PRIVACIDAD =
  "Todo se guarda solo en este dispositivo. No se envía nada a ningún lado.";
export const NO_SE_PUDO = "No se pudo guardar. Intenta de nuevo.";

type Preferencias = Pick<
  Perfil,
  | "tema"
  | "tamano_letra"
  | "meta_diaria_min"
  | "genero_preferido"
  | "recordatorio_respaldo"
  | "sonidos"
>;

const TEMAS: [Tema, string][] = [
  ["auto", "Automático"],
  ["claro", "Claro"],
  ["oscuro", "Oscuro"],
];
const LETRAS: [TamanoLetra, string][] = [
  ["pequena", "Pequeña"],
  ["normal", "Normal"],
  ["grande", "Grande"],
];
const METAS: [number, string][] = [5, 10, 15, 20].map((m) => [m, `${m} min`]);
const GENEROS: [GeneroPreferido, string][] = [
  ["mezclar", "Mezclar (un poco de cada uno)"],
  ["misterio", "Misterio"],
  ["aventura", "Aventura"],
  ["ciencia_ficcion", "Ciencia ficción"],
];

const elegir = (p: Perfil): Preferencias => ({
  tema: p.tema,
  tamano_letra: p.tamano_letra,
  meta_diaria_min: p.meta_diaria_min,
  genero_preferido: p.genero_preferido,
  recordatorio_respaldo: p.recordatorio_respaldo,
  sonidos: p.sonidos,
});

function Segmentos<T extends string | number>({
  etiqueta,
  opciones,
  valor,
  alElegir,
}: {
  etiqueta: string;
  opciones: [T, string][];
  valor: T;
  alElegir: (v: T) => void;
}) {
  return (
    <fieldset className={estilos.ajuste}>
      <legend>{etiqueta}</legend>
      <div className={estilos.segmentos}>
        {opciones.map(([v, texto]) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={v === valor}
            onClick={() => {
              if (v !== valor) alElegir(v);
            }}
          >
            {texto}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Ajustes (Bolt 026): tema, letra, meta, género y recordatorio, cada uno se guarda al tocarlo. Si
 * el guardado falla, el control vuelve a su valor anterior y se avisa.
 */
export function Ajustes() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const { activo, repositorio, fijarActivo } = useDatos();
  const [prefs, setPrefs] = useState<Preferencias | null>(() => (activo ? elegir(activo) : null));
  // Lo último que quedó guardado: si un guardado falla, el control vuelve a esto.
  const confirmadas = useRef<Preferencias | null>(prefs);
  const [estado, setEstado] = useState<"guardado" | "fallo" | null>(null);
  // «Guardado» es un aviso breve.
  useEffect(() => {
    if (estado !== "guardado") return;
    const t = setTimeout(() => setEstado(null), 4000);
    return () => clearTimeout(t);
  }, [estado]);
  // Los guardados van en fila: el último toque es el que queda.
  const fila = useRef<Promise<unknown>>(Promise.resolve());
  const idGenero = useId();

  if (!activo || !prefs) return <Navigate to="/" replace />;
  const perfilId = activo.id;

  function cambiar<K extends keyof Preferencias>(clave: K, valor: Preferencias[K]) {
    setPrefs((p) => (p ? { ...p, [clave]: valor } : p));
    setEstado(null);
    if (clave === "tema") aplicarTema(valor as Tema);
    fila.current = fila.current.then(async () => {
      const r = await repositorio.actualizarPreferencias(perfilId, { [clave]: valor });
      if (r.ok) {
        confirmadas.current = elegir(r.valor);
        fijarActivo(r.valor);
        setEstado("guardado");
        return;
      }
      const guardadas = confirmadas.current;
      if (!guardadas) return;
      setPrefs((p) => (p ? { ...p, [clave]: guardadas[clave] } : p));
      if (clave === "tema") aplicarTema(guardadas.tema);
      setEstado("fallo");
    });
  }

  return (
    <ConNavegacion>
      <Pantalla>
        <EnlaceBoton to="/perfil" variante="volver">
          <span aria-hidden="true">←</span> Perfil
        </EnlaceBoton>
        <h2 ref={titulo} tabIndex={-1}>
          Ajustes
        </h2>
        <div className={estilos.aviso} role="status">
          {estado === "guardado" && "Guardado"}
        </div>
        <div role="alert">
          {estado === "fallo" && <p className={estilos.fallo}>{NO_SE_PUDO}</p>}
        </div>

        <section className={estilos.tarjeta}>
          <h3>Apariencia</h3>
          <Segmentos
            etiqueta="Tema"
            opciones={TEMAS}
            valor={prefs.tema}
            alElegir={(v) => cambiar("tema", v)}
          />
          <Segmentos
            etiqueta="Tamaño de letra"
            opciones={LETRAS}
            valor={prefs.tamano_letra}
            alElegir={(v) => cambiar("tamano_letra", v)}
          />
        </section>

        <section className={estilos.tarjeta}>
          <h3>Lectura</h3>
          <Segmentos
            etiqueta="Meta diaria"
            opciones={METAS}
            valor={prefs.meta_diaria_min}
            alElegir={(v) => cambiar("meta_diaria_min", v)}
          />
          <div className={estilos.ajuste}>
            <b id={idGenero}>Género preferido</b>
            <select
              aria-labelledby={idGenero}
              className={estilos.lista}
              value={prefs.genero_preferido}
              onChange={(e) => cambiar("genero_preferido", e.target.value as GeneroPreferido)}
            >
              {GENEROS.map(([v, texto]) => (
                <option key={v} value={v}>
                  {texto}
                </option>
              ))}
            </select>
          </div>
          <label className={estilos.opcion}>
            <input
              type="checkbox"
              role="switch"
              aria-checked={prefs.sonidos}
              checked={prefs.sonidos}
              onChange={(e) => {
                // La muestra suena dentro del toque: así el navegador deja sonar.
                if (e.target.checked) tocar("muestra", true);
                cambiar("sonidos", e.target.checked);
              }}
            />
            <span>
              <b>Sonidos</b>
              <small>Apagados por defecto. Se hacen en tu dispositivo, nunca mientras lees.</small>
            </span>
          </label>
        </section>

        <section className={estilos.tarjeta}>
          <h3>Respaldo</h3>
          <label className={estilos.opcion}>
            <input
              type="checkbox"
              role="switch"
              aria-checked={prefs.recordatorio_respaldo}
              checked={prefs.recordatorio_respaldo}
              onChange={(e) => cambiar("recordatorio_respaldo", e.target.checked)}
            />
            <span>
              <b>Recordarme guardar un respaldo</b>
              <small>Un aviso amable en la ruta cuando pasan 14 días.</small>
            </span>
          </label>
          <EnlaceBoton to="/respaldo" variante="secundario">
            Respaldo
          </EnlaceBoton>
        </section>

        <section className={estilos.tarjeta}>
          <h3>Privacidad</h3>
          <p className={estilos.privacidad}>{PRIVACIDAD}</p>
        </section>

        <BorrarPerfil perfil={activo} />
      </Pantalla>
    </ConNavegacion>
  );
}
