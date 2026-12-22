# Bolt 010: exportar respaldo

- **UT:** UT-3 (Perfiles, datos y respaldo)
- **Fase:** 4 (perfiles, datos y respaldo), segundo Bolt de cuatro
- **Estado:** Cerrado
- **Rama:** `bolt/010-exportar-respaldo`
- **Fecha de plan:** 2026-12-21
- **Cierre:** 2026-12-21

## 1. Qué se construye

Se puede **guardar un respaldo** del progreso en un archivo: de un perfil o de todos los del dispositivo. El archivo es un JSON versionado con una huella de integridad (formato de [plan-tecnico.md](../plan-tecnico.md), 5.4). Se genera en el navegador, **no sale a ningún servidor**, y se entrega con la hoja de compartir del celular o con una descarga directa. Además, al **borrar un perfil que tiene datos**, el cuadro de confirmación ofrece guardar un respaldo antes (lo que quedó pendiente en el Bolt 009).

Importar el archivo **no** se hace aquí (Bolt 011); hasta entonces el respaldo se puede guardar y revisar, pero todavía no se puede restaurar.

## 2. Cómo se verá funcionando

- En el inicio provisional hay un botón **«Guardar un respaldo»** (pasa a Ajustes cuando exista).
- La pantalla **Respaldo** (según la maqueta del Bolt 005): fecha del último respaldo, qué contiene el archivo, aviso de que la app no lo envía a ningún lado, elección **«Solo este perfil»** o **«Todos los perfiles de este equipo (N)»**, el nombre del archivo (`lectura-respaldo-<apodo>-AAAA-MM-DD.json` o `lectura-respaldo-todos-AAAA-MM-DD.json`) y el botón **«Guardar respaldo»**.
- En el celular se abre la hoja de compartir (Archivos, Drive, WhatsApp…); en el computador se descarga el archivo.
- Al terminar bien, dice **«Respaldo guardado»** y «Último respaldo» pasa a «Hoy». Si cancelas la hoja de compartir, no pasa nada y no se marca como guardado.
- Al borrar un perfil con progreso, el cuadro suma el botón **«Guardar un respaldo antes»**; la confirmación sigue siendo **una sola** y el borrado sigue siendo igual para todos.

## 3. Historias y criterios de aceptación

### Historia 1: Guardar un respaldo de mi perfil o de todos

> Como lector, quiero guardar mi progreso en un archivo, para poder recuperarlo si cambio de celular o se borran los datos del navegador.

**Criterios de aceptación:**

- [x] **Dado** un perfil activo, **cuando** abro «Guardar un respaldo» desde el inicio, **entonces** veo la pantalla Respaldo con el último respaldo («Nunca» si no hay), lo que contiene el archivo, el aviso de que no se envía a ningún lado, la elección de quién y el nombre de archivo sugerido.
- [x] **Dado** la pantalla Respaldo, **cuando** cambio entre «Solo este perfil» y «Todos…», **entonces** el nombre sugerido cambia (`lectura-respaldo-<apodo>-AAAA-MM-DD.json` o `lectura-respaldo-todos-AAAA-MM-DD.json`; el apodo sin tildes, en minúsculas y con guiones; la fecha es la local del dispositivo).
- [x] **Dado** «Solo este perfil», **cuando** pulso «Guardar respaldo», **entonces** se genera un archivo que cumple el formato 5.4 (`formato`, `version_formato` 1, `version_esquema` 1, `exportado_en`, `app`, un solo perfil con sus cinco tablas, `integridad` SHA-256), **sin** el campo interno `apodo_normalizado`.
- [x] **Dado** «Todos…», **cuando** pulso «Guardar respaldo», **entonces** el archivo trae todos los perfiles del dispositivo, cada uno solo con sus propias filas.
- [x] **Dado** un archivo generado, **cuando** se recalcula la huella sobre su contenido (sin `integridad`, con claves en orden fijo), **entonces** coincide; si se cambia un solo carácter del contenido, **ya no** coincide.
- [x] **Dado** un celular que puede compartir archivos, **cuando** pulso «Guardar respaldo», **entonces** se abre la hoja de compartir con el archivo; si el navegador no puede compartir archivos, se **descarga** directamente.
- [x] **Dado** que la entrega termina bien, **cuando** vuelvo a ver la pantalla, **entonces** dice «Respaldo guardado» y el `ultimo_respaldo` de **cada perfil incluido** queda con la fecha-hora de ese momento; los perfiles no incluidos no cambian.
- [x] **Dado** que cancelo la hoja de compartir o la entrega falla, **cuando** vuelvo a la pantalla, **entonces** `ultimo_respaldo` **no** cambia, no se muestra «Respaldo guardado» y (si fue un error, no una cancelación) veo un mensaje claro con «Reintentar».
- [x] **Dado** un perfil recién creado, sin sesiones, **cuando** guardo un respaldo, **entonces** funciona y el archivo contiene el perfil con las listas vacías.
- [x] **Dado** que el navegador no puede calcular la huella (contexto no seguro) o la base falla, **cuando** pulso «Guardar respaldo», **entonces** veo un mensaje claro y no se escribe nada ni se marca como guardado.
- [x] **Dado** que entro a «/respaldo» sin perfil activo, **cuando** carga la pantalla, **entonces** vuelve a la entrada «/».
- [x] **Dado** cualquier archivo generado, **cuando** se valida con el esquema del formato (zod), **entonces** es válido (el esquema que usará el Bolt 011 para importar).

### Historia 2: Guardar un respaldo antes de borrar

> Como lector, quiero que al borrar un perfil con progreso me ofrezcan guardarlo antes, para no perderlo por accidente.

**Criterios de aceptación:**

- [x] **Dado** un perfil **con datos** (XP mayor que 0 o alguna sesión), **cuando** abro «Borrar este perfil», **entonces** el cuadro muestra además el botón «Guardar un respaldo antes»; el foco inicial sigue en Cancelar.
- [x] **Dado** un perfil **sin datos**, **cuando** abro «Borrar este perfil», **entonces** el cuadro es el mismo de antes, sin oferta de respaldo.
- [x] **Dado** el cuadro con la oferta, **cuando** pulso «Guardar un respaldo antes» y la entrega termina bien, **entonces** el cuadro lo dice («Respaldo guardado»), **no** borra nada por sí solo y el borrado se confirma con el mismo botón de siempre.
- [x] **Dado** el cuadro con la oferta, **cuando** cancelo la hoja de compartir o falla la entrega, **entonces** el perfil sigue intacto, el cuadro sigue abierto y puedo reintentar, cancelar o borrar igual.
- [x] **Dado** que no se puede saber si el perfil tiene datos (error al consultar), **cuando** abro el cuadro, **entonces** se ofrece el respaldo igualmente (ante la duda, se ofrece).
- [x] **Dado** el respaldo en curso dentro del cuadro, **cuando** el cuadro está ocupado, **entonces** no se cierra ni se borra hasta que termine (igual que mientras borra).

## 4. Contratos de datos

**Sin cambios de esquema:** `ultimo_respaldo` ya existe en `perfiles` (versión 1 de la base); no hay migración. Contratos nuevos (solo tipos):

```ts
// src/datos/contratos.ts (se añade)
export type RegistrosPerfil = {
  perfil: Perfil; // sin el campo interno apodo_normalizado
  progreso_leccion: unknown[]; // filas de la tabla, con los campos de plan-tecnico 5.1
  sesiones: unknown[];
  respuestas: unknown[];
  medallas_perfil: unknown[];
};

export type Respaldo = {
  formato: "lectura-respaldo";
  version_formato: 1;
  version_esquema: number; // VERSION_ESQUEMA
  exportado_en: string; // ISO 8601, UTC
  app: string; // versión de package.json
  perfiles: RegistrosPerfil[];
  integridad: { algoritmo: "SHA-256"; huella: string }; // hexadecimal en minúsculas
};

export interface RepositorioProgreso {
  // …lo del Bolt 009…
  /** Lee los perfiles indicados en una sola transacción de solo lectura. No escribe nada. */
  leerParaRespaldo(perfilIds: string[]): Promise<Resultado<RegistrosPerfil[]>>;
  /** Marca `ultimo_respaldo` de esos perfiles. Se llama SOLO después de entregar el archivo. */
  marcarRespaldo(perfilIds: string[], cuando: string): Promise<Resultado<void>>;
}
```

(Las filas de las tablas ya están tipadas por el esquema de Dexie; `unknown[]` arriba es solo para no repetirlas en el plan: `@Builder` usa los tipos de fila reales.)

**Esquema del archivo (zod):** vive en `src/respaldo/formato.ts`; define cada campo con tipo y largo máximo (apodo, ids, textos). Es la **única definición** del formato: la usa esta exportación para comprobar su propia salida y la usará el Bolt 011 para validar lo que se importe.

**Módulos nuevos (funciones puras, con pruebas):**

- `src/respaldo/formato.ts`: esquema zod + constantes (`VERSION_FORMATO`).
- `src/respaldo/huella.ts`: `serializarCanonico(valor)` (claves ordenadas de forma recursiva), `calcularHuella(respaldo sin integridad)` (SHA-256 con `crypto.subtle`, hexadecimal), `verificarHuella(respaldo)`.
- `src/respaldo/armar.ts`: `armarRespaldo(registros, ahora, versionApp)` devuelve el objeto completo con su huella.
- `src/respaldo/nombre.ts`: `nombreArchivo(apodo | "todos", fecha)`.
- `src/respaldo/entregar.ts`: `entregarArchivo(nombre, texto)` devuelve `"compartido" | "descargado" | "cancelado"` o un error; usa `navigator.canShare/share` con archivo si se puede, y si no, `Blob` + enlace `download` (con `URL.revokeObjectURL`).
- `src/features/respaldo/Respaldo.tsx` (pantalla) y `useGuardarRespaldo.ts` (la secuencia: leer → armar → validar → entregar → marcar), que también usa el cuadro de borrar.

Las pantallas no tocan Dexie: usan `leerParaRespaldo` y `marcarRespaldo` del repositorio (que nunca lanza, devuelve `Resultado`).

## 5. Fuera de alcance

- **Importar** el archivo (Bolt 011) y «Ya tengo un respaldo» sigue llevando a «Esto llega pronto».
- **Modo de recuperación** y cuota llena (Bolt 012).
- **Recordatorio de respaldo** a los 14 días y su interruptor: necesita la ruta del curso y Ajustes (se hace cuando existan).
- **Ajustes y Perfil:** el botón vive en el inicio provisional y se mueve a Ajustes cuando exista.
- Cifrar el archivo (decisión ya tomada: no se cifra, no hay datos sensibles).
- Migrar archivos de versiones anteriores: aún no hay otra versión; llega con el primer cambio de esquema.

## 6. Decisiones pendientes para Edson

1. **¿Cuándo se marca «Respaldo guardado»?** Con la hoja de compartir del celular se marca cuando termina sin cancelar. Con la **descarga directa** (computador) el navegador no avisa si de verdad guardaste el archivo; se marca cuando la descarga se inicia. Es lo mejor que permite el navegador. *Recomendado: aceptarlo así.*
2. **Instalar `zod`** (ya está en la lista aprobada, [ai-dlc.md](../ai-dlc.md) 8.2). Se instala ahora porque el esquema del formato es el contrato del archivo y conviene definirlo una sola vez, comprobar con él cada archivo que se genere y reutilizarlo al importar. Agrega unos pocos kilobytes a la app. *Recomendado: aprobar.*

Ya decidido y que aplico salvo que digas otra cosa: el respaldo desde «Borrar» se hace **dentro del mismo cuadro** (sin salir de él), y el botón de respaldo vive en el inicio provisional hasta que exista Ajustes.

## 7. Dependencias nuevas

- **`zod`** (dependencia, ya en la lista aprobada): validación del formato del archivo. Se corre `npm audit` al instalar y se informa si aparece algo.

Nada más: la huella usa `crypto.subtle` del navegador y la entrega usa `navigator.share` / `Blob`, ambos nativos.

## 8. Plan de pruebas

`@QA` escribe las pruebas **antes** de que `@Builder` implemente (D-31).

| Criterio | Tipo | Cubre |
|---|---|---|
| Serialización canónica: mismo contenido con otro orden de claves da el mismo texto; anidados | unitaria | Historia 1 (huella) |
| Huella: coincide al recalcular; un carácter cambiado la rompe; valor conocido de SHA-256 | unitaria | Historia 1 |
| `armarRespaldo`: estructura de 5.4, sin `apodo_normalizado`, un perfil y varios, listas vacías | unitaria | Historia 1 |
| El archivo generado pasa el esquema zod; rechaza `formato` distinto, versión de formato futura, textos demasiado largos, tipos incorrectos | unitaria | Historia 1 |
| `nombreArchivo`: apodo con tildes, mayúsculas, espacios, símbolos y emojis; fecha local; «todos» | unitaria | Historia 1 |
| `leerParaRespaldo` con `fake-indexeddb`: solo filas del perfil pedido, perfil inexistente, sin escribir nada | unitaria | Historia 1 |
| `marcarRespaldo`: solo los perfiles indicados; perfil borrado entre medio no rompe | unitaria | Historia 1 |
| `entregarArchivo`: comparte si `canShare`; descarga si no; `AbortError` = cancelado (no error); otro error = error; se libera la URL | unitaria (con simulacros del navegador) | Historia 1 |
| Secuencia: no se marca si la entrega falla o se cancela; sí si termina; error de huella (sin `crypto.subtle`) no escribe nada | unitaria | Historia 1 |
| Pantalla Respaldo: contenido, elección de quién, nombre sugerido, «Respaldo guardado», «Nunca» → «Hoy», sin perfil activo → «/» | E2E | Historia 1 |
| Descarga real en Chromium: el archivo descargado es JSON válido, trae el perfil creado y su huella se verifica | E2E | Historia 1 |
| Respaldo de todos con dos perfiles | E2E | Historia 1 |
| Cuadro de borrar: oferta solo con datos; sin datos igual que antes; respaldo no borra; cancelar la entrega deja todo; foco y bloqueo mientras ocupa | E2E | Historia 2 |
| Guardia de privacidad sigue en verde (la descarga usa `blob:`, no pide nada fuera) | unitaria | Privacidad |

Casos borde obligatorios ([../ai-dlc.md](../ai-dlc.md), 7.1): perfil sin datos, apodo con caracteres raros en el nombre del archivo, ocho perfiles a la vez, doble toque en «Guardar respaldo» (un solo archivo), entrega cancelada, sin conexión (debe funcionar igual), y sin IndexedDB (mensaje claro).

## 9. Cómo probarlo (para el checkpoint 2)

En el computador, con la versión compilada que yo te levanto:
1. Crea un perfil, entra a «Guardar un respaldo», elige «Solo este perfil» y guarda. Se descarga un archivo `lectura-respaldo-<apodo>-AAAA-MM-DD.json`; ábrelo con el Bloc de notas: es texto legible, con tu apodo y avatar, y **sin** correo ni nada más.
2. La pantalla dice «Respaldo guardado» y el último respaldo, «Hoy».
3. Crea un segundo perfil y guarda el respaldo de «Todos»: el archivo trae los dos.
4. En «Borrar este perfil» de uno **sin datos**, el cuadro es el de siempre. (Con datos se verá la oferta cuando exista el curso; yo lo compruebo con pruebas automáticas que simulan progreso.)

En el celular (después de fusionar): guarda un respaldo y comprueba que se abre la hoja de compartir y que puedes guardarlo en Archivos o enviarlo. Si cancelas, el último respaldo no debe cambiar.

Yo, antes de pedirte la aprobación, corro `npm run check` completo y te muestro el resultado en una tabla, junto con lo que diga el revisor.

---

## Resultado *(se completa al cerrar)*

- **Plan aprobado por Edson (checkpoint 1):** 2026-12-21, con las dos decisiones recomendadas (marcar el respaldo al terminar la entrega e instalar `zod`).
- **Arnés (`npm run check`):** en verde: 375 pruebas unitarias y 136 E2E, tipos y Biome sin errores (siguen los 6 avisos CSS); `npm audit --audit-level=high` sin avisos altos. `zod` 4.6.7 instalado.
- **`@QA` primero (D-31):** escribió las pruebas antes de implementar. Luego corrigió defectos de sus propias pruebas (un temporizador que contaminaba otra prueba, un `mockReset` que hacía fallar una prueba correcta, un espía que no veía las transacciones de Dexie, un clic sobre un botón `aria-disabled`, texto en mayúsculas y tipos). No se tocó producción para que pasaran.
- **Hallazgo técnico (CSP):** `zod` 4 intenta compilar validadores con `new Function`, y la política de seguridad de la app (sin `eval`) lo bloquea y lo registra como violación. Se desactivó con `z.config({ jitless: true })` en `src/respaldo/formato.ts`; la prueba de cabeceras (`e2e/cabeceras.spec.ts`) lo detectó.
- **Causa del error intermitente de Vitest (resuelto):** pasaba cuando el directorio de trabajo del terminal se escribía `d:` (minúscula) en vez de `D:`; Vitest cargaba los módulos dos veces («failed to find the current suite» / «reading 'config'»). Con `cd "D:/..."` pasa siempre. Esto reemplaza la nota «sin causa conocida» del Bolt 009.
- **Hallazgos del revisor:** sin bloqueantes. Se aplicaron 3 sugerencias (reiniciar el aviso «Respaldo guardado» al cerrar el cuadro de borrar y al cambiar la elección; esperar a la lista de perfiles antes de guardar). Quedan:
  - **Para probar en el celular:** `navigator.share` se llama tras leer la base y calcular la huella; Safari en iPhone puede exigir un toque reciente y rechazarlo (`NotAllowedError`). Hoy eso se muestra como error con «Reintentar». Si pasa en tu iPhone, se cambia a caer en la descarga.
  - **Para el Bolt 011 (importar):** verificar la huella sobre el JSON crudo, no sobre el objeto ya procesado por zod (que descarta claves desconocidas); añadir comprobaciones cruzadas (`perfil_id` de cada fila igual al `perfil.id` de su bloque, `sesion_id` existente en ese perfil, sin perfiles repetidos); volver a pasar el apodo por `validarApodo` (el esquema admite 60 caracteres y la app 16); el orden de claves de la huella es el de `sort()` de JavaScript (unidades UTF-16).
  - **Opcional:** una prueba E2E con la CSP real que haga un respaldo (hoy `jitless` solo lo vigila la prueba de cabeceras de forma indirecta).
- **Fallo en CI tras aprobar (corregido antes de fusionar):** en GitHub, la prueba «la confirmación es la misma con y sin datos» leyó el cuadro de borrar antes de que apareciera «Guardar un respaldo antes», que se mostraba un instante después de abrirlo. Además de la carrera, eso movía «Borrar» justo cuando alguien iba a tocar. Ahora se consulta si el perfil tiene datos **antes** de abrir el cuadro, que aparece completo. Arnés en verde y las pruebas de borrar repetidas 5 veces (165 de 165).
- **Prueba en el computador:** pasó (2026-12-21). **Pendiente tras fusionar:** probar en el celular (hoja de compartir; en iPhone, ver el riesgo anotado arriba).
- **Aprobación de Edson (checkpoint 2):** 2026-12-21.
- **Commit o PR:** Pull Request #6, commit `1eb605d` en `main`.
