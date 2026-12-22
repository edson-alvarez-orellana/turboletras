# Bolt 011: importar respaldo

- **UT:** UT-3 (Perfiles, datos y respaldo)
- **Fase:** 4 (perfiles, datos y respaldo), tercer Bolt de cuatro
- **Estado:** Cerrado
- **Rama:** `bolt/011-importar-respaldo`
- **Fecha de plan:** 2026-12-22
- **Cierre:** *(pendiente)*

## 1. Qué se construye

Se puede **recuperar el progreso desde un archivo de respaldo** (el que genera el Bolt 010): elegir el archivo, ver un **resumen antes de tocar nada** y decidir qué hacer con cada perfil. Si el perfil ya existe en el equipo, se elige **Reemplazar**, **Guardar como copia** u **Omitir**. Todo entra **en una sola transacción**: o entra completo o no entra nada.

El archivo es una **entrada no confiable** ([plan-tecnico.md](../plan-tecnico.md), 5.4 y 9): se revisa entero (tamaño, formato, versión, huella, estructura y coherencia interna) **antes de escribir**. Con esto se cumple el «Hecho cuando» de la fase 4: exportar en un dispositivo e importar en otro limpio recupera todo.

## 2. Cómo se verá funcionando

- «Ya tengo un respaldo» (Bienvenida y «¿Quién eres?») e «Importar un respaldo» (pantalla Respaldo) llevan a la pantalla **Importar respaldo** (según la maqueta del Bolt 005), que reemplaza a «Esto llega pronto».
- Botón **«Elegir el archivo de respaldo»**. Al elegirlo, la app lo revisa y muestra:
  - si es válido, el **resumen** de cada perfil: avatar y apodo, sesiones de lectura, XP, medallas y fecha en que se guardó;
  - si no, un **mensaje claro** (por ejemplo, «Este archivo está dañado o incompleto») y nada cambia.
- Para cada perfil que **ya existe** en el equipo, la pregunta **«¿Qué hacemos con él?»**: Reemplazar, Guardar como copia u Omitir. Los perfiles nuevos se importan sin preguntar (o se pueden omitir).
- Botón **«Importar»**. Si algún perfil se va a reemplazar, una **confirmación** antes de seguir; si además el equipo tiene progreso más reciente que el archivo, se avisa: *«Tienes progreso más reciente que este archivo»*.
- Al terminar: **«¡Listo!»** con lo importado y **«Continuar»**, que lleva a la entrada (un perfil → su inicio; varios → «¿Quién eres?»).

## 3. Historias y criterios de aceptación

### Historia 1: Revisar el archivo y ver qué contiene (sin escribir nada)

> Como lector que cambió de celular, quiero elegir mi archivo de respaldo y ver qué trae, para saber qué voy a recuperar antes de tocar nada.

**Criterios de aceptación:**

- [ ] **Dado** «Ya tengo un respaldo» en la Bienvenida o en «¿Quién eres?», o «Importar un respaldo» en Respaldo, **cuando** lo toco, **entonces** veo la pantalla «Importar respaldo» con el botón para elegir el archivo y el aviso de que se revisa antes de usarlo; «Volver» regresa a donde estaba.
- [ ] **Dado** un archivo generado por la app (uno o varios perfiles), **cuando** lo elijo, **entonces** veo el resumen de cada perfil (avatar, apodo, sesiones, XP, medallas y fecha de guardado) y **no se escribió nada** en el equipo.
- [ ] **Dado** un archivo de más de 10 MB, **cuando** lo elijo, **entonces** veo «El archivo es demasiado grande para ser un respaldo» y no se lee su contenido.
- [ ] **Dado** un archivo que no es JSON, o es JSON pero no es un respaldo de la app (otro `formato`), **cuando** lo elijo, **entonces** veo «Este archivo no es un respaldo de TurboLetras».
- [ ] **Dado** un archivo cortado o con un carácter cambiado (la huella no coincide), **cuando** lo elijo, **entonces** veo «Este archivo está dañado o incompleto».
- [ ] **Dado** un archivo de una versión más nueva (`version_formato` o `version_esquema` mayor que la que entiende la app), **cuando** lo elijo, **entonces** veo «Este archivo es de una versión más nueva de la app; actualízala e inténtalo de nuevo» y no se toca nada.
- [ ] **Dado** un archivo con la huella correcta pero con datos imposibles (filas de un perfil que apuntan a otro, respuestas de una sesión que no existe, perfiles repetidos, apodo inválido, tipos o largos fuera del esquema), **cuando** lo elijo, **entonces** veo «Este archivo tiene datos que no podemos leer» y no se toca nada.
- [ ] **Dado** un archivo de un esquema anterior, **cuando** lo elijo, **entonces** se lleva en memoria al esquema actual antes del resumen (hoy solo existe la versión 1: la cadena de migración existe y se prueba con la identidad).
- [ ] **Dado** un archivo cuyo avatar no existe en esta versión de la app, **cuando** lo elijo, **entonces** el perfil se muestra e importa con el avatar del zorro (no se rechaza por eso).
- [ ] **Dado** el resumen en pantalla, **cuando** elijo otro archivo, **entonces** el resumen se reemplaza por el del nuevo archivo.

### Historia 2: Importar, decidiendo qué hacer con cada perfil

> Como lector, quiero importar mi progreso y decidir qué pasa con los perfiles que ya existen, para no perder nada sin querer.

**Criterios de aceptación:**

- [ ] **Dado** un equipo sin perfiles y un archivo válido, **cuando** pulso «Importar», **entonces** todos los perfiles del archivo quedan guardados con sus cinco tablas tal cual (mismos ids, ajustes, XP, rachas, sesiones, respuestas y medallas), veo «¡Listo!» y «Continuar» me lleva a la entrada.
- [ ] **Dado** un perfil del archivo que **ya existe** en el equipo (mismo id, o mismo apodo sin distinguir mayúsculas, tildes ni espacios), **cuando** veo el resumen, **entonces** ese perfil pregunta «¿Qué hacemos con él?» con Reemplazar, Guardar como copia y Omitir, y viene elegido **«Guardar como copia»**.
- [ ] **Dado** «Reemplazar», **cuando** importo y confirmo, **entonces** el perfil local y **todas** sus filas se sustituyen por los del archivo; ninguna fila del perfil anterior queda suelta.
- [ ] **Dado** «Guardar como copia», **cuando** importo, **entonces** se crea un perfil nuevo con ids nuevos (perfil, sesiones y respuestas, con sus referencias actualizadas) y el apodo con la marca « (copia)», recortando el apodo si hace falta para no pasar de 16 letras (« (copia 2)» si ese ya existe); el perfil local no cambia.
- [ ] **Dado** «Omitir», **cuando** importo, **entonces** ese perfil del archivo no entra y el local no cambia.
- [ ] **Dado** que voy a reemplazar algún perfil, **cuando** pulso «Importar», **entonces** se pide una confirmación que nombra los perfiles que se reemplazan; Cancelar no cambia nada.
- [ ] **Dado** «Reemplazar» y un perfil local con progreso más reciente que el archivo (alguna sesión o `ultima_actividad` posterior a la fecha del archivo), **cuando** se pide la confirmación, **entonces** incluye el aviso «Tienes progreso más reciente que este archivo».
- [ ] **Dado** que el resultado pasaría de 8 perfiles en el equipo, **cuando** veo el resumen, **entonces** se explica cuántos caben, «Importar» queda desactivado y puedo omitir perfiles hasta que quepan.
- [ ] **Dado** que algo falla a mitad de la importación (la base falla, otra pestaña creó un perfil con ese apodo, o se llena el espacio), **cuando** termina, **entonces** **no cambió nada** de lo que había y veo un mensaje claro con «Reintentar».
- [ ] **Dado** que todos los perfiles están en «Omitir», **cuando** veo el resumen, **entonces** «Importar» queda desactivado.
- [ ] **Dado** un perfil importado (o reemplazado), **cuando** vuelvo a «Guardar un respaldo», **entonces** su «Último respaldo» es la fecha del archivo importado (ese progreso ya está respaldado en ese archivo).
- [ ] **Dado** doble toque en «Importar» o en la confirmación, **cuando** termina, **entonces** se importó una sola vez.
- [ ] **Dado** exportar todos los perfiles en un equipo e importar el archivo en otro limpio, **cuando** comparo, **entonces** los datos son idénticos (ida y vuelta), salvo `ultimo_respaldo`.

## 4. Contratos de datos

**Sin cambios de esquema** (la base sigue en la versión 1). Contratos nuevos (solo tipos):

```ts
// src/datos/contratos.ts (se añade)
export type DecisionImportar = "importar" | "reemplazar" | "copia" | "omitir";

/** Un perfil del archivo, ya validado, con lo necesario para el resumen y la decisión. */
export type PerfilDelArchivo = {
  registros: RegistrosPerfil; // ya migrados al esquema actual y validados
  resumen: { sesiones: number; xp: number; medallas: number };
  /** Perfil local con el que choca (mismo id o mismo apodo normalizado), si hay. */
  choca: { perfil: Perfil; por: "id" | "apodo"; localMasReciente: boolean } | null;
};

export type InformeRespaldo = {
  exportado_en: string;
  perfiles: PerfilDelArchivo[];
};

export type ErrorArchivo =
  | "muy_grande"
  | "no_es_respaldo"
  | "danado" // huella que no coincide (cortado o modificado)
  | "version_nueva"
  | "datos_invalidos"
  | "no_verificable"; // añadido al implementar: el navegador no ofrece crypto.subtle (no se adivina)

export type ResultadoImportacion = { apodo: string; como: "nuevo" | "reemplazado" | "copia" }[];

export interface RepositorioProgreso {
  // …lo de los Bolts 009 y 010…
  /**
   * En UNA transacción: vuelve a comprobar límite, apodos e ids contra lo que hay en ese momento
   * y aplica cada decisión. Si algo falla, no cambia nada.
   */
  importarRespaldo(
    informe: InformeRespaldo,
    decisiones: Record<string, DecisionImportar>, // clave: id del perfil EN EL ARCHIVO
  ): Promise<Resultado<ResultadoImportacion>>;
}

export const MAX_BYTES_RESPALDO = 10 * 1024 * 1024;
```

`ErrorRepositorio` suma `"conflicto_ids"` (una sesión o respuesta del archivo tiene el id de una fila de **otro** perfil del equipo: se aborta sin escribir).

**Módulos nuevos (funciones puras, con pruebas):**

- `src/respaldo/analizar.ts`: `analizarRespaldo(texto, perfilesLocales, filasLocales)` devuelve `{ ok: true, informe } | { ok: false, error: ErrorArchivo }` **sin escribir nada**. Orden: tamaño → `JSON.parse` → objeto con `formato` correcto → versiones → **huella sobre el objeto tal como se leyó** (antes de que zod descarte nada) → migración al esquema actual (zod describe el esquema actual, así que se migra antes) → esquema zod → comprobaciones cruzadas (`perfil_id` de cada fila igual al de su bloque, `sesion_id` dentro del mismo perfil, ids de perfil, sesión y respuesta sin repetir, apodos sin repetir, una sola fila por lección y por medalla) → `validarApodo` → avatar conocido (si no, zorro) → choques con los perfiles locales.
- `src/respaldo/migrar.ts`: cadena `migrarRespaldo(objeto, desdeVersion)`; hoy, identidad para la versión 1 (skill `esquema-datos-local`).
- `src/respaldo/copia.ts`: `apodoDeCopia(apodo, apodosOcupados)` y `comoCopia(registros)` (ids nuevos con referencias actualizadas).
- `src/features/respaldo/Importar.tsx` y `useImportar.ts` (pantalla y secuencia).

El esquema zod del Bolt 010 (`src/respaldo/formato.ts`) sigue siendo **la única definición** del formato; las comprobaciones cruzadas viven en `analizar.ts` (no en un `superRefine` del esquema), para no tocar la exportación. Lo que se escribe es la salida de zod (sin claves desconocidas); `apodo_normalizado` se recalcula, nunca se lee del archivo.

## 5. Fuera de alcance

- **Fusionar** dos progresos en uno (decisión ya tomada en 5.4: no se combinan sesiones, XP ni rachas).
- **Modo de recuperación** (base dañada, sin IndexedDB, cuota llena): Bolt 012. Aquí, si la base falla, se muestra el mensaje y no se escribe nada.
- Ajustes, recordatorio de respaldo y curso.
- Abrir el archivo desde fuera de la app (por ejemplo, tocarlo en WhatsApp para que abra la app): solo con el selector de archivos.

## 6. Decisiones pendientes para Edson

*Aprobadas por Edson el 2026-12-22, las tres según lo recomendado.*

1. **¿Un perfil «ya existe» también si tiene el mismo apodo, aunque sea otro perfil?** Las reglas actuales no permiten dos perfiles con el mismo apodo en un equipo. Si el archivo trae a «Mateo» y en el equipo hay otro «Mateo» distinto, propongo tratarlo igual que si fuera el mismo: preguntar Reemplazar, Guardar como copia u Omitir. *Recomendado: sí.*
2. **¿Qué opción viene elegida cuando un perfil ya existe?** La maqueta mostraba «Reemplazar». Propongo **«Guardar como copia»**, porque es la única que nunca pierde nada; quien quiera reemplazar lo elige a propósito. *Recomendado: Guardar como copia.*
3. **Reemplazar pide una confirmación** (como Borrar), que nombra los perfiles y avisa si el equipo tiene progreso más reciente que el archivo. *Recomendado: sí.*

Ya decidido y que aplico salvo que digas otra cosa: la marca de copia es « (copia)»; un avatar desconocido se cambia por el zorro; un perfil importado queda con «Último respaldo» igual a la fecha del archivo.

## 7. Dependencias nuevas

Ninguna (`zod` ya está instalado; la lectura del archivo usa el selector de archivos del navegador).

## 8. Plan de pruebas

`@QA` escribe las pruebas **antes** de que `@Builder` implemente (D-31).

| Criterio | Tipo | Cubre |
|---|---|---|
| `analizarRespaldo`: archivo válido (uno y varios perfiles) → informe correcto; nunca escribe | unitaria | Historia 1 |
| Tamaño > 10 MB, no JSON, JSON sin `formato`, otro `formato`, arreglo, `null` | unitaria | Historia 1 |
| Huella: un carácter cambiado, archivo cortado, huella borrada o en mayúsculas; la huella se verifica sobre lo leído (una clave extra la rompe) | unitaria | Historia 1 |
| Versión de formato o de esquema futura → `version_nueva` (antes de la huella y de zod) | unitaria | Historia 1 |
| Comprobaciones cruzadas con huella recalculada: fila con `perfil_id` ajeno, respuesta de sesión inexistente o de otro perfil, perfil o sesión repetidos, apodo inválido, `__proto__` | unitaria | Historia 1 |
| Migración: cadena con la versión 1 (identidad) y error claro si falta un paso | unitaria | Historia 1 |
| Choques: por id, por apodo normalizado, `localMasReciente` (sesión o `ultima_actividad` posterior) | unitaria | Historias 1 y 2 |
| `apodoDeCopia`: marca, recorte a 16 letras con emojis, « (copia 2)»; `comoCopia`: ids nuevos y referencias coherentes | unitaria | Historia 2 |
| `importarRespaldo` con `fake-indexeddb`: equipo vacío, reemplazar (sin filas sueltas), copia, omitir, mezcla; límite de 8; apodo creado por otra pestaña; `conflicto_ids`; fallo a mitad → nada cambia; `ultimo_respaldo` = fecha del archivo | unitaria | Historia 2 |
| Ida y vuelta: exportar todos → importar en una base limpia → datos idénticos | unitaria | Historia 2 |
| Pantalla: accesos desde Bienvenida, «¿Quién eres?» y Respaldo; Volver; resumen; mensajes de cada error; elegir otro archivo | E2E | Historia 1 |
| Importar en equipo vacío con un archivo real generado por la app → entrada y datos idénticos | E2E | Historia 2 |
| Choque: opción por defecto «Guardar como copia»; reemplazar con confirmación (y aviso de progreso más reciente); omitir; límite de 8; doble toque | E2E | Historia 2 |
| Sin conexión funciona igual; sin peticiones externas; sin violaciones de CSP | E2E | Privacidad |

Casos borde obligatorios ([../ai-dlc.md](../ai-dlc.md), 7.1): archivo vacío, archivo de 0 bytes, archivo enorme, caracteres raros y marcas HTML en el apodo (se muestran como texto), 8 perfiles, doble toque, otra pestaña abierta, sin conexión.

Las pruebas que hoy esperan «Esto llega pronto» en `/importar` se actualizan a la pantalla nueva.

## 9. Cómo probarlo (para el checkpoint 2)

En el computador, con la versión compilada que yo te levanto:
1. Crea dos perfiles y guarda un respaldo de «Todos».
2. Borra uno de los perfiles. Ve a «Importar un respaldo», elige el archivo: el resumen muestra los dos perfiles; el que aún existe pregunta qué hacer (viene «Guardar como copia»).
3. Importa: vuelve el perfil borrado y aparece la copia del otro, con « (copia)».
4. Prueba «Reemplazar» en otro intento: pide confirmación.
5. Abre el archivo con el Bloc de notas, cambia una letra del apodo y guárdalo; al importarlo debe decir que está dañado y no cambiar nada.

**En el celular (después de fusionar)**, la prueba de la fase: guarda un respaldo en el celular, pásalo al computador (o al revés) e impórtalo en un navegador sin perfiles: debe recuperar todo.

Yo, antes de pedirte la aprobación, corro `npm run check` completo y te muestro el resultado en una tabla, junto con lo que diga el revisor.

---

## Resultado *(se completa al cerrar)*

- **Arnés (`npm run check`):** en verde (2026-12-22): tipos, formato, 482 pruebas unitarias, contenido, compilación y 169 pruebas de navegador.
- **Hallazgos del revisor:** sin bloqueantes. Se aplicaron: rechazar antes (como «datos que no podemos leer») un archivo con apodos repetidos o con una lección o medalla repetida; la copia evita también los apodos de los otros perfiles del archivo; si el id y el apodo del archivo apuntan a dos perfiles distintos del equipo, Reemplazar no adivina y no cambia nada; el selector se desactiva mientras se importa; mensaje propio cuando falla la lectura de los perfiles del equipo; mensaje sin tecnicismos para `no_verificable`; el foco vuelve a «Importar» al cancelar la confirmación y el aviso de «no caben» describe el botón deshabilitado. Queda anotado: la lista de «¡Listo!» usa el apodo como clave (único tras importar).
- **Diferencias con el plan:** error extra `no_verificable` (sin `crypto.subtle` no se puede comprobar la huella: se rechaza el archivo); las comprobaciones cruzadas están en `analizar.ts` y la migración va antes de zod; «Pronto» se borró al quedar sin uso; el cuadro de confirmación pasó a `src/diseno/CuadroConfirmacion.tsx`.
- **Aprobación de Edson:** 2026-12-22, tras probar en el computador (`localhost`): importar tras borrar, guardar como copia, reemplazar con confirmación y archivo alterado. Pendiente la prueba de la fase en el celular, en el sitio publicado: guardar en un dispositivo e importar en otro sin perfiles.
- **Nota de la prueba:** por una dirección de red sin `https` (`http://192.168.…`) el navegador no ofrece `crypto.randomUUID` ni `crypto.subtle`, así que ni siquiera se puede crear un perfil. No afecta al sitio publicado; las pruebas en el celular se hacen siempre en el sitio `https`.
- **Commit o PR:** rama `bolt/011-importar-respaldo` (el enlace del PR se anota al fusionar).
