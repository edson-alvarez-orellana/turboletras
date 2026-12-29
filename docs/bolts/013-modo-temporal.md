# Bolt 013: Modo temporal sin guardar (cuando el navegador no deja guardar)

- **UT:** UT-3 (Perfiles, datos y respaldo)
- **Fase:** 4 (perfiles, datos y respaldo), último Bolt de la fase
- **Estado:** Cerrado
- **Rama:** `bolt/013-modo-temporal`
- **Fecha de plan:** 2026-12-22
- **Cierre:** 2026-12-29

## 1. Qué se construye

Algunos navegadores no dejan que la app guarde datos en el dispositivo. Pasa en algunas ventanas privadas, con las cookies bloqueadas o dentro de otras apps. Hoy, en ese caso, crear un perfil falla con un mensaje. Con este Bolt se cumple lo decidido en [ai-dlc.md](../ai-dlc.md), sección 4.2:
- **Aviso claro:** la app explica que en ese navegador no puede guardar.
- **Usar sin guardar:** se puede seguir usando la app en un **modo temporal**. Todo vive en la memoria de esa pestaña y se pierde al cerrarla.
- **Respaldo antes de salir:** se ofrece guardar un respaldo antes de irse, y también se puede **importar** uno para seguir con el progreso de siempre.

## 2. Cómo se verá funcionando

- **El aviso.** Si abres la app en un navegador que no deja guardar, ves «No podemos guardar en este navegador», con Safy pensando, y dos botones:
  - **Usar sin guardar.**
  - **Reintentar.**
  - El texto explica la causa probable (una ventana privada o el navegador configurado para no guardar datos) y qué se pierde.
- **El modo temporal.** Al elegir «Usar sin guardar», la app funciona igual que siempre: crear perfiles, elegir, guardar e importar respaldos.
  - Arriba, en todas las pantallas, queda una franja fija: «Modo sin guardar: al cerrar esta pestaña se pierde lo que hagas», con el enlace «Guardar un respaldo».
- **Al salir.** Si hay progreso sin respaldar e intentas cerrar o recargar la pestaña, el navegador muestra su propio aviso de «¿Salir del sitio?». En celulares ese aviso a veces no aparece; por eso la franja es la protección principal.
- **Si recargas.** El modo temporal no se recuerda (no hay dónde guardarlo): vuelve a salir el aviso.

## 3. Historias y criterios de aceptación

### Historia 1: Usar la app aunque el navegador no deje guardar

> Como niño o niña que abre la app en un navegador que no deja guardar, quiero poder usarla igual, sabiendo que no se guarda, para no quedarme sin practicar.

**Criterios de aceptación:**

- [ ] **Dado** un navegador sin IndexedDB (no existe, al abrirla responde `SecurityError`, o el navegador niega el permiso porque los datos del sitio están bloqueados; @Builder comprueba en Chrome qué error exacto da ese caso y lo clasifica como `no_disponible`), **cuando** abro cualquier dirección de la app, **entonces**:
  - veo el título «No podemos guardar en este navegador» con el foco en el título;
  - la explicación está en una región `role="alert"`;
  - aparecen los botones «Usar sin guardar» y «Reintentar»;
  - no aparecen ni la pantalla pedida ni los botones de la recuperación («Empezar de cero», «Recuperar desde un respaldo»).
- [ ] **Dado** ese aviso, **cuando** toco «Reintentar» y el navegador sigue sin dejar guardar, **entonces** el texto cambia para que se note que se probó (contiene «Sigue»). **Si** ya deja guardar, sigo a la entrada normal, con mis perfiles guardados.
- [ ] **Dado** ese aviso, **cuando** toco «Usar sin guardar», **entonces** llego a la Bienvenida y la franja «Modo sin guardar…» queda visible en todas las pantallas. La franja no se puede cerrar y es una región `role="status"`.
- [ ] **Dado** el modo temporal, **cuando** creo perfiles, elijo uno, cambio de perfil y borro uno, **entonces** todo funciona con las mismas reglas de siempre (apodo de 2 a 16 letras, sin repetir, hasta 8 perfiles) y sin mensajes de error.
- [ ] **Dado** el modo temporal, **cuando** recargo la pestaña, **entonces** vuelve a salir el aviso y los perfiles del modo temporal ya no están. No queda nada guardado en el navegador.
- [ ] **Dado** el modo temporal, **cuando** abro la app en otra pestaña, **entonces** esa pestaña muestra su propio aviso: cada pestaña tiene su propia memoria y no comparten perfiles.
- [ ] **Dado** el modo temporal y sin conexión (después de la primera carga), **cuando** elijo «Usar sin guardar», **entonces** todo funciona igual: lo necesario para el modo temporal también queda disponible sin internet.

### Historia 2: No perder lo que hice en el modo temporal

> Como niño o niña en el modo temporal, quiero que la app me ofrezca guardar un respaldo y me deje cargar uno, para no perder mi progreso.

**Criterios de aceptación:**

- [ ] **Dado** el modo temporal con un perfil activo, **cuando** toco «Guardar un respaldo» en la franja, **entonces** llego a «Respaldo» y guardo el archivo como siempre (mismo formato y misma huella). Ese archivo se puede importar después en un navegador normal.
- [ ] **Dado** el modo temporal sin perfil activo (por ejemplo, en la Bienvenida), **cuando** miro la franja, **entonces** el enlace «Guardar un respaldo» no aparece, porque todavía no hay nada que guardar.
- [ ] **Dado** el modo temporal, **cuando** importo un respaldo (desde la Bienvenida, «Ya tengo un respaldo»), **entonces** sus perfiles se cargan en la memoria con las mismas reglas y el mismo resumen del Bolt 011, y puedo seguir usándolos.
- [ ] **Dado** el modo temporal con algún perfil cuyo progreso no está en un respaldo (nunca respaldado, o con actividad posterior a su último respaldo), **cuando** intento cerrar o recargar la pestaña, **entonces** la app le pide al navegador su aviso de salida (`beforeunload`).
- [ ] **Dado** el modo temporal sin progreso pendiente (sin perfiles, o todos respaldados después de su última actividad), **cuando** cierro o recargo, **entonces** no se pide ningún aviso.
- [ ] **Dado** el modo normal (el navegador sí guarda), **cuando** cierro o recargo, **entonces** nunca se pide el aviso de salida y no aparece la franja.
- [ ] **Dado** cualquier camino del modo temporal, **cuando** ocurre, **entonces**:
  - nada sale del dispositivo;
  - no hay errores en la consola ni violaciones de la CSP;
  - no aparece texto técnico.

## 4. Contratos de datos

Sin cambios en las tablas ni en el formato del respaldo. El modo temporal usa **el mismo repositorio** sobre una base en memoria (decisión 1).

```ts
// src/datos/repositorio.ts (se agrega una opción)
export type FabricaIndexedDB = { indexedDB: IDBFactory; IDBKeyRange: typeof IDBKeyRange };
export function crearRepositorio(opciones?: {
  nombreBase?: string;
  /** Por defecto, la del navegador. El modo temporal pasa una en memoria. */
  fabrica?: FabricaIndexedDB;
}): Repositorio;

// src/datos/temporal.ts
/** Carga la base en memoria solo cuando hace falta (import dinámico) y crea el repositorio. */
export function crearRepositorioTemporal(): Promise<Repositorio>;

// src/respaldo/pendiente.ts (función pura)
/** ¿Hay algún perfil cuyo progreso no está en un respaldo? */
export function hayProgresoSinRespaldo(perfiles: Perfil[]): boolean;

// src/app/DatosContexto.tsx (se agrega)
type Contexto = {
  // …lo de hoy…
  /** true en el modo temporal: nada se guarda en el dispositivo. */
  temporal: boolean;
  /** Cambia al repositorio en memoria. Solo desde el aviso, por decisión de la persona. */
  usarSinGuardar(): Promise<Resultado<void>>;
};
```

- **Base en memoria:** el repositorio actual recibe la fábrica de IndexedDB y la pasa a Dexie (`new Dexie(nombre, { indexedDB, IDBKeyRange })`). También la usan las lecturas nativas del Bolt 012 (`baseExistente`, `hayBloqueo`, `borrarBase`). Así el modo temporal aplica **exactamente** las mismas reglas y transacciones, sin una segunda copia de la lógica.
- **Comprobación al abrir** (`ComprobarDatos`, Bolt 012): el error `no_disponible` ahora muestra el aviso en lugar de seguir a la ruta.
- **Chrome con los datos del sitio bloqueados** (comprobado al implementar con Chrome visible): al abrir responde `UnknownError` con el mensaje «The user denied permission to access the database». Se clasifica como `no_disponible` **solo al abrir y solo con ese mensaje** (permiso denegado). Otro `UnknownError` (por ejemplo, una base dañada en el disco) no se confunde con «no deja guardar».
- **Lista para el aviso al salir:** el repositorio del modo temporal va envuelto. Después de cada escritura relee los perfiles y los deja en memoria; si dos escrituras terminan en desorden, gana la última.
- **`hayProgresoSinRespaldo`:** devuelve verdadero si algún perfil tiene `ultimo_respaldo` nulo, o una `ultima_actividad` posterior a la fecha de su último respaldo. La app la consulta en `beforeunload` solo en el modo temporal, con los perfiles que ya tiene en memoria; no lee la base en ese momento.

## 5. Fuera de alcance

- **Pasar del modo temporal al normal sin recargar,** por ejemplo si el navegador vuelve a dejar guardar a mitad de la sesión. Para eso basta recargar y elegir «Reintentar».
- **Un aviso de salida con texto propio:** los navegadores muestran solo su texto genérico.
- **Cuándo IndexedDB falla a mitad de una sesión normal:** sigue el manejo de errores de cada pantalla.
- **Detectar el tipo de ventana o de navegador:** solo se mira si IndexedDB funciona.

## 6. Decisiones pendientes para Edson

Aprobadas por Edson el 2026-12-29, las cuatro según lo recomendado (incluida `fake-indexeddb` como dependencia de la app).

1. **Base en memoria: reutilizar `fake-indexeddb` en la app** (hoy solo se usa en las pruebas).
   - *Recomendado.*
   - Qué es: imita IndexedDB en la memoria y permite usar el mismo repositorio con las mismas reglas.
   - Peso: unos 15 KB comprimido, que **se descargan solo** quien entra al modo temporal.
   - Seguridad: no hace pedidos a internet, no usa `eval` (respeta la CSP) y su licencia es libre (Apache-2.0).
   - La alternativa es escribir a mano un segundo repositorio en memoria. Es más código y corre el riesgo de que sus reglas se aparten de las del repositorio real.
   - Implica pasar `fake-indexeddb` de dependencia de desarrollo a dependencia de la app (ver sección 7).
2. **Aviso al salir:** usar el aviso propio del navegador («¿Salir del sitio?»), solo si hay progreso sin respaldar. *Recomendado.* La franja fija es la protección principal, porque en celulares ese aviso a veces no sale.
3. **Entrar al modo temporal:** se entra **solo si la persona lo elige** en el aviso, sin entrar directo con la franja. *Recomendado:* así queda claro que nada se guarda.
4. **Franja fija:** no se puede cerrar mientras dure el modo temporal. *Recomendado.*

## 7. Dependencias nuevas

- **`fake-indexeddb`** (6.2.9, Apache-2.0): pasa de `devDependencies` a `dependencies`. Se carga con `import()` dinámico solo en el modo temporal y queda en el precaché de la PWA para funcionar sin conexión. **Requiere tu aprobación** (decisión 1). Se agrega a la lista de [ai-dlc.md](../ai-dlc.md), sección 8.2.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `crearRepositorio({ fabrica })` con una fábrica en memoria: crear, listar, borrar, límite, apodo repetido, respaldo e importación con las mismas respuestas que el repositorio normal | unitaria | Historia 1 |
| Dos repositorios en memoria no comparten datos; el repositorio en memoria no toca el IndexedDB global | unitaria | Historia 1 |
| `hayProgresoSinRespaldo`: sin perfiles, nunca respaldado, actividad posterior al respaldo, respaldado después de la actividad | unitaria | Historia 2 |
| Sin IndexedDB (no existe o `SecurityError`) → aviso en `/`, `/inicio` y `/crear`, con foco y `role="alert"`, sin botones de recuperación | E2E | Historia 1 |
| Reintentar: sigue sin poder guardar → texto con «Sigue»; si ya se puede → entrada normal | E2E | Historia 1 |
| Usar sin guardar → Bienvenida con franja; crear, elegir, cambiar y borrar perfiles; las reglas de apodo y el límite de 8 | E2E | Historia 1 |
| Recargar → vuelve el aviso, sin perfiles; otra pestaña → su propio aviso | E2E | Historia 1 |
| Sin conexión tras la primera carga: el modo temporal funciona (el código en memoria está en el precaché) | E2E | Historia 1 |
| Guardar un respaldo en el modo temporal e importarlo en un navegador normal: mismos perfiles | E2E | Historia 2 |
| Importar en el modo temporal → resumen → perfiles en memoria | E2E | Historia 2 |
| `beforeunload` se pide solo en el modo temporal y solo con progreso sin respaldar; nunca en el modo normal | E2E | Historia 2 |
| La franja no aparece en el modo normal; el enlace de respaldo solo aparece con un perfil activo | E2E | Historias 1 y 2 |
| Sin peticiones externas, sin errores de consola ni violaciones de la CSP en el modo temporal | E2E | Historias 1 y 2 |
| La guardia de privacidad sigue pasando; el código en memoria no entra en la carga inicial de la app | unitaria / compilación | Historia 1 |

Casos borde obligatorios: doble toque en «Usar sin guardar» (una sola base en memoria), apodos con marcas en el modo temporal (se muestran como texto), entrar con parámetros en la dirección (D-32: se ignoran) y que el modo temporal nunca se active solo.

## 9. Cómo probarlo (para el checkpoint 2)

En el computador, con la versión compilada que te levanto en `http://localhost:4173`:
1. En Chrome, **bloquea los datos de ese sitio**: toca el ícono a la izquierda de la dirección → «Configuración del sitio» → «Cookies y datos de sitios» (o «Datos del sitio») → «No permitir». Recarga: debe salir «No podemos guardar en este navegador». (Te guío con capturas si el menú cambia.)
2. Toca «Usar sin guardar»: llegas a la Bienvenida con la franja arriba. Crea un perfil y entra.
3. Toca «Guardar un respaldo» en la franja y guarda el archivo.
4. Intenta cerrar la pestaña con otro perfil sin respaldar: el navegador pregunta si quieres salir.
5. Vuelve a permitir los datos del sitio (el mismo menú → «Permitir»), recarga, toca «Reintentar» si hace falta e importa el archivo del paso 3: ahí está tu perfil.

Yo, antes de pedirte la aprobación, corro `npm run check` completo y te muestro el resultado en una tabla, junto con lo que diga el revisor.

---

## Resultado *(se completa al cerrar)*

- **Arnés (`npm run check`):** en verde (2026-12-29): tipos, formato, 548 pruebas unitarias, contenido, compilación y 241 pruebas de navegador. Además, comprobado a mano con un Chrome visible con los datos del sitio bloqueados: aparece el aviso y el modo temporal funciona.
- **Diferencias con el plan:** «Inicio» y «¡Perfil creado!» ya no dicen «guardado en este dispositivo» en el modo temporal (recuerdan guardar un respaldo); `UnknownError` con permiso denegado al abrir cuenta como `no_disponible` (es lo que da Chrome con los datos del sitio bloqueados). Límite conocido: la regla de progreso pendiente compara días y usa el día UTC del respaldo (igual que el análisis del Bolt 011): la actividad del mismo día después de respaldar no pide el aviso al salir, y cerca de la medianoche en Bolivia (UTC−4) el día UTC puede ser el siguiente.
- **Hallazgos del revisor:** sin bloqueantes. Se aplicaron: descartar la respuesta tardía de una comprobación hecha con el repositorio anterior (podía dejar trabado el aviso), limitar `UnknownError` al permiso denegado, ordenar la lista que usa el aviso al salir, evitar el doble toque con un ref, volver a anunciar «Sigue…» en cada reintento, y pruebas de la clasificación de `UnknownError` (agregadas por @QA).
- **Aprobación de Edson:** 2026-12-29, tras probar en Chrome en el computador con los datos de `localhost` bloqueados: aviso, Reintentar («Sigue…»), modo sin guardar con franja, respaldo desde la franja, aviso al cerrar con un perfil sin respaldar, y luego importar ese respaldo con los datos permitidos.
- **Commit o PR:** rama `bolt/013-modo-temporal` (el enlace del PR se anota al fusionar).
