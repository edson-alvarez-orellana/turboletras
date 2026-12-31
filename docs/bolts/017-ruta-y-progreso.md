# Bolt 017: Ruta del curso y progreso guardado

- **UT:** UT-4 (Curso y comprensión)
- **Fase:** 6 (Unidades 0 y 1)
- **Lote:** A, Unidad 0 (rama `lote/A-unidad-0`), primer Bolt de tres
- **Estado:** Cerrado (publicado con el lote A el 2026-12-31)
- **Fecha de plan:** 2026-12-31
- **Cierre:** *(pendiente)*

## 1. Qué se construye

La **ruta del curso** reemplaza a la pantalla provisional de inicio: muestra la Unidad 0 con sus tres lecciones como nodos en un camino, cada una hecha, actual o bloqueada, y guarda en el dispositivo qué lecciones completó cada perfil. Lo que hoy está en «Tu perfil» (cambiar de perfil, respaldo, borrar) pasa a una pestaña **Perfil**.

Este Bolt no trae lecciones nuevas: los nodos de la Unidad 0 abren las lecciones de los Bolts 018 y 019. Mientras tanto, cada una abre una pantalla de «En preparación».

## 2. Cómo se verá funcionando

- Al entrar con un perfil se ve **«Unidad 0: Punto de partida»** con tres nodos en camino sinuoso: «Test de lectura», «Detective de hábitos» y «Mi meta». El primero está resaltado, con Safy al lado y un mensaje corto. Los otros dos tienen candado.
- Debajo, una franja **«Unidad 1: Guía visual. Llega pronto»**, sin nodos.
- Abajo, la barra con **Ruta** y **Perfil** (en escritorio, menú a la izquierda). **Logros** llega en el lote C (ver decisión 2).
- Tocar un nodo bloqueado explica con una frase amable por qué no se abre todavía.
- La pestaña Perfil tiene lo que hoy está en inicio: apodo y avatar, «Probar el lector (vista previa)», «Cambiar de perfil», «Guardar un respaldo» y «Borrar perfil».
- El progreso queda guardado: al cerrar y reabrir, la ruta muestra lo mismo. Entra en el respaldo y se recupera al importarlo.

## 3. Historias y criterios de aceptación

### Historia 1: Ver mi ruta

> Como persona con un perfil, quiero ver mi ruta y cuál es mi siguiente lección, para empezar sin pensar qué sigue.

- [x] **Dado** un perfil sin progreso, **cuando** entro, **entonces** veo el título «Unidad 0: Punto de partida» y tres nodos en este orden: «Test de lectura» (actual), «Detective de hábitos» y «Mi meta» (bloqueados), y la franja «Unidad 1: Guía visual. Llega pronto».
- [x] **Dado** los nodos, **cuando** los miro, **entonces** distingo hecha, actual y bloqueada **sin depender solo del color**: palomita, resaltado con Safy y candado. Cada nodo tiene un nombre accesible con su estado (por ejemplo, «Detective de hábitos, bloqueada»).
- [x] **Dado** un nodo bloqueado, **cuando** lo toco, **entonces** aparece «Termina la lección anterior para abrir esta», sin sonido ni castigo, y no se abre nada.
- [x] **Dado** el nodo actual o uno hecho, **cuando** lo toco, **entonces** se abre su lección (en este Bolt, la pantalla «En preparación» con «Volver a la ruta»).
- [x] **Dado** la barra inferior, **cuando** toco **Perfil**, **entonces** veo apodo y avatar, «Probar el lector (vista previa)», «Cambiar de perfil», «Guardar un respaldo» y «Borrar perfil», que funcionan como hoy. **Ruta** me devuelve a la ruta.
- [x] **Dado** un ancho de 320, 390, 768 y 1280 px, **cuando** veo la ruta, **entonces** no hay scroll horizontal, las zonas táctiles miden 44 px o más y el foco se ve con teclado; en escritorio la barra va como menú a la izquierda.

### Historia 2: Guardar el progreso

> Como persona que avanza, quiero que mis lecciones hechas queden guardadas, para seguir donde iba aunque cierre la app.

- [x] **Dado** la función pura `estadoDeLaRuta(curso, progreso)`, **cuando** se calcula, **entonces**: la primera lección sin completar es la `actual`; las anteriores, `hecha`; las siguientes, `bloqueada`. Si todas están hechas, ninguna es actual. Una fila de progreso de una lección que no existe en el curso se ignora.
- [x] **Dado** el repositorio, **cuando** llamo `completarLeccion(perfilId, leccionId, datos)`, **entonces** en una sola transacción la fila queda `completada`, suma un intento, guarda la mejor comprensión (la mayor entre la anterior y la nueva) y la fecha de la primera vez que se completó. Un perfil que no existe devuelve `perfil_inexistente` sin escribir nada.
- [x] **Dado** una lección completada, **cuando** cierro y reabro la app, **entonces** la ruta muestra la misma lección como hecha y la siguiente como actual.
- [x] **Dado** un respaldo exportado con progreso, **cuando** lo importo en un dispositivo limpio, **entonces** la ruta muestra el mismo progreso. **Cuando** borro el perfil, su progreso desaparece.
- [x] **Dado** el modo temporal (sin guardar), **cuando** completo una lección, **entonces** la ruta avanza mientras la página sigue abierta y nada falla.

## 4. Contratos de datos

**Sin cambio de versión del esquema:** la tabla `progreso_leccion` ya existe en la versión 1 y el respaldo ya la incluye ([plan-tecnico.md](../plan-tecnico.md), 5.1 y 5.4). Este Bolt le da tipos y empieza a escribirla.

```ts
// src/contenido/curso.ts (contenido estático)
export type TipoLeccion = "test_lectura" | "cuestionario_habitos" | "mi_meta";
export type Leccion = { id: string; titulo: string; tipo: TipoLeccion };
export type Unidad = {
  numero: number;
  titulo: string;
  lecciones: Leccion[]; // vacía = «Llega pronto»
};
// Unidad 0: u0-l1 «Test de lectura», u0-l2 «Detective de hábitos», u0-l3 «Mi meta».
// Unidad 1: «Guía visual», sin lecciones hasta el lote B.
export const CURSO: Unidad[];

// src/datos/contratos.ts
export type EstadoLeccion = "bloqueada" | "en_curso" | "completada";
export type ProgresoLeccion = {
  perfil_id: string;
  leccion_id: string;
  estado: EstadoLeccion;
  mejor_comprension: number | null; // 0 a 100; null si la lección no tiene preguntas
  intentos: number;
  completada_en: string | null; // primera vez
};

// Nuevos métodos de RepositorioProgreso
obtenerProgreso(perfilId: string): Promise<Resultado<ProgresoLeccion[]>>;
completarLeccion(
  perfilId: string,
  leccionId: string,
  datos: { comprension: number | null; cuando: string },
): Promise<Resultado<ProgresoLeccion>>;

// src/curso/ruta.ts (función pura)
export type EstadoNodo = "hecha" | "actual" | "bloqueada";
export function estadoDeLaRuta(
  curso: Unidad[],
  progreso: ProgresoLeccion[],
): { leccionId: string; estado: EstadoNodo }[];
```

Rutas de la app: `/inicio` pasa a mostrar la **ruta** (se conserva la dirección para no romper la entrada ni los enlaces guardados) y el contenido actual de inicio pasa a **`/perfil`**. Cada lección se abre en `/leccion/<id>`.

## 5. Fuera de alcance

- Las lecciones en sí (Bolts 018 y 019) y la Unidad 1 (lote B).
- Racha, XP, meta del día, Logros y estrellas por comprensión (lote C, fase 7).
- Ajustes (tema, letra, género) como pantalla propia: llegan con el perfil completo en el lote C.

## 6. Decisiones para Edson

**Aprobadas por Edson el 2026-12-31, todas según lo recomendado** (checkpoint 1 del lote A).

1. **La Unidad 1 en la ruta mientras no existe.** Propuesta: una franja «Unidad 1: Guía visual. Llega pronto», sin nodos falsos. *(Recomendado.)* Alternativa: mostrar sus nodos bloqueados.
2. **Racha, XP, meta del día y Logros.** Propuesta: **no mostrarlos** hasta el lote C, para no enseñar ceros ni una pestaña vacía. *(Recomendado.)* Alternativa: mostrarlos con un aviso «Llega pronto».
3. **«Probar el lector (vista previa)».** Propuesta: se queda en la pestaña Perfil hasta el lote B, cuando la Unidad 1 tenga el lector de verdad, y ahí se quita. *(Recomendado.)*

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `estadoDeLaRuta`: sin progreso, a mitad, todo hecho, filas desconocidas, orden | unitaria | Historia 2 |
| `completarLeccion`: crea y actualiza la fila, intentos, mejor comprensión, primera fecha, perfil inexistente, sin escritura parcial | unitaria (fake-indexeddb) | Historia 2 |
| Respaldo con progreso: exportar, importar en base limpia y borrar perfil | unitaria + E2E | Historia 2 |
| Ruta: nodos, estados accesibles, bloqueado amable, Perfil con lo de antes | E2E | Historia 1 |
| Persistencia al recargar y modo temporal | E2E | Historia 2 |
| Anchos 320 a 1280, 44 px, foco visible, modo oscuro | E2E | Historia 1 |
| Pruebas existentes que esperaban «Tu perfil» en `/inicio` | E2E (las actualiza `@QA`) | — |

Casos borde: perfil borrado en otra pestaña mientras se ve la ruta; base que falla al leer el progreso (mensaje claro, sin pantalla en blanco); sin conexión; CSP real.

## 9. Cómo probarlo (en el checkpoint 2 del lote)

1. Entra con un perfil: ves la Unidad 0 con «Test de lectura» resaltado y los otros dos con candado.
2. Toca un nodo con candado: sale el mensaje amable.
3. Ve a **Perfil**: está todo lo de antes y funciona.
4. Cierra y vuelve a abrir: la ruta sigue igual. (El avance real se prueba con los Bolts 018 y 019.)

---

## Resultado *(se completa al cerrar)*

- **Arnés:** en verde (2026-12-31). Pasan las verificaciones rápidas, con 1911 pruebas unitarias, de las cuales 52 son nuevas. Pasan también las 346 pruebas de navegador: 33 nuevas de la ruta y 13 archivos que ya existían, ajustados porque «Tu perfil» pasó a `/perfil`. El arnés completo corre al cerrar el lote.
- **Hallazgos del revisor:** ningún bloqueante. Se aplicaron estas sugerencias:
  - Completar una lección actualiza `ultima_actividad` (el día local), para que la tengan en cuenta los avisos de progreso sin respaldo y de «progreso más reciente» al importar.
  - Los nodos muestran «Hecha», «Actual» y «Bloqueada», igual que su nombre accesible, para que se puedan decir por voz.
  - La ruta dibuja cada unidad según tenga lecciones o no, sin depender de su posición.
  - `obtenerProgreso` cuenta como lectura en el modo temporal.
  - El margen para la barra fija se aplica solo en móvil y tablet.
  - Se emparejó el largo de las opciones del test (contenido del Bolt 018).
- **Pasa al Bolt 018:** una lección bloqueada abierta escribiendo su dirección debe volver a la ruta, para que no se pueda saltar el test.
- **Queda para más adelante:** validar en `completarLeccion` que la lección exista y que la comprensión esté entre 0 y 100 (hoy la ruta ignora las filas desconocidas).
- **Cambios fuera del plan:**
  - `tieneProgreso` también cuenta las lecciones completadas, así que borrar un perfil con lecciones hechas ofrece guardar un respaldo antes.
  - `mejor_comprension` acepta `null` en el respaldo, porque las lecciones sin preguntas no tienen comprensión.
  - El validador de contenido ya no trata la estructura del curso como si fuera un texto.
- **Commit en la rama del lote:** 31880f4 (más cecd562, del cierre del lote)
- **Aprobación de Edson (lote):** 2026-12-31
- **PR del lote:** https://github.com/edson-alvarez-orellana/turboletras/pull/13
