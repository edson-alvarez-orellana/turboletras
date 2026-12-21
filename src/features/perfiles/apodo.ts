export type ResultadoApodo =
  { valido: true; apodo: string; mensaje: string } | { valido: false; mensaje: string };

export const APODO_MIN = 2;
export const APODO_MAX = 16;

/** Valida el apodo: tras quitar espacios de los extremos, entre 2 y 16 letras (cada emoji cuenta uno). */
export function validarApodo(texto: string): ResultadoApodo {
  const apodo = texto.trim();
  const largo = [...apodo].length;
  if (largo === 0) return { valido: false, mensaje: "" };
  if (largo < APODO_MIN) return { valido: false, mensaje: "Escribe al menos 2 letras." };
  if (largo > APODO_MAX) return { valido: false, mensaje: `Máximo 16 letras (${largo} ahora).` };
  return { valido: true, apodo, mensaje: "¡Buen apodo!" };
}
