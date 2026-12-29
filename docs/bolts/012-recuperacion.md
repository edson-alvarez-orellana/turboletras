# Bolt 012: Recuperación cuando los datos no se pueden abrir, y cuota llena

- **UT:** UT-3 (Perfiles, datos y respaldo)
- **Fase:** 4 (perfiles, datos y respaldo), cuarto Bolt (el modo temporal sin guardar pasa al 013)
- **Estado:** Cerrado
- **Rama:** `bolt/012-recuperacion`
- **Fecha de plan:** 2026-12-22
- **Cierre:** 2026-12-22

## 1. Qué se construye

Hoy, si la base del dispositivo no se puede abrir, la app solo muestra «No pudimos abrir tus datos» con «Reintentar». Este Bolt cumple lo decidido en D-32 y en [ai-dlc.md](../ai-dlc.md), sección 4.2:
- **Pantalla de recuperación:** aparece cuando la base está dañada o es de una versión más nueva de la app. Ofrece tres caminos: **reintentar**, **recuperar desde un respaldo** y **empezar de cero**. Ninguno borra nada sin una confirmación explícita.
- **Aviso de espacio lleno:** si no queda espacio, el aviso dice qué hacer.

El roadmap preveía también el **modo temporal sin guardar** (navegador que no deja usar IndexedDB). Es una historia grande por sí sola (necesita una copia del repositorio que viva solo en memoria), así que propongo hacerla en el **Bolt 013** para que este Bolt quede chico.

## 2. Cómo se verá funcionando

- **Base que no se puede abrir.** Si abres la app con la base dañada, cualquier dirección muestra la pantalla «No pudimos abrir tus datos», con Safy pensando. Debajo, en este orden:
  1. **Reintentar.** Vuelve a intentar sin tocar nada.
  2. **Recuperar desde un respaldo.**
     - Eliges el archivo y la app lo revisa **antes** de borrar nada. Ves el mismo resumen de perfiles que en «Importar respaldo».
     - Una confirmación avisa que los datos que no se pueden abrir se reemplazan por los del archivo.
     - Al terminar sale «¡Listo!» y entras como siempre.
  3. **Empezar de cero.** Una confirmación avisa que se borran todos los perfiles del dispositivo; después vas a la Bienvenida.
- **Base de una versión más nueva.** El texto cambia y explica que **tus datos están bien**, pero son de una versión más nueva de la app. Primero se sugiere reintentar más tarde; las otras dos opciones siguen ahí, con advertencias más fuertes.
- **Espacio lleno.** Si al crear un perfil, importar o guardar no hay espacio, el mensaje sugiere guardar un respaldo y borrar los perfiles que ya no se usan, o liberar espacio en el dispositivo.

## 3. Historias y criterios de aceptación

### Historia 1: Recuperarme si los datos del dispositivo no se pueden abrir

> Como niño o niña que usa la app, quiero que, si mis datos no se pueden abrir, la app me diga qué pasó y me deje elegir qué hacer, para no perder mi progreso por un borrado automático.

**Criterios de aceptación:**

- [ ] **Dado** que la base está dañada (le falta una tabla), **cuando** abro cualquier dirección de la app (`/`, `/inicio`, `/crear`, `/importar`…), **entonces** veo la pantalla de recuperación con el título «No pudimos abrir tus datos» (foco en el título), el texto en una región `role="alert"` y los botones «Reintentar», «Recuperar desde un respaldo» y «Empezar de cero». La base sigue **idéntica**: no se borró ni se cambió nada.
- [ ] **Dado** que la base es de una versión más nueva que la app, **cuando** abro la app, **entonces** la pantalla dice que mis datos están bien pero son de una versión más nueva y sugiere reintentar más tarde. Los otros dos botones siguen disponibles y la base no se toca (tampoco sube de versión).
- [ ] **Dado** la pantalla de recuperación, **cuando** toco «Reintentar» y la base ya se puede abrir (por ejemplo, otra pestaña la liberó), **entonces** sigo a la entrada normal. **Si sigue fallando**, quedo en la misma pantalla con un aviso de que sigue sin abrirse.
- [ ] **Dado** la pantalla de recuperación, **cuando** toco «Recuperar desde un respaldo» y elijo un archivo, **entonces** se revisa con las mismas reglas de «Importar respaldo» (tamaño, formato, versión, huella, datos) **sin tocar la base**, y veo el resumen de sus perfiles, sin preguntas de choque. Un archivo malo muestra el mismo mensaje claro de «Importar respaldo» y no cambia nada.
- [ ] **Dado** un archivo válido en la recuperación, **cuando** toco «Recuperar», **entonces** se abre una confirmación (`alertdialog`, foco inicial en «Cancelar») que avisa que los datos que no se pueden abrir se reemplazan por los del archivo. **Si cancelo**, no cambia nada.
- [ ] **Dado** que confirmo la recuperación, **cuando** termina, **entonces**:
  - la base anterior se borró y se creó una nueva;
  - los perfiles del archivo están completos (perfil, progreso, sesiones, respuestas y medallas);
  - veo «¡Listo!» con sus apodos, y «Continuar» me lleva a la entrada normal.
- [ ] **Dado** que la base se borró pero la escritura del archivo falla, **cuando** pasa, **entonces** veo un mensaje claro con «Reintentar», que vuelve a escribir el mismo archivo ya revisado. No queda una mezcla a medias: la base queda vacía o completa.
- [ ] **Dado** la pantalla de recuperación, **cuando** toco «Empezar de cero», **entonces** se abre una confirmación (`alertdialog`, foco en «Cancelar») que dice que se borran **todos** los perfiles del dispositivo y que no se puede deshacer, y sugiere usar antes un respaldo si lo tengo. **Si confirmo**, la base se borra y llego a la Bienvenida. **Si cancelo**, nada cambia.
- [ ] **Dado** que otra pestaña de la app tiene la base abierta, **cuando** confirmo «Empezar de cero» o «Recuperar», **entonces**:
  - la otra pestaña cierra su conexión (Dexie lo hace sola) y el borrado continúa;
  - si el navegador igual lo bloquea, veo «Cierra las otras pestañas de TurboLetras y prueba de nuevo», sin cambios.
- [ ] **Dado** un error al abrir que no es ni base dañada ni versión nueva (`desconocido`), **cuando** abro la app, **entonces** se mantiene la pantalla actual con solo «Reintentar». **Nunca** se ofrece borrar por un fallo pasajero.
- [ ] **Dado** cualquier camino de la recuperación, **cuando** ocurre, **entonces**:
  - nada sale del dispositivo;
  - no hay errores en la consola ni violaciones de la CSP;
  - no se muestra texto técnico («undefined», «Error:», nombres de excepciones);
  - todo funciona sin conexión.

### Historia 2: Saber qué hacer cuando no queda espacio

> Como niño o niña, quiero que, si el dispositivo se queda sin espacio, la app me diga qué puedo hacer, para no quedarme atascado.

**Criterios de aceptación:**

- [ ] **Dado** que el navegador responde que no hay espacio (`QuotaExceededError`), **cuando** intento crear un perfil, **entonces**:
  - veo «No queda espacio para guardar en este dispositivo», con la sugerencia de guardar un respaldo y borrar los perfiles que ya no uso, o liberar espacio en el dispositivo;
  - el formulario conserva lo escrito y no se creó nada.
- [ ] **Dado** lo mismo, **cuando** importo un respaldo, **entonces** veo el mismo mensaje con «No se cambió nada», y la base queda como estaba.
- [ ] **Dado** lo mismo, **cuando** guardo un respaldo y falla marcar la fecha del último respaldo, **entonces** el archivo igual se entregó y veo el aviso de espacio, sin decir que el respaldo falló.

## 4. Contratos de datos

Sin cambios en las tablas ni en el formato del respaldo (la versión del esquema sigue en 1).

```ts
// src/datos/contratos.ts (se agrega)
export type ErrorRepositorio =
  | /* …los de hoy… */
  | "bloqueado"; // otra pestaña impide borrar la base

export interface RepositorioProgreso {
  // …lo de hoy…
  /**
   * Borra la base completa del dispositivo. Solo se llama después de una confirmación explícita
   * en la pantalla de recuperación. Nunca lo llama la app por su cuenta.
   */
  reiniciarDatos(): Promise<Resultado<void>>;
}

// src/features/recuperacion/ (pantallas, sin lógica de datos propia)
/** Por qué se muestra la pantalla de recuperación. */
export type MotivoRecuperacion = "base_danada" | "version_desconocida";
```

- **Comprobación al abrir:** un componente envuelve todas las rutas, llama una vez a `listarPerfiles()` al abrir la app y, según el resultado:
  - si el error es `base_danada` o `version_desconocida`, muestra la pantalla de recuperación en lugar de la ruta;
  - si el error es `desconocido`, muestra la pantalla actual con «Reintentar»;
  - si el error es `no_disponible`, se queda como hoy hasta el Bolt 013;
  - si todo está bien, sigue a la ruta.
- **Recuperar desde un respaldo:**
  1. Se revisa el archivo con `analizarRespaldo` contra un equipo vacío (sin choques).
  2. Recién entonces se llama a `reiniciarDatos()`.
  3. Al final, `importarRespaldo(informe, todos "importar")`.
  - Si falla el paso 3, «Reintentar» repite solo ese paso con el mismo archivo ya revisado: la base vacía se llena o queda vacía, porque esa escritura es una sola transacción.
- **`reiniciarDatos`** (así quedó al implementar):
  - cierra la conexión propia y lee la versión con la API nativa, sin abrir la base con Dexie;
  - **sondea** si otra conexión retiene la base: pide abrirla con la versión siguiente y cancela **siempre** esa subida; si llega `blocked`, devuelve `bloqueado` sin borrar nada (cuando la otra pestaña suelte la base, la subida pendiente igual se cancela: nunca cambia nada después);
  - si nada la retiene, la borra con `indexedDB.deleteDatabase` y responde `ok` en cuanto quedó borrada; intenta dejar creada la base vacía, y si eso falla la operación siguiente informa su propio error.
- **Al abrir la base** se leen primero la versión y las tablas con la API nativa: Dexie completaba por su cuenta una base a la que le faltaban tablas (defecto que ya estaba en `main`, encontrado por @QA).

## 5. Fuera de alcance

- **Modo temporal sin guardar** (IndexedDB no disponible, por ejemplo en algunas ventanas privadas): pasa al **Bolt 013**. Hasta entonces se mantiene el mensaje actual.
- **Rescatar en un archivo lo que se pueda leer de una base dañada antes de borrarla.** Propuesta: no hacerlo (decisión 2).
- Medir el espacio libre por adelantado (`navigator.storage.estimate()`) o avisar antes de que se llene.
- Un aviso de «hay una versión nueva» distinto del que ya existe (Bolt 008).

## 6. Decisiones pendientes para Edson

Aprobadas por Edson el 2026-12-22, las cuatro según lo recomendado.

1. **Dividir el Bolt:** recuperación y espacio lleno en este Bolt, y el modo temporal sin guardar en el Bolt 013. *Recomendado: sí*, para que cada Bolt sea chico y se pruebe bien.
2. **Rescatar datos de una base dañada:** no se intenta. Una base dañada suele no poder leerse, y el camino seguro es el respaldo. *Recomendado: no rescatar.* Lo que protege a los niños es el recordatorio de respaldo que ya existe.
3. **Base de una versión más nueva** (pasa, por ejemplo, si se revierte un despliegue después de cambiar el esquema):
   - Se ofrecen igual «Recuperar desde un respaldo» y «Empezar de cero», con advertencias más fuertes que recomiendan esperar y reintentar.
   - *Recomendado: ofrecerlas.* Esconderlas dejaría atascado a quien no puede esperar. Igual cuidaremos de que nunca pase: ningún cambio de esquema se revierte sin un plan.
4. **Confirmación de «Empezar de cero»:** un cuadro de confirmación con «Cancelar» y «Borrar todo», como el de borrar perfil. *Recomendado.* La otra opción sería pedir que se escriba una palabra, pero es difícil para un niño.

## 7. Dependencias nuevas

Ninguna (`dexie` ya trae `Dexie.delete`; la revisión del archivo reutiliza lo del Bolt 011).

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `reiniciarDatos` borra la base y la siguiente operación abre una vacía; con una conexión ajena que no cede devuelve `bloqueado` sin borrar | unitaria (fake-indexeddb) | Historia 1 |
| Con la base dañada o de una versión más nueva, `listarPerfiles` falla con el error correcto y la base queda idéntica (tablas, filas y versión) | unitaria | Historia 1 |
| La clasificación de `QuotaExceededError` (también envuelto por Dexie) da `cuota_llena` en crear, importar y marcar | unitaria | Historia 2 |
| Mensajes de cuota llena y de bloqueado: claros y sin texto técnico | unitaria | Historias 1 y 2 |
| Base dañada (tabla faltante) → pantalla de recuperación en `/`, `/inicio`, `/crear` e `/importar`; nada cambia | E2E | Historia 1 |
| Base de versión más nueva → texto propio; la versión de la base no cambia | E2E | Historia 1 |
| Reintentar: sigue fallando → aviso; si se arregla → entrada normal | E2E | Historia 1 |
| Recuperar: archivo malo → mensaje, base intacta; archivo bueno → resumen → cancelar no cambia nada → confirmar → «¡Listo!» → entra con los perfiles del archivo | E2E | Historia 1 |
| Empezar de cero: cancelar no cambia nada; confirmar → Bienvenida y base vacía | E2E | Historia 1 |
| Error `desconocido` al abrir → solo «Reintentar», sin opciones de borrar | E2E | Historia 1 |
| Foco y `alertdialog`: foco inicial en Cancelar, Escape cancela, el foco vuelve al botón que lo abrió | E2E | Historia 1 |
| Cuota llena simulada al crear e importar → mensaje con sugerencia; formulario intacto; base sin cambios | E2E | Historia 2 |
| Sin conexión, sin peticiones externas, sin violaciones de la CSP en la recuperación | E2E | Historia 1 |

Casos borde obligatorios: doble toque en «Borrar todo» y en «Recuperar» (una sola ejecución), dos pestañas abiertas, recargar en mitad de la recuperación (la base queda vacía o completa) y entrar con parámetros en la dirección (D-32: se ignoran).

## 9. Cómo probarlo (para el checkpoint 2)

En el computador, con la versión compilada que te levanto en `http://localhost:4173` (no por la dirección de red):
1. Crea dos perfiles y guarda un respaldo de «Todos».
2. Te paso una línea para pegar en la consola del navegador (tecla F12, pestaña «Console») que **daña la base a propósito**. No se agrega nada a la app. Recarga: debe salir «No pudimos abrir tus datos» con las tres opciones.
3. Toca «Empezar de cero» y luego «Cancelar»: nada cambia. Recarga: sigue la pantalla de recuperación.
4. Toca «Recuperar desde un respaldo» y elige el archivo del paso 1: ves el resumen. Confirma: vuelven tus dos perfiles.
5. Daña la base otra vez y elige «Empezar de cero» → «Borrar todo»: llegas a la Bienvenida, sin perfiles.

Yo, antes de pedirte la aprobación, corro `npm run check` completo y te muestro el resultado en una tabla, junto con lo que diga el revisor.

---

## Resultado *(se completa al cerrar)*

- **Arnés (`npm run check`):** en verde (2026-12-22): tipos, formato, 521 pruebas unitarias, contenido, compilación y 199 pruebas de navegador.
- **Hallazgos del revisor:** un bloqueante, corregido: si se borraba la base pero fallaba crear la nueva, la pantalla decía «No se cambió nada»; ahora `reiniciarDatos` responde `ok` en cuanto borró y el fallo siguiente se informa con la verdad («Tus datos anteriores ya se borraron…»). Sugerencias aplicadas: el borrado ya no responde «bloqueado» una vez en camino; «Probando de nuevo…» al reintentar; si se arregla al reintentar se va a la entrada normal; «Empezar sin perfiles» cuando el respaldo no se puede cargar tras borrar; mensaje de escritura más claro. Anotadas: tras un «bloqueado», mientras la otra pestaña no suelte la base, las aperturas siguientes de esta pestaña esperan (no se pierde nada; el mensaje ya pide cerrar las otras pestañas); los casos «recargar a mitad de recuperar» y «dos pestañas con Dexie real» se cubren de forma indirecta (escritura que falla tras borrar; conexión nativa en la prueba unitaria).
- **Diferencias con el plan:** `reiniciarDatos` sondea el bloqueo en vez de esperar con un tiempo máximo (ver sección 4); la base se revisa con la API nativa antes de abrirla con Dexie; `TarjetaPerfil` y `Listo` pasaron a `src/features/respaldo/ResumenRespaldo.tsx` para compartirlos.
- **Aprobación de Edson:** 2026-12-22, tras probar en el computador (`localhost`): base dañada con la línea de consola, Reintentar («Sigue sin abrirse»), cancelar «Empezar de cero», recuperar desde un respaldo, base de versión más nueva y «Borrar todo».
- **Commit o PR:** Pull Request #8, commit `c651f46` en `main` (incluye el ajuste de la prueba E2E que fallaba en CI por una carrera).
