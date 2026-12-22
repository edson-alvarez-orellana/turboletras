import Dexie from "dexie";
import { validarApodo } from "../features/perfiles/apodo";
import { AVATARES } from "../features/perfiles/avatares";
import {
  type DatosPerfilNuevo,
  type ErrorRepositorio,
  MAX_PERFILES,
  type Perfil,
  type RegistrosPerfil,
  type RepositorioProgreso,
  type Resultado,
  VERSION_ESQUEMA,
} from "./contratos";
import { abrirBase, type BaseLectura, type FilaPerfil, TABLAS } from "./esquema";
import { normalizarApodo } from "./normalizar";

/** Nombre de la base. No cambia nunca, aunque cambie el nombre de la app (P-01). */
export const NOMBRE_BASE = "lectura_datos";

/** Error propio con un código del contrato; se convierte en `Resultado` antes de salir. */
class ErrorDeRegla extends Error {
  constructor(readonly codigo: ErrorRepositorio) {
    super(codigo);
  }
}

function clasificar(e: unknown): ErrorRepositorio {
  if (e instanceof ErrorDeRegla) return e.codigo;
  const { name, inner } = (e ?? {}) as { name?: string; inner?: unknown };
  switch (name) {
    case "SecurityError":
    case "MissingAPIError":
      return "no_disponible";
    case "QuotaExceededError":
      return "cuota_llena";
    case "VersionError":
      return "version_desconocida";
    case "NotFoundError":
    case "InvalidTableError":
    case "SchemaError":
    case "UpgradeError":
      return "base_danada";
    default:
      return inner && inner !== e ? clasificar(inner) : "desconocido";
  }
}

const aPerfil = ({ apodo_normalizado: _interno, ...perfil }: FilaPerfil): Perfil => perfil;

/**
 * Lee la versión de la base con la API nativa, sin crear ni modificar nada. Dexie 4 abre (y sube
 * de versión) una base más nueva que la suya; eso borraría la protección de «no modificar datos de
 * una versión que no entiendo». Devuelve 0 si la base no existe todavía.
 */
function versionExistente(nombre: string): Promise<number> {
  return new Promise((resolver, rechazar) => {
    if (typeof indexedDB === "undefined") {
      rechazar(new ErrorDeRegla("no_disponible"));
      return;
    }
    const peticion = indexedDB.open(nombre);
    let existia = true;
    peticion.onupgradeneeded = () => {
      existia = false; // la base no existía: se cancela para no dejar una base vacía
      peticion.transaction?.abort();
    };
    peticion.onsuccess = () => {
      const version = peticion.result.version;
      peticion.result.close();
      resolver(existia ? version : 0);
    };
    peticion.onerror = () => {
      if (!existia) resolver(0);
      else rechazar(peticion.error);
    };
  });
}

export type Repositorio = RepositorioProgreso & { cerrar(): void };

export function crearRepositorio(opciones: { nombreBase?: string } = {}): Repositorio {
  const nombreBase = opciones.nombreBase ?? NOMBRE_BASE;
  let base: BaseLectura | null = null;

  /** Abre la base (o la reabre si se cerró) y comprueba que sea de esta versión y esté completa. */
  async function abrirUnaVez(): Promise<BaseLectura> {
    const actual = base ?? abrirBase(nombreBase);
    base = actual;
    try {
      if (!actual.isOpen()) {
        // Dexie guarda la versión del esquema multiplicada por 10 en IndexedDB.
        if ((await versionExistente(nombreBase)) > VERSION_ESQUEMA * 10)
          throw new ErrorDeRegla("version_desconocida");
        await actual.open();
      }
      const almacenes = actual.backendDB().objectStoreNames;
      if (!TABLAS.every((t) => almacenes.contains(t))) throw new ErrorDeRegla("base_danada");
      return actual;
    } catch (e) {
      // Se descarta la conexión fallida; nunca se borra ni se modifica nada de lo guardado.
      actual.close();
      if (base === actual) base = null;
      throw e;
    }
  }

  // Varias operaciones a la vez comparten una sola apertura (y un solo fallo).
  let abriendo: Promise<BaseLectura> | null = null;
  function abrir(): Promise<BaseLectura> {
    if (!abriendo) {
      abriendo = abrirUnaVez().finally(() => {
        abriendo = null;
      });
    }
    return abriendo;
  }

  async function ejecutar<T>(operacion: (db: BaseLectura) => Promise<T>): Promise<Resultado<T>> {
    try {
      return { ok: true, valor: await operacion(await abrir()) };
    } catch (e) {
      return { ok: false, error: clasificar(e) };
    }
  }

  return {
    listarPerfiles: () =>
      ejecutar(async (db) => (await db.perfiles.orderBy("creado_en").toArray()).map(aPerfil)),

    obtenerPerfil: (id) =>
      ejecutar(async (db) => {
        const fila = await db.perfiles.get(id);
        return fila ? aPerfil(fila) : null;
      }),

    crearPerfil: (datos: DatosPerfilNuevo) =>
      ejecutar(async (db) => {
        const apodo = validarApodo(datos.apodo);
        if (!apodo.valido) throw new ErrorDeRegla("apodo_invalido");
        if (!AVATARES.some((a) => a.id === datos.avatar)) throw new ErrorDeRegla("avatar_invalido");
        const fila: FilaPerfil = {
          id: crypto.randomUUID(),
          apodo: apodo.apodo,
          apodo_normalizado: normalizarApodo(apodo.apodo),
          avatar: datos.avatar,
          genero_preferido: "mezclar",
          xp_total: 0,
          racha_actual: 0,
          racha_maxima: 0,
          ultima_actividad: null,
          gracia_usada_semana: null,
          meta_diaria_min: 5,
          tamano_letra: "normal",
          tema: "auto",
          creado_en: new Date().toISOString(),
          ultimo_respaldo: null,
          recordatorio_respaldo: true,
        };
        // Las comprobaciones van dentro de la misma transacción que la escritura: así dos
        // creaciones a la vez (también desde dos pestañas) no pasan del límite ni repiten apodo.
        await db.transaction("rw", db.perfiles, async () => {
          if ((await db.perfiles.count()) >= MAX_PERFILES)
            throw new ErrorDeRegla("limite_perfiles");
          const repetidos = await db.perfiles
            .where("apodo_normalizado")
            .equals(fila.apodo_normalizado)
            .count();
          if (repetidos > 0) throw new ErrorDeRegla("apodo_repetido");
          await db.perfiles.add(fila);
        });
        return aPerfil(fila);
      }),

    tieneProgreso: (id) =>
      ejecutar(async (db) => {
        const fila = await db.perfiles.get(id);
        if (!fila) throw new ErrorDeRegla("perfil_inexistente");
        if (fila.xp_total > 0) return true;
        return (await db.sesiones.where("perfil_id").equals(id).count()) > 0;
      }),

    borrarPerfil: (id) =>
      ejecutar(async (db) => {
        await db.transaction(
          "rw",
          [db.perfiles, db.progreso_leccion, db.sesiones, db.respuestas, db.medallas_perfil],
          async () => {
            if (!(await db.perfiles.get(id))) throw new ErrorDeRegla("perfil_inexistente");
            const sesiones = await db.sesiones.where("perfil_id").equals(id).primaryKeys();
            if (sesiones.length > 0)
              await db.respuestas.where("sesion_id").anyOf(sesiones).delete();
            await db.sesiones.where("perfil_id").equals(id).delete();
            await db.progreso_leccion
              .where("[perfil_id+leccion_id]")
              .between([id, Dexie.minKey], [id, Dexie.maxKey])
              .delete();
            await db.medallas_perfil
              .where("[perfil_id+medalla_id]")
              .between([id, Dexie.minKey], [id, Dexie.maxKey])
              .delete();
            await db.perfiles.delete(id);
          },
        );
      }),

    leerParaRespaldo: (perfilIds) =>
      ejecutar(async (db) => {
        const ids = [...new Set(perfilIds)];
        // Una sola transacción de solo lectura: el archivo refleja un instante coherente.
        return db.transaction(
          "r",
          [db.perfiles, db.progreso_leccion, db.sesiones, db.respuestas, db.medallas_perfil],
          async () => {
            const registros: RegistrosPerfil[] = [];
            for (const id of ids) {
              const fila = await db.perfiles.get(id);
              if (!fila) continue;
              const sesiones = await db.sesiones.where("perfil_id").equals(id).toArray();
              const idsSesion = sesiones.map((s) => String(s.id));
              registros.push({
                perfil: aPerfil(fila),
                progreso_leccion: (await db.progreso_leccion
                  .where("[perfil_id+leccion_id]")
                  .between([id, Dexie.minKey], [id, Dexie.maxKey])
                  .toArray()) as RegistrosPerfil["progreso_leccion"],
                sesiones: sesiones as RegistrosPerfil["sesiones"],
                respuestas: (idsSesion.length > 0
                  ? await db.respuestas.where("sesion_id").anyOf(idsSesion).toArray()
                  : []) as RegistrosPerfil["respuestas"],
                medallas_perfil: (await db.medallas_perfil
                  .where("[perfil_id+medalla_id]")
                  .between([id, Dexie.minKey], [id, Dexie.maxKey])
                  .toArray()) as RegistrosPerfil["medallas_perfil"],
              });
            }
            return registros;
          },
        );
      }),

    marcarRespaldo: (perfilIds, cuando) =>
      ejecutar(async (db) => {
        await db.transaction("rw", db.perfiles, async () => {
          for (const id of new Set(perfilIds)) {
            // Un perfil borrado entre medio (otra pestaña) simplemente no se marca.
            await db.perfiles.update(id, { ultimo_respaldo: cuando });
          }
        });
      }),

    cerrar() {
      base?.close();
      base = null;
    },
  };
}
