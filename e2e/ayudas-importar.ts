// @QA Bolt 011: ayudas de las pruebas E2E de importar respaldo (no es una prueba).
// Selectores fijados para @Builder (ver el informe de @QA):
// - cada perfil del resumen va en un contenedor con data-testid="resumen-perfil";
// - dentro, el avatar con data-testid="avatar-resumen" y data-avatar="<id>" (VistaPreviaAvatar);
// - el selector de archivos es un <input type="file" accept=".json…"> con la etiqueta
//   «Elegir el archivo de respaldo».
import { expect, type Locator, type Page } from "@playwright/test";
import type { ArchivoRespaldo } from "./ayudas-respaldo";
import { huellaDe } from "./ayudas-respaldo";

export const MAX_BYTES = 10 * 1024 * 1024;
export const EXPORTADO = "2026-12-05T15:30:00.000Z";

export const MENSAJES = {
  muy_grande: "El archivo es demasiado grande para ser un respaldo",
  no_es_respaldo: "Este archivo no es un respaldo de TurboLetras",
  danado: "Este archivo está dañado o incompleto",
  version_nueva:
    "Este archivo es de una versión más nueva de la app; actualízala e inténtalo de nuevo",
  datos_invalidos: "Este archivo tiene datos que no podemos leer",
} as const;

/** Nombres técnicos que nunca deben verse en pantalla. */
export const TECNICO =
  /SyntaxError|ZodError|TypeError|DOMException|ConstraintError|QuotaExceeded|VersionError|undefined|Error:|conflicto_ids|apodo_repetido|limite_perfiles|datos_invalidos|no_es_respaldo/;

export type PerfilArchivo = {
  id: string;
  apodo: string;
  avatar?: string;
  xp?: number;
  sesiones?: number;
  medallas?: number;
  ultima_actividad?: string | null;
};

/** Arma en Node un archivo de respaldo válido (formato 5.4) con la huella correcta. */
export function armarArchivo(perfiles: PerfilArchivo[], exportado_en = EXPORTADO): ArchivoRespaldo {
  const archivo: ArchivoRespaldo = {
    formato: "lectura-respaldo",
    version_formato: 1,
    version_esquema: 1,
    exportado_en,
    app: "0.1.0",
    perfiles: perfiles.map((p) => {
      const sesiones = Array.from({ length: p.sesiones ?? 2 }, (_, i) => ({
        id: `${p.id}-s${i + 1}`,
        perfil_id: p.id,
        texto_id: "texto-1",
        leccion_id: "u1-l1",
        palabras: 200,
        tiempo_ms: 60000,
        ppm: 200,
        comprension_pct: 80,
        ppm_efectiva: 160,
        modo: "manual",
        tamano_salto: 3,
        palabras_por_grupo_media: 2.8,
        con_guia: false,
        ppm_configurada: null,
        es_test: false,
        fiable: true,
        creado_en: "2026-12-03T10:00:00.000Z",
      }));
      return {
        perfil: {
          id: p.id,
          apodo: p.apodo,
          avatar: p.avatar ?? "gato",
          genero_preferido: "aventura",
          xp_total: p.xp ?? 120,
          racha_actual: 3,
          racha_maxima: 6,
          ultima_actividad: p.ultima_actividad ?? "2026-12-04",
          gracia_usada_semana: null,
          meta_diaria_min: 10,
          tamano_letra: "grande",
          tema: "oscuro",
          creado_en: "2026-11-01T10:00:00.000Z",
          ultimo_respaldo: null,
          recordatorio_respaldo: true,
        },
        progreso_leccion: [
          {
            perfil_id: p.id,
            leccion_id: "u1-l1",
            estado: "completada",
            mejor_comprension: 80,
            intentos: 1,
            completada_en: "2026-12-03T10:00:00.000Z",
          },
        ],
        sesiones,
        respuestas: sesiones.map((s, i) => ({
          id: `${p.id}-r${i + 1}`,
          sesion_id: s.id,
          pregunta_id: `q${i + 1}`,
          opcion_elegida: 1,
          correcta: true,
        })),
        medallas_perfil: Array.from({ length: p.medallas ?? 1 }, (_, i) => ({
          perfil_id: p.id,
          medalla_id: `m${i + 1}`,
          obtenida_en: "2026-12-03T10:00:00.000Z",
        })),
      };
    }),
    integridad: { algoritmo: "SHA-256", huella: "" },
  };
  return conHuella(archivo);
}

/** Recalcula la huella (para archivos con «huella correcta pero datos imposibles»). */
export function conHuella(archivo: ArchivoRespaldo): ArchivoRespaldo {
  return { ...archivo, integridad: { algoritmo: "SHA-256", huella: huellaDe(archivo) } };
}

export type ArchivoElegido = { name: string; mimeType: string; buffer: Buffer };

export function comoArchivo(
  contenido: ArchivoRespaldo | string | Buffer,
  name = "lectura-respaldo-todos-2026-12-05.json",
): ArchivoElegido {
  const buffer = Buffer.isBuffer(contenido)
    ? contenido
    : Buffer.from(typeof contenido === "string" ? contenido : JSON.stringify(contenido), "utf8");
  return { name, mimeType: "application/json", buffer };
}

export const tituloImportar = (page: Page) =>
  page.getByRole("heading", { name: "Importar respaldo", exact: true });
export const entradaArchivo = (page: Page) => page.locator('input[type="file"]');
export const botonImportar = (page: Page) =>
  page.getByRole("main").getByRole("button", { name: "Importar", exact: true });
export const tarjetaResumen = (page: Page, apodo: string) =>
  page.getByTestId("resumen-perfil").filter({ hasText: apodo });
export const resumenes = (page: Page) => page.getByTestId("resumen-perfil");
export const listo = (page: Page) => page.getByText("¡Listo!", { exact: true }).first();
export const confirmacion = (page: Page) => page.getByRole("alertdialog");
export const botonConfirmar = (dialogo: Locator) =>
  dialogo.getByRole("button", { name: /Reemplazar|Importar|Sí/i });
export const AVISO_RECIENTE = "Tienes progreso más reciente que este archivo";

export const radio = (tarjeta: Locator, nombre: "Reemplazar" | "Guardar como copia" | "Omitir") =>
  tarjeta.getByRole("radio", { name: new RegExp(nombre) });

/** El control para omitir un perfil (radio o casilla «Omitir»), también en perfiles nuevos. */
export const omitir = (tarjeta: Locator) =>
  tarjeta
    .getByRole("radio", { name: /Omitir/ })
    .or(tarjeta.getByRole("checkbox", { name: /Omitir/ }));

/** Desactivado de verdad (disabled) o para lectores de pantalla (aria-disabled). */
export async function desactivado(l: Locator): Promise<boolean> {
  return l.evaluate(
    (e) => (e as HTMLButtonElement).disabled || e.getAttribute("aria-disabled") === "true",
  );
}

/** Abre /importar y espera la pantalla lista. */
export async function abrirImportar(page: Page) {
  await page.goto("/importar");
  await expect(tituloImportar(page)).toBeVisible();
}

/** Elige un archivo con el selector (sin abrir el diálogo del sistema). */
export async function elegirArchivo(page: Page, archivo: ArchivoElegido) {
  await entradaArchivo(page).setInputFiles(archivo);
}

/** Elige un archivo válido y espera a que aparezca el resumen de ese perfil. */
export async function elegirYVerResumen(page: Page, archivo: ArchivoElegido, apodo: string) {
  await elegirArchivo(page, archivo);
  const t = tarjetaResumen(page, apodo);
  await expect(t).toBeVisible();
  return t;
}

export type Volcado = Record<string, Record<string, unknown>[]>;

/** Todas las filas de las cinco tablas, en un orden estable (para comparar bases). */
export async function volcarBase(page: Page): Promise<Volcado> {
  return page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((ok, mal) => {
      const req = indexedDB.open("lectura_datos");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    const salida: Record<string, Record<string, unknown>[]> = {};
    const tablas = ["perfiles", "progreso_leccion", "sesiones", "respuestas", "medallas_perfil"];
    for (const t of tablas) {
      if (!db.objectStoreNames.contains(t)) {
        salida[t] = [];
        continue;
      }
      const filas: Record<string, unknown>[] = await new Promise((ok, mal) => {
        const r = db.transaction(t).objectStore(t).getAll();
        r.onsuccess = () => ok(r.result);
        r.onerror = () => mal(r.error);
      });
      const clave = (f: Record<string, unknown>) =>
        String(f.id ?? `${f.perfil_id}|${f.leccion_id ?? ""}|${f.medalla_id ?? ""}`);
      salida[t] = filas.sort((a, b) => clave(a).localeCompare(clave(b)));
    }
    db.close();
    return salida;
  });
}

/** Cambia campos de un perfil guardado (con la API nativa, como haría otra versión de la app). */
export async function actualizarPerfil(page: Page, id: string, cambios: Record<string, unknown>) {
  await page.evaluate(
    async ({ id, cambios }) => {
      const db: IDBDatabase = await new Promise((ok, mal) => {
        const req = indexedDB.open("lectura_datos");
        req.onsuccess = () => ok(req.result);
        req.onerror = () => mal(req.error);
      });
      const tx = db.transaction("perfiles", "readwrite");
      const almacen = tx.objectStore("perfiles");
      const fila = await new Promise<Record<string, unknown>>((ok, mal) => {
        const r = almacen.get(id);
        r.onsuccess = () => ok(r.result);
        r.onerror = () => mal(r.error);
      });
      almacen.put({ ...fila, ...cambios });
      await new Promise<void>((ok, mal) => {
        tx.oncomplete = () => ok();
        tx.onerror = () => mal(tx.error);
      });
      db.close();
    },
    { id, cambios },
  );
}

/** Agrega una fila de sesión a un perfil guardado. */
export async function agregarSesion(page: Page, fila: Record<string, unknown>) {
  await page.evaluate(async (f) => {
    const db: IDBDatabase = await new Promise((ok, mal) => {
      const req = indexedDB.open("lectura_datos");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    const tx = db.transaction("sesiones", "readwrite");
    tx.objectStore("sesiones").add(f);
    await new Promise<void>((ok, mal) => {
      tx.oncomplete = () => ok();
      tx.onerror = () => mal(tx.error);
    });
    db.close();
  }, fila);
}

/** Cuenta las lecturas del contenido de archivos de más de 10 MB (antes de que cargue la app). */
export async function vigilarLecturasGrandes(page: Page) {
  await page.addInitScript((max) => {
    const w = window as unknown as { __lecturasGrandes: number };
    w.__lecturasGrandes = 0;
    const anotar = (b: unknown) => {
      if (b instanceof Blob && b.size > max) w.__lecturasGrandes++;
    };
    const proto = Blob.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
    for (const m of ["text", "arrayBuffer", "stream", "bytes"]) {
      const original = proto[m];
      if (typeof original !== "function") continue;
      proto[m] = function (this: Blob, ...a: unknown[]) {
        anotar(this);
        return original.apply(this, a);
      };
    }
    const lector = FileReader.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
    for (const m of ["readAsText", "readAsArrayBuffer", "readAsDataURL", "readAsBinaryString"]) {
      const original = lector[m];
      if (typeof original !== "function") continue;
      lector[m] = function (this: FileReader, ...a: unknown[]) {
        anotar(a[0]);
        return original.apply(this, a);
      };
    }
  }, MAX_BYTES);
}

export const lecturasGrandes = (page: Page) =>
  page.evaluate(() => (window as unknown as { __lecturasGrandes: number }).__lecturasGrandes);

/** Deja la app controlada por el Service Worker (para probar sin conexión). */
export async function listoElSw(page: Page) {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
}
