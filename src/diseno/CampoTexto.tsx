import type { InputHTMLAttributes } from "react";
import estilos from "./CampoTexto.module.css";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type"> & {
  id: string;
  etiqueta: string;
};

export function CampoTexto({ id, etiqueta, ...resto }: Props) {
  return (
    <>
      <label className={estilos.etiqueta} htmlFor={id}>
        {etiqueta}
      </label>
      <input className={estilos.campo} id={id} type="text" {...resto} />
    </>
  );
}
