const dos = (n: number) => String(n).padStart(2, "0");

/** Parte del nombre que viene del apodo: minúsculas, sin tildes, solo letras, números y guiones. */
function trozo(apodo: string): string {
  const limpio = apodo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  // Un apodo de solo emojis no deja letras: se usa un texto neutro, nunca un guion doble.
  return limpio === "" ? "perfil" : limpio;
}

/** `lectura-respaldo-<apodo o "todos">-AAAA-MM-DD.json`, con la fecha LOCAL del dispositivo. */
export function nombreArchivo(apodoOTodos: string, fecha: Date): string {
  const dia = `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
  return `lectura-respaldo-${trozo(apodoOTodos)}-${dia}.json`;
}
