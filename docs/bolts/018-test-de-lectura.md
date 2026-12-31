# Bolt 018: Test de lectura del punto de partida (J-0.1)

- **UT:** UT-4 (Curso y comprensión)
- **Fase:** 6 (Unidades 0 y 1)
- **Lote:** A, Unidad 0 (rama `lote/A-unidad-0`), segundo Bolt de tres
- **Estado:** Cerrado (publicado con el lote A el 2026-12-31)
- **Fecha de plan:** 2026-12-31
- **Cierre:** *(pendiente)*

## 1. Qué se construye

La primera lección real: el **test de lectura** con el que cada persona mide su punto de partida. Es un texto fijo, el mismo para todos, que se lee **sin punto rojo y sin guía**, a su ritmo. Después vienen 5 preguntas y los resultados con comprensión, PPM y PPM efectiva. **Es la primera vez que la app guarda una lectura**, con sus respuestas.

## 2. Cómo se verá funcionando

- Al crear un perfil, «¡Perfil creado!» ofrece **«Ir al punto de partida»** y un enlace **«Más tarde»** que lleva a la ruta (decisión 3).
- La lección empieza con una pantalla de explicación con Safy: es una lectura corta, sin guía y sin notas malas; lee como lees siempre; al final hay 5 preguntas.
- Al tocar «Empezar a leer» aparece el texto en los renglones fijos del lector, con la letra Literata, **sin punto rojo**, y abajo el botón **«Terminé»**. Hay **Pausa**, que tapa el texto, y la pausa automática al pasar a segundo plano, como en el lector.
- Al tocar «Terminé» el texto desaparece y no se puede volver a él. Vienen las 5 preguntas, una por pantalla, con el mismo componente del Bolt 016.
- Los resultados muestran la comprensión, la **PPM efectiva** destacada, la velocidad y el tiempo, más la nota de lectura superficial si corresponde. **«Continuar»** vuelve a la ruta, con el test hecho y «Detective de hábitos» como lección actual.
- Tocar el test ya hecho en la ruta muestra **«Tu punto de partida»** con el resultado guardado. No se puede repetir (decisión 4).

## 3. Historias y criterios de aceptación

### Historia 1: Hacer el test sin guía

> Como persona nueva, quiero hacer la lectura de prueba sin presión, para tener un punto de comparación honesto.

- [x] **Dado** «¡Perfil creado!», **cuando** toco «Ir al punto de partida», **entonces** llego a la explicación del test; con «Más tarde» llego a la ruta con el test como lección actual.
- [x] **Dado** la explicación, **cuando** la leo, **entonces** cabe en una pantalla, dice que no hay notas malas y que se lee como siempre, **no** pide ir rápido ni muestra ninguna velocidad, y tiene «Empezar a leer» y «Salir».
- [x] **Dado** la lectura, **cuando** aparece, **entonces** veo el texto del test completo, en renglones fijos según mi tamaño de letra, **sin punto rojo**, sin cronómetro corriendo a la vista (decisión 2) y con «Terminé» y «Pausa».
- [x] **Dado** la lectura en marcha, **cuando** pauso (botón, Espacio o segundo plano), **entonces** el texto se tapa y el tiempo se detiene; al seguir, el tiempo continúa. El tiempo medido es solo el de lectura activa.
- [x] **Dado** que toco «Terminé», **cuando** empiezan las preguntas, **entonces** el texto ya no está en la página y no hay forma de volver a él; veo «Pregunta 1 de 5».
- [x] **Dado** «Salir» en la explicación, en la lectura o en las preguntas, **cuando** lo toco, **entonces** se pide confirmación («¿Salir? El test empieza de nuevo») y, si confirmo, vuelvo a la ruta **sin guardar nada**.

### Historia 2: Ver y guardar mi punto de partida

> Como persona que terminó el test, quiero ver mi resultado con la comprensión y que quede guardado, para compararme más adelante.

- [x] **Dado** las 5 respuestas, **cuando** veo los resultados, **entonces** aparecen la comprensión «a de 5», la PPM efectiva, la velocidad y el tiempo, calculados con `calcularResultado` en modo `libre` y redondeados a entero. La velocidad **nunca** aparece sin la comprensión al lado.
- [x] **Dado** más de 600 PPM con menos del 60 % de comprensión, **cuando** veo los resultados, **entonces** aparece la nota de lectura superficial y la sesión se guarda con `fiable = false`.
- [x] **Dado** los resultados, **cuando** se muestran, **entonces** ya quedó guardado en una sola transacción: una **sesión** (`es_test = true`, `con_guia = false`, `modo = "libre"`), sus **5 respuestas** y la lección `u0-l1` como **completada** con su comprensión. Si guardar falla, se muestra un mensaje claro y los resultados igual se ven.
- [x] **Dado** «Continuar», **cuando** lo toco, **entonces** vuelvo a la ruta con el test hecho y «Detective de hábitos» como lección actual.
- [x] **Dado** el test ya hecho, **cuando** toco su nodo, **entonces** veo «Tu punto de partida» con la fecha y los mismos números guardados, sin opción de repetirlo.
- [x] **Dado** un perfil con el test hecho, **cuando** lo borro, **entonces** se ofrece guardar un respaldo antes (ya tiene progreso), y el respaldo exportado contiene la sesión y sus respuestas.
- [x] **Dado** el texto del test, **cuando** corre `npm run test:contenido`, **entonces** se comprueba que tiene entre 300 y 600 palabras, párrafos, 5 preguntas (2 literales, 2 de inferencia y 1 de idea principal), 4 opciones distintas por pregunta y una sola correcta.

## 4. Contratos de datos

**Sin cambio de versión del esquema:** `sesiones` y `respuestas` ya existen en la versión 1 y el respaldo ya las valida ([plan-tecnico.md](../plan-tecnico.md), 5.1).

```ts
// src/motor/resultado.ts: se suma el modo «libre» (lectura sin guía: se mide como manual)
export type ModoLectura = "manual" | "automatico" | "libre";

// src/contenido/textos.ts (contenido estático)
export type TipoPregunta = "literal" | "inferencia" | "critica" | "vocabulario" | "idea_principal";
export type Pregunta = {
  id: string; // por ejemplo «test-inicial-1»
  tipo: TipoPregunta;
  enunciado: string;
  opciones: string[]; // 4
  correcta: number;
};
export type TextoCurso = {
  id: string; // «test-inicial»
  titulo: string;
  parrafos: string[];
  es_test: boolean;
  preguntas: Pregunta[];
};
export const TEST_INICIAL: TextoCurso;

// src/datos/contratos.ts
export type Sesion = {
  id: string;
  perfil_id: string;
  texto_id: string;
  leccion_id: string | null;
  palabras: number;
  tiempo_ms: number;
  ppm: number | null;
  comprension_pct: number;
  ppm_efectiva: number | null;
  modo: "manual" | "automatico" | "libre";
  tamano_salto: number | null; // null sin grupos (test sin guía)
  palabras_por_grupo_media: number | null;
  con_guia: boolean;
  ppm_configurada: number | null;
  es_test: boolean;
  fiable: boolean;
  creado_en: string;
};
export type Respuesta = {
  id: string;
  sesion_id: string;
  pregunta_id: string;
  opcion_elegida: number;
  correcta: boolean;
};

// Nuevos métodos de RepositorioProgreso
/** En UNA transacción: sesión, respuestas y la lección como completada (si se indica). */
guardarLectura(
  perfilId: string,
  sesion: Omit<Sesion, "id" | "perfil_id">,
  respuestas: Omit<Respuesta, "id" | "sesion_id">[],
  leccionId: string | null,
): Promise<Resultado<Sesion>>;
/** El test del punto de partida guardado, o null si no se hizo. */
obtenerPuntoDePartida(perfilId: string): Promise<Resultado<Sesion | null>>;
```

## 5. Fuera de alcance

- El texto del test final (Unidad 8) y el índice de dificultad para compararlos (decisión 5).
- XP, racha y medallas por terminar el test (lote C).
- Comparar con sesiones anteriores en los resultados.

## 6. Decisiones para Edson

**Aprobadas por Edson el 2026-12-31, todas según lo recomendado** (checkpoint 1 del lote A).

1. **Quién escribe el texto y cuándo lo revisas (P-04).** Propuesta: escribo un texto **original** de unas 400 palabras, neutro (no es de ningún género del curso), con sus 5 preguntas y distractores, y lo dejo en [contenido.md](../contenido.md). Lo revisas en el checkpoint 2 del lote junto con todo lo demás. *(Recomendado: cambiar un texto después es barato.)* Alternativa: te lo muestro antes de programar.
2. **Cronómetro a la vista durante el test.** La maqueta aprobada mostraba un cronómetro corriendo. Propuesta: **no mostrarlo** mientras se lee, porque empuja a apurarse, y la teoría pide una lectura natural ([teoria-lectura-veloz.md](../teoria-lectura-veloz.md), 11.2). El tiempo se ve en los resultados. *(Recomendado.)*
3. **Hacer el test después.** Propuesta: en «¡Perfil creado!», «Ir al punto de partida» como botón principal y «Más tarde» como enlace. *(Recomendado: sin presión.)* Alternativa: obligatorio antes de ver la ruta.
4. **Repetir el test.** Propuesta: **no se repite**; tocar su nodo muestra el resultado guardado. Repetir el mismo texto infla el resultado (efecto de práctica, [teoria-lectura-veloz.md](../teoria-lectura-veloz.md), 11.3). *(Recomendado.)* Si se sale a mitad, no se guarda nada y se puede empezar de nuevo.
5. **Texto del test final.** Propuesta: escribirlo **cuando se haga la Unidad 8** (fase 10), con el mismo largo (±3 %) y el mismo índice de dificultad que este. *(Recomendado: ahora no se usa.)* Alternativa: escribir los dos textos ahora.

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `calcularResultado` en modo `libre` (mide como manual) | unitaria | Historia 2 |
| Validación del texto del test (palabras, párrafos, 5 preguntas con sus tipos, opciones) | contenido | Historia 2 |
| `guardarLectura`: una transacción, sin escritura parcial si falla, perfil inexistente, lección completada | unitaria (fake-indexeddb) | Historia 2 |
| Respaldo con sesión y respuestas: exportar e importar en base limpia | unitaria | Historia 2 |
| Flujo completo: crear perfil, explicación, lectura sin punto, pausa, «Terminé», preguntas y resultados con el reloj simulado | E2E | Historias 1 y 2 |
| «Salir» con confirmación sin guardar; «Más tarde»; test hecho muestra el resultado sin repetir | E2E | Historias 1 y 2 |
| Nunca hay velocidad sin comprensión; el rojo no aparece; sin conexión y CSP reales | E2E | Historia 2 |

Casos borde: tiempo casi cero (tocar «Terminé» al instante); recargar a mitad del test (empieza de nuevo, no se guarda nada); cuota llena al guardar; modo temporal.

## 9. Cómo probarlo (en el checkpoint 2 del lote)

1. Crea un perfil nuevo y toca «Ir al punto de partida». Lee la explicación.
2. Lee el texto a tu ritmo, prueba «Pausa» y toca «Terminé». Comprueba que ya no puedes volver al texto.
3. Responde las 5 preguntas y mira tus resultados.
4. «Continuar»: en la ruta, el test está hecho y «Detective de hábitos» es la actual.
5. Toca el test hecho: ves tu punto de partida y no se puede repetir.
6. Revisa el texto y las preguntas (P-04): dime qué cambiarías.

---

## Resultado *(se completa al cerrar)*

- **Arnés:** en verde (2026-12-31). Pasan las verificaciones rápidas, con 1978 pruebas unitarias, de las cuales 67 son nuevas. El validador de contenido confirma el texto: 372 palabras, 7 párrafos y 5 preguntas. Pasan también las 381 pruebas de navegador, de las cuales 35 son nuevas. El arnés completo corre al cerrar el lote.
- **Defecto encontrado por @QA:** el respaldo no aceptaba `null` en `ppm`, `ppm_efectiva`, `tamano_salto` y `palabras_por_grupo_media` de una sesión. Corregido.
- **Hallazgos del revisor:** dos bloqueantes, los dos corregidos:
  - El cronómetro seguía corriendo con el cuadro «¿Salir?» abierto, y ahí no había pausa en segundo plano. Ahora abrir «Salir» pausa la lectura y «Seguir con el test» la reanuda.
  - El punto rojo del logo se veía durante la lectura. Ahora el encabezado se oculta como en el lector.
- **Sugerencias aplicadas:**
  - Los resultados se muestran después de intentar guardar, así el aviso de error no se pierde.
  - El punto de partida se busca por el texto del test inicial, para no confundirlo con el test final.
  - Una sesión incompleta importada de un respaldo se muestra sin números.
  - La nota de lectura superficial también aparece en «Tu punto de partida».
  - El foco va a «Terminé» al leer y a «Seguir leyendo» en pausa.
  - Las preguntas del test se reescribieron con opciones de largo parejo, un distractor que el enunciado no descarta, la pregunta 4 de inferencia de verdad y la idea principal sin repetir el título.
- **Decidido en el checkpoint 2 (2026-12-31):** una lectura de más de 1500 PPM es no fiable con cualquier comprensión (`PPM_MAXIMA_FIABLE`), con su propia nota: «Fue tan rápido que no podemos medirlo bien. Lee a tu ritmo de siempre.» Vale también para «Probar el lector». El texto y las preguntas del test quedan aprobados (P-04).
- **Para más adelante:** extraer la composición y el escalado de renglones que hoy comparten el test y «Probar el lector».
- **Defecto conocido, para el lote B:** el test no reescala la letra si se gira el teléfono o cambia el ancho de la ventana durante la lectura (le falta el ResizeObserver que sí tiene «Probar el lector»). Lo encontró @QA al cerrar el lote A.
- **Commit en la rama del lote:** dc9332b (más cecd562, del cierre del lote)
- **Aprobación de Edson (lote):** 2026-12-31
- **PR del lote:** https://github.com/edson-alvarez-orellana/turboletras/pull/13
