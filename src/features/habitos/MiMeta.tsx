import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useDatos } from "../../app/DatosContexto";
import type { GeneroPreferido, TamanoLetra } from "../../datos/contratos";
import { Boton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import { agrupar } from "../../motor/agrupar";
import { componerRenglones } from "../../motor/renglones";
import estilos from "../lector/LectorPrueba.module.css";

const GENEROS: [GeneroPreferido, string][] = [
  ["misterio", "Misterio"],
  ["aventura", "Aventura"],
  ["ciencia_ficcion", "Ciencia ficción"],
  ["mezclar", "Mezclar"],
];
const LETRAS: [TamanoLetra, string][] = [
  ["pequena", "Pequeña"],
  ["normal", "Normal"],
  ["grande", "Grande"],
];
const TAM: Record<TamanoLetra, number> = { pequena: 16, normal: 20, grande: 24 };
/** Frase de la vista previa: lo bastante larga para que se note el largo de cada renglón. */
const EJEMPLO =
  "Safy abrió el libro de cuentos en la mesa del patio y empezó a leer en voz baja mientras llovía.";

const LECCION = "u0-l3";
const MINUTOS = [5, 10, 15, 20];

const minutosDeLaLista = (m: number): number =>
  MINUTOS.reduce((cerca, x) => (Math.abs(x - m) < Math.abs(cerca - m) ? x : cerca), 5);

/**
 * Mi meta (Bolt 019, J-0.3): género, minutos por día y tamaño de letra, con una vista previa del
 * largo de renglón (motor-lector.md, 2.4). «Guardar» graba en el perfil y completa la lección;
 * se puede volver a abrir para cambiarla, porque todavía no hay Ajustes.
 */
export function MiMeta() {
  const { activo, repositorio, fijarActivo } = useDatos();
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  const navegar = useNavigate();
  const [genero, setGenero] = useState(activo?.genero_preferido ?? "mezclar");
  // Un respaldo importado puede traer otros minutos: se marca el valor de la lista más cercano.
  const [min, setMin] = useState(minutosDeLaLista(activo?.meta_diaria_min ?? 5));
  const [letra, setLetra] = useState<TamanoLetra>(activo?.tamano_letra ?? "normal");
  const [fallo, setFallo] = useState(false);
  const ocupado = useRef(false);
  const renglon = componerRenglones(agrupar([EJEMPLO], 2), 2, letra).reduce(
    (a, r) => (r.texto.length > a.length ? r.texto : a),
    "",
  );
  async function guardar() {
    if (ocupado.current || !activo) return;
    ocupado.current = true;
    const r = await repositorio.actualizarPreferencias(activo.id, {
      genero_preferido: genero,
      meta_diaria_min: min,
      tamano_letra: letra,
    });
    if (r.ok) {
      // Las preferencias ya quedaron: el perfil abierto las usa aunque falle completar la lección.
      fijarActivo(r.valor);
      const c = await repositorio.completarLeccion(activo.id, LECCION, {
        comprension: null,
        cuando: new Date().toISOString(),
      });
      if (c.ok) {
        // Completar anota la actividad del día: el perfil en memoria queda igual al guardado.
        const leido = await repositorio.obtenerPerfil(activo.id);
        if (leido.ok && leido.valor) fijarActivo(leido.valor);
        navegar("/inicio");
        return;
      }
    }
    ocupado.current = false;
    setFallo(true);
  }
  const grupo = <T,>(nombre: string, ops: [T, string][], v: T, fijar: (x: T) => void) => (
    <fieldset className={estilos.grupo}>
      <legend>{nombre}</legend>
      <div className={estilos.opciones}>
        {ops.map(([valor, texto]) => (
          <label key={texto} className={estilos.opcion}>
            <input type="radio" name={nombre} checked={v === valor} onChange={() => fijar(valor)} />
            {texto}
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <Pantalla>
      <h2 ref={titulo} tabIndex={-1}>
        Mi meta
      </h2>
      {grupo("Género", GENEROS, genero, setGenero)}
      {grupo(
        "Minutos por día",
        MINUTOS.map((m) => [m, `${m} minutos`] as [number, string]),
        min,
        setMin,
      )}
      {grupo("Tamaño de letra", LETRAS, letra, setLetra)}
      <p
        data-testid="vista-previa-letra"
        style={{ fontSize: `${TAM[letra]}px`, fontFamily: "Literata" }}
      >
        {renglon}
      </p>
      {fallo && <p role="alert">No pudimos guardar tu meta. Prueba de nuevo.</p>}
      <Boton onClick={guardar}>Guardar</Boton>
      <Boton variante="secundario" onClick={() => navegar("/inicio")}>
        Volver a la ruta
      </Boton>
    </Pantalla>
  );
}
