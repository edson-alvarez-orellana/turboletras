import { type ButtonHTMLAttributes, forwardRef } from "react";
import { Link, type LinkProps } from "react-router";
import estilos from "./Boton.module.css";

export type VarianteBoton = "principal" | "secundario" | "enlace" | "volver";

function clase(variante: VarianteBoton): string {
  return variante === "enlace" || variante === "volver"
    ? (estilos[variante] ?? "")
    : `${estilos.boton} ${estilos[variante]}`;
}

type PropsBoton = ButtonHTMLAttributes<HTMLButtonElement> & { variante?: VarianteBoton };

export const Boton = forwardRef<HTMLButtonElement, PropsBoton>(function Boton(
  { variante = "principal", type = "button", ...resto },
  ref,
) {
  return <button ref={ref} type={type} className={clase(variante)} {...resto} />;
});

type PropsEnlace = Omit<LinkProps, "className"> & { variante?: VarianteBoton };

/** Enlace de navegación con aspecto de botón (para pantallas distintas). */
export function EnlaceBoton({ variante = "principal", ...resto }: PropsEnlace) {
  return <Link className={clase(variante)} {...resto} />;
}
