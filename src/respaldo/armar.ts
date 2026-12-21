import { type RegistrosPerfil, type Respaldo, VERSION_ESQUEMA } from "../datos/contratos";
import { VERSION_FORMATO } from "./formato";
import { calcularHuella } from "./huella";

/** Arma el objeto del archivo (plan-tecnico 5.4) con su huella. No escribe nada ni toca la base. */
export async function armarRespaldo(
  registros: RegistrosPerfil[],
  ahora: Date,
  versionApp: string,
): Promise<Respaldo> {
  const perfiles = registros.map((r) => {
    // El campo interno de búsqueda no forma parte del archivo (se recalcula al importar).
    const { apodo_normalizado: _interno, ...perfil } = r.perfil as RegistrosPerfil["perfil"] & {
      apodo_normalizado?: string;
    };
    return { ...r, perfil };
  });
  const contenido = {
    formato: "lectura-respaldo" as const,
    version_formato: VERSION_FORMATO as 1,
    version_esquema: VERSION_ESQUEMA,
    exportado_en: ahora.toISOString(),
    app: versionApp,
    perfiles,
  };
  return {
    ...contenido,
    integridad: { algoritmo: "SHA-256", huella: await calcularHuella(contenido) },
  };
}
