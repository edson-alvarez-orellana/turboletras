/** Forma comparable de un apodo: minúsculas, sin tildes y sin espacios sobrantes en los extremos. */
export function normalizarApodo(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}
