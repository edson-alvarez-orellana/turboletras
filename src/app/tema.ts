import type { Tema } from "../datos/contratos";

const TEMAS: readonly Tema[] = ["auto", "claro", "oscuro"];

/**
 * Pone el tema del perfil en <html data-tema> (Bolt 026). Con «auto», el CSS sigue al sistema
 * (prefers-color-scheme). Un valor desconocido cae en «auto».
 */
export function aplicarTema(tema: Tema): void {
  const valor = TEMAS.includes(tema) ? tema : "auto";
  document.documentElement.setAttribute("data-tema", valor);
}
