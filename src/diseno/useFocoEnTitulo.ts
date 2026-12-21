import { useEffect, useRef } from "react";

/** Al abrir una pantalla, el foco va al título (para lectores de pantalla y teclado). */
export function useFocoEnTitulo<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}
