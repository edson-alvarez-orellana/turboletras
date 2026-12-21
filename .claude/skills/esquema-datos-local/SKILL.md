---
name: esquema-datos-local
description: Úsala siempre que se cree o cambie una entidad persistente (tabla de Dexie, campo de un perfil, formato del respaldo). Guía para versionar el esquema, migrar sin perder datos, devolver errores sin lanzar y mantener el respaldo al día.
---

# Esquema de datos local (Dexie / IndexedDB)

Rol: **@Builder** (con **@QA** escribiendo antes las pruebas). Los datos viven **solo en el dispositivo** y los usuarios ya los tienen: un cambio mal hecho **pierde progreso real**. Fuente de verdad: `docs/plan-tecnico.md` (secciones 5 y 5.4) y el plan del Bolt.

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Tipos y constantes (`Perfil`, `Resultado`, `VERSION_ESQUEMA`, `MAX_PERFILES`) | `src/datos/contratos.ts` |
| Tablas, índices y versiones de Dexie | `src/datos/esquema.ts` |
| Acceso a datos (único punto; las pantallas no tocan Dexie) | `src/datos/repositorio.ts` |
| Nombre de la base | `NOMBRE_BASE` = `lectura_datos`. **No cambia nunca** (cambiarlo deja los datos fuera de alcance) |

## Antes de cambiar el esquema

1. Confirma que el plan aprobado del Bolt incluye el cambio. Si el modelo cambia, **Edson lo aprueba** (checkpoint 1) y se actualiza `docs/plan-tecnico.md`.
2. Un cambio de campos o índices **no edita la versión existente**: se añade `this.version(N+1).stores({...}).upgrade(tx => ...)` en `esquema.ts` y se sube `VERSION_ESQUEMA`. Dexie guarda la versión multiplicada por 10 en IndexedDB.
3. La función `upgrade` rellena los campos nuevos de las filas viejas (valores por defecto) y **nunca borra datos**.
4. Agrega el campo al contrato `Perfil` (o al tipo que corresponda) y a la fila interna; los campos internos (como `apodo_normalizado`) no salen del repositorio ni van al respaldo.

## Pruebas obligatorias (con `fake-indexeddb`)

- **Migración:** crea una base con cada versión ya publicada (sembrada con datos reales de esa versión), ábrela con el esquema nuevo y comprueba que **no se pierde ninguna fila** y que los campos nuevos tienen su valor por defecto.
- **Versión desconocida:** una base de versión mayor devuelve `version_desconocida` y **no se modifica** (Dexie 4 subiría la versión por su cuenta: por eso `versionExistente` revisa antes con la API nativa).
- **Base dañada** (faltan tablas), **cuota llena** y **no disponible**: el repositorio devuelve el error, **no lanza** y no escribe.
- **Concurrencia:** las reglas (límite, apodo repetido) se comprueban **dentro de la transacción** que escribe; se prueban dos operaciones a la vez y dos instancias (dos pestañas).
- **Borrado:** en una sola transacción sobre todas las tablas del perfil; se siembran datos en todas.

## Reglas del repositorio

- Toda operación devuelve `Resultado<T>`; **nunca** lanza hacia las pantallas.
- Los errores se clasifican por `error.name` (`SecurityError`, `QuotaExceededError`, `VersionError`…) a un código del contrato; lo desconocido es `desconocido`.
- **Nunca se borra nada automáticamente** ante un error: la recuperación la decide la persona (reintentar, importar o reiniciar con confirmación).
- Los textos de error que ve la persona son claros y en español; **sin nombres técnicos** (`DOMException`, `VersionError`…).

## Respaldo (Bolts 010 y 011)

- El archivo declara `version_formato` y `version_esquema`. **Cada vez que cambia el esquema se escribe una migración del archivo** hacia el esquema siguiente y se prueba con un archivo de cada versión publicada.
- El archivo importado es **entrada no confiable**: se valida (zod, tamaño, huella) **antes** de escribir y se aplica en una sola transacción.
- Las tablas nuevas deben quedar incluidas en exportar e importar.

## Al terminar

Corre `npm run check` y actualiza `docs/plan-tecnico.md` (sección 5) si el modelo cambió. Anota en el Bolt qué versiones del esquema existen y desde qué fecha.
