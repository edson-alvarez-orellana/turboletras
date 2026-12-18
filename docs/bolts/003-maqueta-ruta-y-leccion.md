# Bolt 003: Maqueta de ruta y lección

- **UT:** UT-0 (Diseño)
- **Fase:** 2 (maqueta navegable), segundo Bolt de tres
- **Estado:** Cerrado (2026-12-17)
- **Rama:** no aplica (la maqueta no es código de producción)
- **Fecha de plan:** 2026-12-17
- **Cierre:** 2026-12-17

## 0. Dónde encaja

La maqueta es **un solo archivo que crece** (`docs/diseno/maqueta/index.html`). El Bolt 002 hizo la entrada y los perfiles. Este Bolt agrega lo que se ve **después de crear el perfil**: el punto de partida, la ruta y una lección completa. El Bolt 004 hará el lector con el punto rojo, los resultados, el perfil y los ajustes.

| Bolt | Contenido |
|---|---|
| 002 (cerrado) | Bienvenida, crear perfil, elegir perfil, importar respaldo |
| **003 (este)** | Punto de partida, ruta del curso, lección (explicación, juego de ejemplo, mini test) |
| 004 | Lector, resultados, perfil y logros, ajustes y respaldo, revisión final en móvil, tablet y escritorio |

## 1. Qué se construye

Las pantallas del **primer recorrido del curso**: el **punto de partida** (Unidad 0), la **ruta** con sus nodos y una **lección completa** con explicación, un juego de ejemplo y el mini test de comprensión. Todo con datos de muestra, sin guardar nada.

Las pantallas del lector (con el punto rojo que se mueve) y de resultados **no** se hacen aquí; donde el flujo las necesite habrá un aviso "esto se diseña en el Bolt 004".

## 2. Cómo se verá funcionando

- Al terminar de crear un perfil, el botón **Ir al punto de partida** (que en el Bolt 002 solo mostraba un aviso) lleva a una pantalla que explica la lectura de prueba, sin presión, y a una lectura de muestra sin guía con cronómetro. Luego vienen las preguntas.
- Después aparece la **ruta**: arriba tu racha, tu XP y tu meta del día; en el centro los nodos de la Unidad 1 en un camino sinuoso (hechos con estrellas, el actual con Safy al lado, el resto bloqueados con candado); abajo la barra de navegación.
- Tocar el nodo actual abre la **lección**: una pantalla de explicación, un juego de ejemplo y un mini test de una pregunta por pantalla, con retroalimentación inmediata. Al final, una pantalla provisional que avisa que los resultados se diseñan en el Bolt 004.
- Se ve bien en móvil, tablet y escritorio. En escritorio la ruta lleva menú a la izquierda y panel de racha a la derecha ([diseno-ui.md](../diseno-ui.md), sección 8).

## 3. Historias y criterios de aceptación

### Historia 1: Ruta del curso

> Como persona con un perfil, quiero ver mi ruta y saber cuál es mi siguiente lección, para empezar a practicar sin pensar qué sigue.

- [x] **Dado** la ruta, **cuando** la abro, **entonces** veo arriba racha, XP y meta del día, el título "Unidad 1: Guía visual", los nodos de sus lecciones en camino sinuoso y la barra inferior **Ruta, Logros, Perfil**.
- [x] **Dado** los nodos de muestra, **cuando** los miro, **entonces** distingo cuatro estados **sin depender solo del color**: hecha (palomita y estrellas), actual (resaltada, con Safy y un mensaje corto), bloqueada (candado y gris) y el repaso de cierre de la unidad.
- [x] **Dado** un nodo bloqueado, **cuando** lo toco, **entonces** se explica con una frase amable por qué no se puede abrir todavía ("Termina la lección anterior"), sin sonido de error ni castigo.
- [x] **Dado** el nodo actual, **cuando** lo toco, **entonces** empieza la lección (Historia 2).
- [x] **Dado** la barra inferior, **cuando** toco **Logros** o **Perfil**, **entonces** aparece un aviso "se diseña en el Bolt 004" y vuelvo a la ruta sin perder nada.
- [x] **Dado** la Unidad 0 ya hecha, **cuando** miro la ruta, **entonces** aparece como una franja resumida y tocable ("Unidad 0: Punto de partida, completa"), sin ocupar la pantalla.

### Historia 2: Lección con explicación, juego y mini test

> Como persona que practica, quiero una lección corta y clara que termine comprobando si entendí, para sentir que avanzo.

- [x] **Dado** que empiezo la lección, **cuando** veo cada pantalla, **entonces** hay una **barra de progreso** arriba y un botón **Salir** que pide confirmación ("¿Salir? Esta lección se reinicia") con opciones claras.
- [x] **Dado** la explicación, **cuando** la leo, **entonces** cabe en **una pantalla**, con Safy y un dibujo simple, sin números científicos ni promesas de velocidad ([teoria-lectura-veloz.md](../teoria-lectura-veloz.md), sección 13).
- [x] **Dado** el juego de ejemplo (ver decisión 1), **cuando** lo juego, **entonces** puedo completar **3 rondas** con sus opciones táctiles, con un mensaje de acierto o de "casi" según el tono de [diseno-ui.md](../diseno-ui.md) (sección 6), y sin vidas ni cuenta atrás de presión.
- [x] **Dado** el mini test, **cuando** respondo, **entonces** veo **una pregunta por pantalla con 3 opciones** y retroalimentación inmediata: al acertar, "¡Muy bien!"; al fallar, la respuesta correcta y una pista breve, sin culpar.
- [x] **Dado** que termino las preguntas, **cuando** hay **3 de 5 aciertos o más**, **entonces** llego a una pantalla provisional "¡Lección completa!" con el aviso de que los resultados reales se diseñan en el Bolt 004.
- [x] **Dado** que termino con **menos de 3 de 5** aciertos, **cuando** veo el resultado, **entonces** aparece "Casi. Repetimos con otro texto, sin perder nada", con el botón **Repetir** (ver decisión 3). No se quita XP ni vidas.
- [ ] **Dado** cualquier pantalla de la lección, **cuando** uso solo el teclado, **entonces** puedo elegir opciones, avanzar y salir, y el foco se ve.

### Historia 3: Punto de partida (Unidad 0)

> Como persona nueva, quiero entender qué es la lectura de prueba y hacerla sin presión, para tener un punto de comparación honesto.

- [x] **Dado** el botón **Ir al punto de partida** de "Perfil creado", **cuando** lo toco, **entonces** llego a una pantalla de explicación: es una lectura corta **sin guía**, "no hay notas malas", lee como lees siempre, y luego van 5 preguntas.
- [x] **Dado** la lectura de prueba, **cuando** aparece, **entonces** veo el texto de ejemplo ([contenido.md](../contenido.md), sección 3) en renglones cortos, **sin punto rojo ni mascota**, con un cronómetro visible y el botón **Terminé**.
- [x] **Dado** que toco **Terminé**, **cuando** empiezan las preguntas, **entonces** **no se puede volver al texto** y se usa el **mismo componente de mini test** de la lección (5 preguntas: 2 literales, 2 de inferencia y 1 de idea principal).
- [x] **Dado** que termino las 5 preguntas, **cuando** veo el cierre, **entonces** aparece un aviso "tu PPM efectiva se muestra en los resultados (Bolt 004)" y un botón que lleva a la **ruta**.
- [x] **Dado** cualquier pantalla del punto de partida, **cuando** la miro, **entonces** **nunca** aparece la velocidad sola: la maqueta no muestra ningún PPM antes de los resultados ([producto.md](../producto.md), principio de la PPM efectiva).

### Criterios transversales (valen para todas las pantallas nuevas)

- [x] **Dado** un ancho de 360, 768 y 1280 px, **cuando** veo cada pantalla, **entonces** no hay texto cortado ni scroll horizontal; en tablet el contenido va centrado hasta 640 px; en escritorio la ruta usa tres columnas (menú, ruta de hasta 600 px y panel de racha y metas).
- [ ] **Dado** cualquier botón, opción o nodo, **cuando** lo mido, **entonces** su zona táctil es de **44 px o más** y tiene foco visible con teclado.
- [ ] **Dado** el modo oscuro del sistema o el interruptor de revisión, **cuando** la abro, **entonces** todo se ve con la paleta oscura, con contraste AA.
- [ ] **Dado** `prefers-reduced-motion`, **cuando** se activa, **entonces** no hay rebotes ni confeti.
- [x] La maqueta **sigue sin pedir recursos externos** (sin fuentes, scripts ni imágenes de terceros).
- [x] **Dado** la barra de revisión, **cuando** hay más de 5 pantallas, **entonces** se agrupa en un **menú desplegable "Pantallas"** para no ocupar media pantalla en el móvil (era un problema ya visto en el Bolt 002).

## 4. Contratos de datos

Sin cambios (la maqueta no guarda nada). El texto del punto de partida, las 5 preguntas, las rondas del juego y los nodos de la ruta son **datos de muestra dentro del archivo**.

## 5. Fuera de alcance

- El **lector con punto rojo en movimiento**, los resultados reales, el perfil, los logros y los ajustes (Bolt 004).
- Calcular PPM, comprensión, XP, racha o estrellas de verdad: son números de muestra.
- Las demás unidades (2 a 8), los otros juegos y el contenido definitivo (P-04).
- Guardar datos, sonidos, código de producción, React o PWA.
- Fijar el valor de la **nota mínima** (P-08): el 3 de 5 de esta maqueta es solo un valor de muestra para poder ver las dos salidas.

## 6. Decisiones pendientes para Edson

1. **Juego de ejemplo.** Recomiendo **J-1.2 "Encuentra tu renglón"** ([juegos-y-ejercicios.md](../juegos-y-ejercicios.md)): es de la Unidad 1 (la que muestra la ruta), se juega eligiendo entre 3 opciones y no necesita el lector real. La alternativa es **J-3.1 "Relámpago"**, más vistoso (las palabras se muestran un instante), pero pertenece a la Unidad 3, que en la ruta estaría bloqueada. ¿Cuál prefieres?
2. **Preguntas del punto de partida.** El capítulo de ejemplo tiene solo 3 preguntas literales; faltan las de **inferencia** y **idea principal** ([contenido.md](../contenido.md), sección 3). Para la maqueta escribiré preguntas provisionales con distractores y las marcaré como "borrador, por revisar en P-04". *(Corrección al construir: el test de 5 preguntas pide 2 literales, 2 de inferencia y 1 de idea principal, así que son **3** provisionales, no 2: las 2 literales salen del capítulo existente. El mini test de la lección también usa preguntas provisionales, sobre un pasaje corto original.)* **Aprobado por Edson.**
3. **Camino de "no alcancé la nota".** Propongo mostrar también esta salida (repetir con otro texto) usando 3 de 5 como valor de muestra, para que veas cómo se siente y si el tono es el correcto. **No fija P-08.** ¿Lo incluimos o prefieres ver solo el camino feliz?
4. **Ruta de la maqueta.** Propongo mostrar la **Unidad 1** con 5 nodos: Luciérnaga (hecha, 3 estrellas), Encuentra tu renglón (actual), Dedo y lápiz, Capítulo guiado y Repaso (bloqueados). ¿Te parece bien?

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| Sin recursos externos (buscar `src=`, `@import` y `http`, ignorando el `xmlns` de los SVG) | Revisión del archivo | Privacidad |
| Anchos 360, 768 y 1280 sin desbordes, en todas las pantallas nuevas | Capturas en Edge a cada ancho | Transversales |
| Zonas táctiles de 44 px o más y foco visible | Prueba automática en el navegador y recorrido con Tab | Transversales |
| Los 4 estados de nodo se distinguen sin color (escala de grises) | Revisión visual | Historia 1 |
| Mini test con 5 de 5, 3 de 5 y 2 de 5 aciertos lleva a la pantalla correcta | Prueba manual | Historia 2 |
| **Salir** pide confirmación y no pierde la ruta | Prueba manual | Historia 2 |
| No se puede volver al texto del punto de partida tras **Terminé** | Prueba manual | Historia 3 |
| Ninguna pantalla muestra PPM sin comprensión | Revisión de textos | Historia 3 |
| Recorrido completo con el celular (modo claro y oscuro) | Prueba manual de Edson | Todas |

## 9. Cómo probarlo (para el checkpoint 2)

1. Abre el enlace de la maqueta en el celular y crea un perfil.
2. Toca **Ir al punto de partida**, lee la muestra, toca **Terminé** y responde las preguntas.
3. En la ruta, toca un nodo con candado y lee el mensaje; luego toca el nodo actual.
4. Haz la lección: explicación, juego y mini test. Responde una vez bien todo y otra vez mal para ver las dos salidas.
5. Prueba **Salir** a mitad de la lección y **Logros** y **Perfil** en la barra inferior.
6. Gira el celular, prueba en modo oscuro y en la computadora (tres columnas).
7. Dime qué cambiar y si apruebas.

---

## Resultado *(se completa al cerrar)*

- **Plan aprobado por Edson (checkpoint 1):** 2026-12-17, con las cuatro propuestas de la sección 6 (juego J-1.2, preguntas provisionales, salida "repetir" con 3 de 5 de muestra y ruta de la Unidad 1 con 5 nodos).
- **Pruebas hechas por Claude (2026-12-17, Edge sin ventana, 76 comprobaciones, 0 fallas):**
  - Sin recursos externos (ni `src`, `href`, `@import` ni `url()` externos) ni errores de consola o de red.
  - 15 pantallas a 360, 768 y 1280 px: sin scroll horizontal y con todos los botones, opciones y nodos de 44 px o más.
  - Punto de partida completo: la lectura no tiene punto rojo ni mascota, el cronómetro avanza, **Terminé** lleva a las preguntas, el texto ya no se ve y el cierre no muestra PPM suelto.
  - Mini test con 5, 3 y 2 aciertos: 5 y 3 llevan a "Lección completa" y 2 a "Repetir"; al fallar se ve la respuesta correcta y una pista.
  - Juego: 3 rondas, luego el pasaje completo (8 renglones).
  - **Salir:** abre la confirmación con el foco en "Seguir aquí", lo devuelve al cerrarla y "Salir" vuelve a la ruta.
  - Ruta: 1 nodo hecho, 1 actual, 2 bloqueados y el repaso, cada uno con su texto de estado; el nodo bloqueado avisa con amabilidad; **Logros** avisa del Bolt 004 sin salir de la ruta; la franja de la Unidad 0 se expande.
  - Escritorio: tres columnas (menú de 200 px, centro de 540 px y panel de 220 px) y sin pestañas móviles; los formularios no pasan de 480 px.
  - Capturas revisadas a 360 y 1280 px, en modo claro y oscuro.
- **Preguntas provisionales:** 3 del punto de partida y las 5 del mini test, marcadas en pantalla como "borrador, por revisar (P-04)". El pasaje de Lola es un texto original de muestra.
- **Sin comprobar todavía:** recorrido completo solo con el teclado (Tab) y foco visible en los componentes nuevos; contraste AA medido en modo oscuro; `prefers-reduced-motion` (solo está el CSS); que los 4 estados de nodo se distingan en escala de grises (hay icono y texto, pero no se miró así); la maqueta en un iPhone real y en un Android; el aspecto de los 12 avatares del Bolt 002.
- **Aprobación de Edson (checkpoint 2):** 2026-12-17. Los criterios que quedaron abiertos (teclado y foco, contraste AA en modo oscuro, `prefers-reduced-motion`) y lo "sin comprobar" pasan al **Bolt 004**, que los cierra para todas las pantallas.
