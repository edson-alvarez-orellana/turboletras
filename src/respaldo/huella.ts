/** JSON compacto con las claves ordenadas de forma recursiva: el mismo contenido da el mismo texto. */
export function serializarCanonico(valor: unknown): string {
  if (Array.isArray(valor)) return `[${valor.map((v) => serializarCanonico(v ?? null)).join(",")}]`;
  if (valor !== null && typeof valor === "object") {
    const objeto = valor as Record<string, unknown>;
    const pares = Object.keys(objeto)
      .filter((k) => objeto[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${serializarCanonico(objeto[k])}`);
    return `{${pares.join(",")}}`;
  }
  return JSON.stringify(valor) ?? "null";
}

/** SHA-256 hexadecimal (minúsculas) del contenido canónico. Rechaza si el navegador no puede calcularlo. */
export async function calcularHuella(contenido: unknown): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error("sin_crypto_subtle");
  const bytes = new TextEncoder().encode(serializarCanonico(contenido));
  const resumen = new Uint8Array(await subtle.digest("SHA-256", bytes));
  return Array.from(resumen, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Recalcula la huella sobre el contenido (sin `integridad`) y la compara con la guardada. */
export async function verificarHuella(respaldo: unknown): Promise<boolean> {
  if (respaldo === null || typeof respaldo !== "object") return false;
  const { integridad, ...contenido } = respaldo as { integridad?: { huella?: unknown } };
  if (typeof integridad?.huella !== "string") return false;
  return (await calcularHuella(contenido)) === integridad.huella;
}
