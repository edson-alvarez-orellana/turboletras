import { EnlaceBoton } from "../../diseno/Boton";
import { Pantalla } from "../../diseno/Pantalla";
import { Safy } from "../../diseno/Safy";
import { Nota } from "../../diseno/Tarjeta";
import { useFocoEnTitulo } from "../../diseno/useFocoEnTitulo";
import estilos from "../perfiles/Perfiles.module.css";

export function Bienvenida() {
  const titulo = useFocoEnTitulo<HTMLHeadingElement>();
  return (
    <Pantalla>
      <Safy pose="saludo" tamano={190} rebota />
      <h1 ref={titulo} tabIndex={-1}>
        Hola, soy Safy
      </h1>
      <p className={estilos.centro}>Lee mejor, jugando.</p>
      <EnlaceBoton to="/crear">Empezar</EnlaceBoton>
      <EnlaceBoton to="/importar" variante="secundario">
        Ya tengo un respaldo
      </EnlaceBoton>
      <EnlaceBoton to="/elegir" variante="enlace">
        Ya tengo un perfil en este equipo
      </EnlaceBoton>
      <Nota centrada>
        Tu progreso se guarda solo en este dispositivo. No pedimos correo ni contraseña.
      </Nota>
    </Pantalla>
  );
}
