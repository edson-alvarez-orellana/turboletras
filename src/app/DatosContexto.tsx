import { createContext, type ReactNode, useContext, useMemo, useState } from "react";
import type { Perfil } from "../datos/contratos";
import { crearRepositorio, type Repositorio } from "../datos/repositorio";

type Contexto = {
  repositorio: Repositorio;
  /** Perfil con el que se está usando la app. Solo vive en memoria: nunca se recuerda entre aperturas. */
  activo: Perfil | null;
  fijarActivo: (perfil: Perfil | null) => void;
};

const Datos = createContext<Contexto | null>(null);

export function DatosProvider({
  children,
  repositorio,
}: {
  children: ReactNode;
  repositorio?: Repositorio;
}) {
  const [repo] = useState(() => repositorio ?? crearRepositorio());
  const [activo, fijarActivo] = useState<Perfil | null>(null);
  const valor = useMemo(() => ({ repositorio: repo, activo, fijarActivo }), [repo, activo]);
  return <Datos.Provider value={valor}>{children}</Datos.Provider>;
}

export function useDatos(): Contexto {
  const c = useContext(Datos);
  if (!c) throw new Error("Falta el DatosProvider");
  return c;
}
