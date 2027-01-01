import Dexie from "dexie";
import { validarApodo } from "../features/perfiles/apodo";
import { AVATARES } from "../features/perfiles/avatares";
import { apodoDeCopia, comoCopia } from "../respaldo/copia";
import {
  type DatosPerfilNuevo,
  type DecisionImportar,
  type ErrorRepositorio,
  MAX_PERFILES,
  type Perfil,
  type Premio,
  type ProgresoLeccion,
  type RegistrosPerfil,
  type RepositorioProgreso,
  type Respuesta,
  type Resultado,
  type ResultadoImportacion,
  type ResultadoJuego,
  type Sesion,
  VERSION_ESQUEMA,
} from "./contratos";
import {
  abrirBase,
  type BaseLectura,
  type FabricaIndexedDB,
  type FilaPerfil,
  TABLAS,
  TABLAS_V1,
} from "./esquema";

export type { FabricaIndexedDB } from "./esquema";

import { CURSO } from "../contenido/curso";
import { esMedalla, MEDALLAS, type MedallaId } from "../contenido/medallas";
import { medallasGanadas } from "../curso/medallas";
import { metaCumplidaAhora, minutosDelDia, XP_META } from "../curso/meta";
import { actualizarRacha } from "../curso/racha";
import { type Actividad, xpDeActividad } from "../curso/xp";
import { diaLocal } from "./dia";
import { normalizarApodo } from "./normalizar";

/** Id del texto del test del punto de partida (src/contenido/textos.json). */
const TEXTO_PUNTO_DE_PARTIDA = "test-inicial";

/**
 * El punto de partida entre las lecturas de un perfil: el test inicial más reciente. El test final
 * (Unidad 8) también es `es_test`, por eso se mira el texto. Lo usan `obtenerPuntoDePartida` y las
 * medallas, para que nunca se separen.
 */
function puntoDePartida(sesiones: Sesion[]): Sesion | null {
  const tests = sesiones
    .filter((x) => x.es_test === true && x.texto_id === TEXTO_PUNTO_DE_PARTIDA)
    .sort((a, b) => String(b.creado_en).localeCompare(String(a.creado_en)));
  return tests[0] ?? null;
}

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

/** Las filas de progreso de un perfil (clave compuesta perfil + lección). */
const filasDeProgreso = (db: BaseLectura, perfilId: string) =>
  db.progreso_leccion
    .where("[perfil_id+leccion_id]")
    .between([perfilId, Dexie.minKey], [perfilId, Dexie.maxKey]);

/** Las medallas de un perfil (clave compuesta perfil + medalla). */
const filasDeMedallas = (db: BaseLectura, perfilId: string) =>
  db.medallas_perfil
    .where("[perfil_id+medalla_id]")
    .between([perfilId, Dexie.minKey], [perfilId, Dexie.maxKey]);

/** Lee una fila guardada (o importada de un respaldo viejo) con valores seguros. */
function aProgreso(fila: Record<string, unknown>): ProgresoLeccion {
  const estado = fila.estado;
  return {
    perfil_id: String(fila.perfil_id),
    leccion_id: String(fila.leccion_id),
    estado: estado === "completada" || estado === "en_curso" ? estado : "bloqueada",
    mejor_comprension: typeof fila.mejor_comprension === "number" ? fila.mejor_comprension : null,
    intentos: typeof fila.intentos === "number" ? fila.intentos : 0,
    completada_en: typeof fila.completada_en === "string" ? fila.completada_en : null,
  };
}

/**
 * Marca una lección como completada: suma un intento, guarda la mayor comprensión y la fecha de la
 * primera vez. Se llama DENTRO de una transacción de escritura. Devuelve si ya estaba completada.
 */
async function marcarCompletada(
  db: BaseLectura,
  perfil: FilaPerfil,
  leccionId: string,
  comprension: number | null,
  cuando: string,
): Promise<{ yaCompletada: boolean }> {
  const previa = await db.progreso_leccion.get([perfil.id, leccionId]);
  const antes = previa ? aProgreso(previa) : null;
  const fila: ProgresoLeccion = {
    perfil_id: perfil.id,
    leccion_id: leccionId,
    estado: "completada",
    mejor_comprension: mayorComprension(antes?.mejor_comprension ?? null, comprension),
    intentos: (antes?.intentos ?? 0) + 1,
    completada_en: antes?.completada_en ?? cuando,
  };
  await db.progreso_leccion.put(fila);
  return { yaCompletada: antes?.estado === "completada" };
}

/**
 * Un intento sin aprobar (D-43): suma un intento y guarda la mayor comprensión; si la lección no
 * estaba completada, queda en curso. Se llama DENTRO de una transacción de escritura.
 */
async function marcarIntento(
  db: BaseLectura,
  perfil: FilaPerfil,
  leccionId: string,
  comprension: number | null,
): Promise<void> {
  const previa = await db.progreso_leccion.get([perfil.id, leccionId]);
  const antes = previa ? aProgreso(previa) : null;
  const completada = antes?.estado === "completada";
  const fila: ProgresoLeccion = {
    perfil_id: perfil.id,
    leccion_id: leccionId,
    estado: completada ? "completada" : "en_curso",
    mejor_comprension: mayorComprension(antes?.mejor_comprension ?? null, comprension),
    intentos: (antes?.intentos ?? 0) + 1,
    completada_en: completada ? (antes?.completada_en ?? null) : null,
  };
  await db.progreso_leccion.put(fila);
}

/**
 * Anota la actividad del día (la usan la racha y los avisos de respaldo), suma la XP y actualiza
 * la racha (Bolt 023). Se llama DENTRO de la transacción de escritura, con el perfil recién leído.
 */
async function premiar(
  db: BaseLectura,
  perfil: FilaPerfil,
  cuando: string,
  actividad: Actividad | null,
  duracionMs: number,
): Promise<Premio> {
  const xp = actividad ? xpDeActividad(actividad) : 0;
  // La meta del día (Bolt 024): los minutos ya incluyen esta actividad, recién escrita.
  const hoy = diaLocal(cuando);
  const actividades = await actividadesDelPerfil(db, perfil.id);
  const despues = minutosDelDia(actividades, hoy);
  const antes = Math.floor(
    Math.max(0, msDelDia(actividades, hoy) - Math.max(0, duracionMs)) / 60_000,
  );
  const meta_min = perfil.meta_diaria_min;
  const yaCumplida = (perfil.meta_cumplida_dia ?? null) === hoy;
  const cumplida = metaCumplidaAhora(antes, despues, meta_min, yaCumplida);
  const racha = actualizarRacha(
    {
      racha_actual: perfil.racha_actual,
      racha_maxima: perfil.racha_maxima,
      ultima_actividad: perfil.ultima_actividad,
      gracia_usada_semana: perfil.gracia_usada_semana,
    },
    hoy,
  );
  const xp_total = perfil.xp_total + xp + (cumplida ? XP_META : 0);
  await db.perfiles.update(perfil.id, {
    xp_total,
    ...(cumplida ? { meta_cumplida_dia: hoy } : {}),
    racha_actual: racha.racha_actual,
    racha_maxima: racha.racha_maxima,
    ultima_actividad: racha.ultima_actividad,
    gracia_usada_semana: racha.gracia_usada_semana,
  });
  return {
    xp_ganado: xp,
    xp_total,
    racha_actual: racha.racha_actual,
    racha_subio: racha.subio,
    uso_gracia: racha.usoGracia,
    meta: { minutos_hoy: despues, meta_min, cumplida_ahora: cumplida },
    // Las de racha se miran con la racha ya actualizada, en la misma transacción.
    medallas_nuevas: await darMedallas(db, perfil.id, racha.racha_maxima, cuando),
  };
}

/**
 * Escribe las medallas que el perfil ya cumple y todavía no tiene (Bolt 025), con `obtenida_en` =
 * `cuando`. Nunca repite ni borra una. Se llama DENTRO de una transacción de escritura.
 */
async function darMedallas(
  db: BaseLectura,
  perfilId: string,
  rachaMaxima: number,
  cuando: string,
): Promise<MedallaId[]> {
  // Las sesiones importadas pueden traer campos opcionales: medallasGanadas compara de forma
  // estricta (=== true, === false, ?? 0) a propósito, así que un campo que falta no gana nada.
  const sesiones = (await db.sesiones.where("perfil_id").equals(perfilId).toArray()) as Sesion[];
  const progreso = (await filasDeProgreso(db, perfilId).toArray()).map(aProgreso);
  const ganadas = medallasGanadas(
    { sesiones, progreso, racha_maxima: rachaMaxima, puntoDePartida: puntoDePartida(sesiones) },
    CURSO,
  );
  const tiene = new Set(
    (await filasDeMedallas(db, perfilId).toArray()).map((f) => String(f.medalla_id)),
  );
  const nuevas = ganadas.filter((id) => !tiene.has(id));
  if (nuevas.length > 0)
    await db.medallas_perfil.bulkAdd(
      nuevas.map((medalla_id) => ({ perfil_id: perfilId, medalla_id, obtenida_en: cuando })),
    );
  return nuevas;
}

type ConDuracion = { creado_en: string; duracion_ms: number };

/** Las lecturas y los juegos de un perfil, como actividades con su duración (Bolt 024). */
async function actividadesDelPerfil(db: BaseLectura, perfilId: string): Promise<ConDuracion[]> {
  const sesiones = await db.sesiones.where("perfil_id").equals(perfilId).toArray();
  const juegos = await db.resultados_juego.where("perfil_id").equals(perfilId).toArray();
  return [
    ...sesiones.map((x) => ({ creado_en: String(x.creado_en), duracion_ms: Number(x.tiempo_ms) })),
    ...juegos.map((x) => ({ creado_en: String(x.creado_en), duracion_ms: Number(x.duracion_ms) })),
  ].filter((a) => Number.isFinite(a.duracion_ms));
}

/** Los milisegundos de práctica de `hoy`, sin redondear. */
function msDelDia(actividades: ConDuracion[], hoy: string): number {
  let ms = 0;
  for (const a of actividades)
    if (diaLocal(a.creado_en) === hoy && a.duracion_ms > 0) ms += a.duracion_ms;
  return ms;
}

/** La mejor comprensión entre la guardada y la nueva; null no cuenta. */
function mayorComprension(antes: number | null, nueva: number | null): number | null {
  if (antes === null) return nueva;
  if (nueva === null) return antes;
  return Math.max(antes, nueva);
}

/** Borra un perfil y todas sus filas. Se llama DENTRO de una transacción de escritura. */
async function borrarConFilas(db: BaseLectura, id: string): Promise<void> {
  const sesiones = await db.sesiones.where("perfil_id").equals(id).primaryKeys();
  if (sesiones.length > 0) await db.respuestas.where("sesion_id").anyOf(sesiones).delete();
  await db.sesiones.where("perfil_id").equals(id).delete();
  await filasDeProgreso(db, id).delete();
  await db.medallas_perfil
    .where("[perfil_id+medalla_id]")
    .between([id, Dexie.minKey], [id, Dexie.maxKey])
    .delete();
  await db.resultados_juego.where("perfil_id").equals(id).delete();
  await db.perfiles.delete(id);
}

/** Perfil sin el campo interno; los de versiones anteriores reciben los campos nuevos por defecto. */
const aPerfil = ({ apodo_normalizado: _interno, ...perfil }: FilaPerfil): Perfil => ({
  ...perfil,
  meta_cumplida_dia: perfil.meta_cumplida_dia ?? null,
});

type BaseExistente = { version: number; tablas: string[] };

/**
 * Lee la versión y las tablas de la base con la API nativa, sin crear ni modificar nada. Dexie 4
 * abre (y sube de versión) una base más nueva que la suya, y completa por su cuenta una base a la
 * que le faltan tablas; las dos cosas romperían la regla de «nunca tocar unos datos que no se
 * entienden». Devuelve versión 0 si la base no existe todavía.
 */
function baseExistente(fabrica: IDBFactory | null, nombre: string): Promise<BaseExistente> {
  return new Promise((resolver, rechazar) => {
    if (!fabrica) {
      rechazar(new ErrorDeRegla("no_disponible"));
      return;
    }
    const peticion = fabrica.open(nombre);
    let existia = true;
    peticion.onupgradeneeded = () => {
      existia = false; // la base no existía: se cancela para no dejar una base vacía
      peticion.transaction?.abort();
    };
    peticion.onsuccess = () => {
      const { version, objectStoreNames } = peticion.result;
      const tablas = [...objectStoreNames];
      peticion.result.close();
      resolver(existia ? { version, tablas } : { version: 0, tablas: [] });
    };
    peticion.onerror = () => {
      if (!existia) resolver({ version: 0, tablas: [] });
      else rechazar(peticion.error);
    };
  });
}

/**
 * ¿Hay otra conexión que no suelta la base? Se pide abrirla con una versión mayor y la subida se
 * cancela siempre: si nadie bloquea, la base queda igual; si alguien bloquea, la petición queda en
 * espera y, cuando por fin pase, también se cancela (nunca cambia nada después).
 */
function hayBloqueo(fabrica: IDBFactory, nombre: string, version: number): Promise<boolean> {
  return new Promise((resolver) => {
    const peticion = fabrica.open(nombre, version + 1);
    peticion.onblocked = () => resolver(true);
    peticion.onupgradeneeded = () => peticion.transaction?.abort();
    peticion.onsuccess = () => {
      peticion.result.close();
      resolver(false);
    };
    peticion.onerror = () => resolver(false);
  });
}

/**
 * Borra la base. Se llama solo después de `hayBloqueo`: si aun así llega un `blocked` (una pestaña
 * de la app que abrió justo entre medio), se espera, porque Dexie suelta la base sola al recibir el
 * aviso. No se responde «bloqueado» aquí: el borrado ya está en camino y decir «sin cambios» sería
 * falso.
 */
function borrarBase(fabrica: IDBFactory, nombre: string): Promise<void> {
  return new Promise((resolver, rechazar) => {
    const peticion = fabrica.deleteDatabase(nombre);
    peticion.onsuccess = () => resolver();
    peticion.onerror = () => rechazar(peticion.error);
  });
}

export type Repositorio = RepositorioProgreso & { cerrar(): void };

/** El IndexedDB del navegador, si existe. */
function fabricaDelNavegador(): FabricaIndexedDB | null {
  return typeof indexedDB === "undefined" || typeof IDBKeyRange === "undefined"
    ? null
    : { indexedDB, IDBKeyRange };
}

export function crearRepositorio(
  opciones: {
    nombreBase?: string;
    /** Por defecto, la del navegador. El modo temporal pasa una en memoria. */
    fabrica?: FabricaIndexedDB;
  } = {},
): Repositorio {
  const nombreBase = opciones.nombreBase ?? NOMBRE_BASE;
  const fabrica = opciones.fabrica ?? fabricaDelNavegador();
  let base: BaseLectura | null = null;

  /** Abre la base (o la reabre si se cerró) y comprueba que sea de esta versión y esté completa. */
  async function abrirUnaVez(): Promise<BaseLectura> {
    const actual = base ?? abrirBase(nombreBase, fabrica ?? undefined);
    base = actual;
    try {
      if (!actual.isOpen()) {
        // Dexie guarda la versión del esquema multiplicada por 10 en IndexedDB.
        const existente = await baseExistente(fabrica?.indexedDB ?? null, nombreBase);
        if (existente.version > VERSION_ESQUEMA * 10) throw new ErrorDeRegla("version_desconocida");
        // Una base v1 (versión nativa 10) se sube a v2; debe tener al menos las tablas de la v1.
        const esperadas: readonly string[] = existente.version <= 10 ? TABLAS_V1 : TABLAS;
        if (existente.version > 0 && !esperadas.every((t) => existente.tablas.includes(t)))
          throw new ErrorDeRegla("base_danada");
        await actual.open();
      }
      const almacenes = actual.backendDB().objectStoreNames;
      if (!TABLAS.every((t) => almacenes.contains(t))) throw new ErrorDeRegla("base_danada");
      return actual;
    } catch (e) {
      // Se descarta la conexión fallida; nunca se borra ni se modifica nada de lo guardado.
      actual.close();
      if (base === actual) base = null;
      // Chrome, con los datos del sitio bloqueados, responde al abrir «UnknownError: The user
      // denied permission…»: para la persona es lo mismo que un navegador que no deja guardar.
      // Solo ese caso y solo al abrir: un UnknownError por una base dañada en el disco no se
      // confunde con «no deja guardar».
      const { name, message } = (e ?? {}) as { name?: string; message?: string };
      if (name === "UnknownError" && /denied|permission/i.test(message ?? ""))
        throw new ErrorDeRegla("no_disponible");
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

  /** Convierte cualquier fallo en un `Resultado`: hacia las pantallas nunca sale una excepción. */
  async function capturar<T>(operacion: () => Promise<T>): Promise<Resultado<T>> {
    try {
      return { ok: true, valor: await operacion() };
    } catch (e) {
      return { ok: false, error: clasificar(e) };
    }
  }

  const ejecutar = <T>(operacion: (db: BaseLectura) => Promise<T>) =>
    capturar(async () => operacion(await abrir()));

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
          meta_cumplida_dia: null,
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

    actualizarPreferencias: (perfilId, cambios) =>
      ejecutar((db) =>
        db.transaction("rw", db.perfiles, async () => {
          const c = cambios as Record<string, unknown>;
          // Solo estas claves y estos valores; cualquier otra clave se ignora.
          const validos: Record<string, readonly unknown[]> = {
            genero_preferido: ["misterio", "aventura", "ciencia_ficcion", "mezclar"],
            meta_diaria_min: [5, 10, 15, 20],
            tamano_letra: ["pequena", "normal", "grande"],
          };
          const limpio: Record<string, unknown> = {};
          for (const [k, lista] of Object.entries(validos))
            if (k in c) {
              if (!lista.includes(c[k])) throw new ErrorDeRegla("preferencia_invalida");
              limpio[k] = c[k];
            }
          const fila = await db.perfiles.get(perfilId);
          if (!fila) throw new ErrorDeRegla("perfil_inexistente");
          const nueva = { ...fila, ...limpio };
          await db.perfiles.put(nueva);
          return aPerfil(nueva);
        }),
      ),

    tieneProgreso: (id) =>
      ejecutar(async (db) => {
        const fila = await db.perfiles.get(id);
        if (!fila) throw new ErrorDeRegla("perfil_inexistente");
        if (fila.xp_total > 0) return true;
        if ((await db.sesiones.where("perfil_id").equals(id).count()) > 0) return true;
        return (await filasDeProgreso(db, id).count()) > 0;
      }),

    obtenerProgreso: (perfilId) =>
      ejecutar(async (db) => (await filasDeProgreso(db, perfilId).toArray()).map(aProgreso)),

    completarLeccion: (perfilId, leccionId, datos) =>
      ejecutar((db) =>
        db.transaction(
          "rw",
          [db.perfiles, db.progreso_leccion, db.sesiones, db.resultados_juego, db.medallas_perfil],
          async () => {
            const perfil = await db.perfiles.get(perfilId);
            if (!perfil) throw new ErrorDeRegla("perfil_inexistente");
            const { yaCompletada } = await marcarCompletada(
              db,
              perfil,
              leccionId,
              datos.comprension,
              datos.cuando,
            );
            const actividad: Actividad = { tipo: "sin_texto", primeraVez: !yaCompletada };
            return premiar(db, perfil, datos.cuando, actividad, 0);
          },
        ),
      ),

    guardarJuego: (perfilId, resultado) =>
      ejecutar((db) =>
        db.transaction(
          "rw",
          [db.perfiles, db.progreso_leccion, db.sesiones, db.resultados_juego, db.medallas_perfil],
          async () => {
            const perfil = await db.perfiles.get(perfilId);
            if (!perfil) throw new ErrorDeRegla("perfil_inexistente");
            const fila: ResultadoJuego = {
              ...resultado,
              id: crypto.randomUUID(),
              perfil_id: perfilId,
            };
            await db.resultados_juego.add(fila);
            const { yaCompletada } = await marcarCompletada(
              db,
              perfil,
              resultado.leccion_id,
              null,
              resultado.creado_en,
            );
            const actividad: Actividad = { tipo: "sin_texto", primeraVez: !yaCompletada };
            return premiar(db, perfil, resultado.creado_en, actividad, resultado.duracion_ms);
          },
        ),
      ),

    obtenerMedallas: (perfilId) =>
      ejecutar(async (db) => {
        const filas = await filasDeMedallas(db, perfilId).toArray();
        const porId = new Map(
          filas
            .filter((f) => esMedalla(f.medalla_id))
            .map((f) => [f.medalla_id as MedallaId, String(f.obtenida_en ?? "")]),
        );
        return MEDALLAS.filter((m) => porId.has(m.id)).map((m) => ({
          medalla_id: m.id,
          obtenida_en: porId.get(m.id) ?? "",
        }));
      }),

    revisarMedallas: (perfilId) =>
      ejecutar((db) =>
        db.transaction(
          "rw",
          [db.perfiles, db.progreso_leccion, db.sesiones, db.medallas_perfil],
          async () => {
            const perfil = await db.perfiles.get(perfilId);
            if (!perfil) throw new ErrorDeRegla("perfil_inexistente");
            return darMedallas(db, perfilId, perfil.racha_maxima, new Date().toISOString());
          },
        ),
      ),

    obtenerHoy: (perfilId) =>
      ejecutar((db) =>
        db.transaction("r", [db.perfiles, db.sesiones, db.resultados_juego], async () => {
          const perfil = await db.perfiles.get(perfilId);
          if (!perfil) throw new ErrorDeRegla("perfil_inexistente");
          const hoy = diaLocal(new Date().toISOString());
          return {
            minutos_hoy: minutosDelDia(await actividadesDelPerfil(db, perfilId), hoy),
            meta_min: perfil.meta_diaria_min,
          };
        }),
      ),

    guardarLectura: (perfilId, sesion, respuestas, leccion) =>
      ejecutar((db) =>
        db.transaction(
          "rw",
          [
            db.perfiles,
            db.progreso_leccion,
            db.sesiones,
            db.respuestas,
            db.resultados_juego,
            db.medallas_perfil,
          ],
          async () => {
            const perfil = await db.perfiles.get(perfilId);
            if (!perfil) throw new ErrorDeRegla("perfil_inexistente");
            const fila: Sesion = { ...sesion, id: crypto.randomUUID(), perfil_id: perfilId };
            await db.sesiones.add(fila);
            const filas: Respuesta[] = respuestas.map((r) => ({
              ...r,
              id: crypto.randomUUID(),
              sesion_id: fila.id,
            }));
            await db.respuestas.bulkAdd(filas);
            // Una lectura no fiable no cuenta para la mejor comprensión (revisor del lote B).
            const comprension = sesion.fiable ? sesion.comprension_pct : null;
            let actividad: Actividad | null = null;
            if (typeof leccion === "string") {
              // Un id suelto (el test de lectura): lección sin mini test, XP solo la primera vez.
              const { yaCompletada } = await marcarCompletada(
                db,
                perfil,
                leccion,
                comprension,
                sesion.creado_en,
              );
              actividad = { tipo: "sin_texto", primeraVez: !yaCompletada };
            } else if (leccion !== null) {
              if (leccion.aprobada)
                await marcarCompletada(db, perfil, leccion.id, comprension, sesion.creado_en);
              else await marcarIntento(db, perfil, leccion.id, comprension);
              actividad = {
                tipo: "lectura",
                aprobada: leccion.aprobada,
                comprensionPct: sesion.comprension_pct,
              };
            }
            const premio = await premiar(db, perfil, sesion.creado_en, actividad, sesion.tiempo_ms);
            return { sesion: fila, premio };
          },
        ),
      ),

    obtenerUltimaLectura: (perfilId, leccionId) =>
      ejecutar(async (db) => {
        const sesiones = (await db.sesiones
          .where("perfil_id")
          .equals(perfilId)
          .toArray()) as Sesion[];
        const deLaLeccion = sesiones
          .filter((x) => x.leccion_id === leccionId)
          .sort((a, b) => String(b.creado_en).localeCompare(String(a.creado_en)));
        return deLaLeccion[0] ?? null;
      }),

    obtenerPuntoDePartida: (perfilId) =>
      ejecutar(async (db) => {
        const sesiones = (await db.sesiones
          .where("perfil_id")
          .equals(perfilId)
          .toArray()) as Sesion[];
        return puntoDePartida(sesiones);
      }),

    borrarPerfil: (id) =>
      ejecutar(async (db) => {
        await db.transaction(
          "rw",
          [
            db.perfiles,
            db.progreso_leccion,
            db.sesiones,
            db.respuestas,
            db.medallas_perfil,
            db.resultados_juego,
          ],
          async () => {
            if (!(await db.perfiles.get(id))) throw new ErrorDeRegla("perfil_inexistente");
            await borrarConFilas(db, id);
          },
        );
      }),

    leerParaRespaldo: (perfilIds) =>
      ejecutar(async (db) => {
        const ids = [...new Set(perfilIds)];
        // Una sola transacción de solo lectura: el archivo refleja un instante coherente.
        return db.transaction(
          "r",
          [
            db.perfiles,
            db.progreso_leccion,
            db.sesiones,
            db.respuestas,
            db.medallas_perfil,
            db.resultados_juego,
          ],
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
                resultados_juego: (await db.resultados_juego
                  .where("perfil_id")
                  .equals(id)
                  .toArray()) as RegistrosPerfil["resultados_juego"],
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

    importarRespaldo: (informe, decisiones) =>
      ejecutar(async (db) => {
        const tablas = [
          db.perfiles,
          db.progreso_leccion,
          db.sesiones,
          db.respuestas,
          db.medallas_perfil,
          db.resultados_juego,
        ];
        // Todo dentro de una transacción: las comprobaciones miran lo que hay en ESTE momento
        // (otra pestaña pudo cambiar algo desde el resumen) y cualquier fallo deshace todo.
        return db.transaction("rw", tablas, async () => {
          const locales = await db.perfiles.toArray();
          const aBorrar = new Set<string>();
          const aEscribir: {
            registros: RegistrosPerfil;
            como: ResultadoImportacion[number]["como"];
          }[] = [];
          // La copia no puede tomar el apodo de un perfil local ni de otro perfil del archivo que entra.
          const apodosOcupados = [
            ...locales.map((p) => p.apodo),
            ...informe.perfiles
              .filter((p) => {
                const d = decisiones[p.registros.perfil.id] ?? "omitir";
                return d === "importar" || d === "reemplazar";
              })
              .map((p) => p.registros.perfil.apodo),
          ];

          for (const { registros } of informe.perfiles) {
            const decision: DecisionImportar = decisiones[registros.perfil.id] ?? "omitir";
            if (decision === "omitir") continue;
            if (decision === "copia") {
              const apodo = apodoDeCopia(registros.perfil.apodo, apodosOcupados);
              apodosOcupados.push(apodo);
              const copia = comoCopia(registros);
              aEscribir.push({
                registros: { ...copia, perfil: { ...copia.perfil, apodo } },
                como: "copia",
              });
              continue;
            }
            let reemplaza = false;
            if (decision === "reemplazar") {
              const normal = normalizarApodo(registros.perfil.apodo);
              const porId = locales.find((p) => p.id === registros.perfil.id);
              const porApodo = locales.find((p) => p.apodo_normalizado === normal);
              // El archivo apunta a dos perfiles distintos del equipo: no se adivina cuál reemplazar.
              if (porId && porApodo && porId.id !== porApodo.id)
                throw new ErrorDeRegla("apodo_repetido");
              const local = porId ?? porApodo;
              if (local) {
                aBorrar.add(local.id);
                reemplaza = true;
              }
            }
            // Si el perfil a reemplazar ya no estaba (se borró en otra pestaña), entra como nuevo.
            aEscribir.push({ registros, como: reemplaza ? "reemplazado" : "nuevo" });
          }

          const quedan = locales.filter((p) => !aBorrar.has(p.id));
          if (quedan.length + aEscribir.length > MAX_PERFILES)
            throw new ErrorDeRegla("limite_perfiles");
          const idsQuedan = new Set(quedan.map((p) => p.id));
          const apodosQuedan = new Set(quedan.map((p) => p.apodo_normalizado));
          const nuevosIds = new Set<string>();
          for (const { registros } of aEscribir) {
            const normal = normalizarApodo(registros.perfil.apodo);
            if (apodosQuedan.has(normal)) throw new ErrorDeRegla("apodo_repetido");
            apodosQuedan.add(normal);
            if (idsQuedan.has(registros.perfil.id) || nuevosIds.has(registros.perfil.id))
              throw new ErrorDeRegla("conflicto_ids");
            nuevosIds.add(registros.perfil.id);
          }

          for (const id of aBorrar) await borrarConFilas(db, id);

          // Ninguna sesión o respuesta del archivo puede pisar una fila de otro perfil del equipo.
          const idsSesion = aEscribir.flatMap((e) => e.registros.sesiones.map((s) => s.id));
          const idsRespuesta = aEscribir.flatMap((e) => e.registros.respuestas.map((x) => x.id));
          const idsJuego = aEscribir.flatMap((e) => e.registros.resultados_juego.map((x) => x.id));
          const existentes = [
            ...(await db.sesiones.bulkGet(idsSesion)),
            ...(await db.respuestas.bulkGet(idsRespuesta)),
            ...(await db.resultados_juego.bulkGet(idsJuego)),
          ];
          if (existentes.some((f) => f !== undefined)) throw new ErrorDeRegla("conflicto_ids");

          const resultado: ResultadoImportacion = [];
          for (const { registros, como } of aEscribir) {
            const { perfil } = registros;
            await db.perfiles.add({
              ...perfil,
              apodo_normalizado: normalizarApodo(perfil.apodo),
              // Este progreso ya está respaldado en el archivo que se importa.
              ultimo_respaldo: informe.exportado_en,
            });
            await db.progreso_leccion.bulkAdd(registros.progreso_leccion);
            await db.sesiones.bulkAdd(registros.sesiones);
            await db.respuestas.bulkAdd(registros.respuestas);
            await db.medallas_perfil.bulkAdd(registros.medallas_perfil);
            await db.resultados_juego.bulkAdd(registros.resultados_juego);
            resultado.push({ apodo: perfil.apodo, como });
          }
          return resultado;
        });
      }),

    // No abre la base antes (puede estar dañada): la borra con la API nativa y crea una vacía.
    reiniciarDatos: () =>
      capturar(async () => {
        if (!fabrica) throw new ErrorDeRegla("no_disponible");
        // La conexión propia se suelta primero; las de otras pestañas de la app (Dexie) se
        // cierran solas al recibir el aviso de cambio de versión.
        base?.close();
        base = null;
        const { version } = await baseExistente(fabrica.indexedDB, nombreBase);
        if (version > 0) {
          if (await hayBloqueo(fabrica.indexedDB, nombreBase, version))
            throw new ErrorDeRegla("bloqueado");
          await borrarBase(fabrica.indexedDB, nombreBase);
        }
        // Se intenta dejar creada la base nueva y vacía. Si eso falla, la respuesta sigue siendo
        // «borrada» (es la verdad); la operación siguiente informará su propio error.
        await abrir().catch(() => undefined);
      }),

    cerrar() {
      base?.close();
      base = null;
    },
  };
}
