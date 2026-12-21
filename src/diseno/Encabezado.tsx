import estilos from "./Encabezado.module.css";

export function Encabezado() {
  return (
    <header className={estilos.arriba}>
      <span className={estilos.icono} aria-hidden="true">
        T<i className={estilos.punto} />
      </span>
      <span className={estilos.nombre}>
        Turbo<b>Letras</b>
      </span>
    </header>
  );
}
