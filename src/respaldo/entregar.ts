export type Entrega = "compartido" | "descargado" | "cancelado";

const TIPO = "application/json";

function descargar(nombre: string, texto: string): void {
  const url = URL.createObjectURL(new Blob([texto], { type: TIPO }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  enlace.style.display = "none";
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  // Se libera tarde: algunos navegadores empiezan a leer el archivo después del clic.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Entrega el archivo: hoja de compartir del sistema si puede compartir archivos; si no, descarga.
 * Cancelar la hoja es «cancelado» (no es un error). Cualquier otro fallo rechaza la promesa.
 */
export async function entregarArchivo(nombre: string, texto: string): Promise<Entrega> {
  const nav = typeof navigator === "undefined" ? undefined : navigator;
  if (nav && typeof nav.share === "function" && typeof nav.canShare === "function") {
    const archivo = new File([texto], nombre, { type: TIPO });
    if (nav.canShare({ files: [archivo] })) {
      try {
        await nav.share({ files: [archivo] });
        return "compartido";
      } catch (e) {
        if ((e as { name?: string } | null)?.name === "AbortError") return "cancelado";
        throw e;
      }
    }
  }
  descargar(nombre, texto);
  return "descargado";
}
