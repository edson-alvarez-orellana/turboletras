/**
 * Pide al navegador que no borre los datos del sitio por su cuenta. Es silencioso: si no hay
 * soporte o lo niega, no pasa nada ni se avisa a la persona. Nunca lanza.
 */
export async function pedirAlmacenamientoPersistente(): Promise<void> {
  try {
    const almacen = navigator?.storage;
    if (typeof almacen?.persist === "function") await almacen.persist();
  } catch {
    // Sin soporte o rechazado: se ignora a propósito.
  }
}
