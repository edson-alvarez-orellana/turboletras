# Bolt 004: Maqueta del lector y los resultados

- **UT:** UT-0 (Diseño)
- **Fase:** 2 (maqueta navegable), tercer Bolt
- **Estado:** Cerrado
- **Rama:** no aplica (la maqueta no es código de producción)
- **Fecha de plan:** 2026-12-17
- **Cierre:** 2026-12-17

## 0. Cómo se reparte lo que falta de la fase 2

El plan original dejaba en este Bolt cuatro cosas: el lector, los resultados, el perfil con logros y ajustes, y la revisión final. Es demasiado para una sola prueba tuya, y **el lector es la pantalla más delicada de toda la app**. Propongo **dividirlo en dos Bolts** (decisión 1):

| Bolt | Contenido |
|---|---|
| 002 y 003 (cerrados) | Entrada y perfiles; punto de partida, ruta y lección |
| **004 (este)** | **Lector con el punto rojo** (manual y automático) y **resultados** (4 variantes) |
| 005 (propuesto) | Logros, perfil, ajustes, respaldo (exportar e importar), recordatorio de respaldo, borrar perfil, y la **revisión final** de toda la maqueta en móvil, tablet y escritorio |

Si prefieres un solo Bolt, se une todo y este plan crece; dime y lo rehago.

## 1. Qué se construye

Dos pantallas nuevas en la misma maqueta ([maqueta/index.html](../diseno/maqueta/index.html)):

- El **lector**: el texto en renglones fijos, el **punto rojo** que salta de grupo en grupo en modo **manual** y **automático**, pausa, cronómetro, tamaño de letra y barra de progreso. Es la pantalla central del producto.
- Los **resultados**: comprensión, PPM efectiva (**siempre junto a la comprensión**), comparación con la sesión anterior, XP y racha, en cuatro variantes según de dónde vengas.

El lector de la maqueta **muestra la propuesta de [motor-lector.md](../motor-lector.md)** (secciones 2.1 a 2.5, pendiente P-09) con el capítulo de ejemplo, para que la veas funcionando y puedas **confirmar o ajustar P-09 antes de la fase 5** (decisión 2). Es una demostración con datos escritos a mano: **no es el motor** y no se reutiliza como código.

## 2. Cómo se verá funcionando

- En la **ruta** aparece la tarjeta **⚡ Juego del día**. Al tocarla se abre el **lector** con el capítulo «El reloj que no marcaba la hora» y un botón **Empezar a leer**.
- Lees tocando **Siguiente** (o el texto, o la barra espaciadora): el **punto rojo** salta bajo el centro de cada grupo de palabras. Puedes pausar, cambiar a **automático** (de 100 a 500 PPM), cambiar el **tamaño de letra** y salir con confirmación.
- Al terminar, el cronómetro se detiene y aparecen las 5 preguntas; después, los **resultados**.
- También ves los resultados de las otras tres variantes: **automático**, **punto de partida** y **juego** (la lección de Encuentra tu renglón). La pantalla provisional "¡Lección completa!" del Bolt 003 desaparece.

## 3. Historias y criterios de aceptación

### Historia 1: Lector con el punto rojo

> Como persona que practica, quiero leer con un punto que me marque el ritmo, para no perder el sitio y avanzar sin releer por inercia.

**Texto y grupos** (propuesta de P-09, escrita a mano en la maqueta con salto 2):

- [x] **Dado** el lector, **cuando** abro el capítulo, **entonces** veo el texto en **renglones cortos** (hasta 32 caracteres con letra normal), con una línea en blanco entre párrafos, y el botón **Empezar a leer**; no hay mascota, confeti ni colores fuertes: **lo único que se mueve es el punto**.
- [x] **Dado** el texto agrupado, **cuando** reviso los datos de muestra, **entonces** cada palabra aparece **una sola vez y en orden**, ningún grupo pasa de **18 caracteres** (salvo una palabra sola más larga), ninguno cruza un fin de oración, un cambio de párrafo, unos dos puntos o una raya de diálogo, y ninguno termina en una palabra funcional (`de`, `la`, `con`, `y`, `que`…) salvo que sea imposible evitarlo.
- [x] **Dado** un renglón, **cuando** lo miro, **entonces** contiene **grupos completos** (ningún grupo queda partido entre dos renglones) y **ningún renglón pasa de R caracteres** (R = 32 con letra normal).

**El punto rojo:**

- [x] **Dado** que toco **Empezar a leer**, **cuando** el cronómetro arranca, **entonces** el punto rojo aparece **justo debajo de la línea** del primer grupo, **centrado bajo el grupo** (a menos de 2 px del centro), no en la unión de dos palabras.
- [x] **Dado** el modo manual, **cuando** toco **Siguiente**, el texto o pulso **Espacio** o la **flecha derecha**, **entonces** el punto salta al siguiente grupo; con el botón **Atrás** vuelve uno (en esta maqueta el retroceso está permitido).
- [x] **Dado** que el punto cambia de renglón o llega cerca del borde inferior, **cuando** avanza, **entonces** la pantalla se desplaza sola y el renglón actual **sigue visible**.

**Modo automático:**

- [x] **Dado** el modo automático, **cuando** elijo una velocidad entre **100 y 500 PPM** y empiezo, **entonces** el punto avanza solo, y la pantalla dice "**Velocidad configurada: N PPM** (no es una medición)".
- [x] **Dado** el reparto del tiempo de la sección 2.5 de [motor-lector.md](../motor-lector.md), **cuando** se calculan los tiempos de los grupos, **entonces** su **suma** es igual a `palabras ÷ PPM × 60 000 ms` (con un error de 1 ms o menos), con pausa extra al fin de oración, de párrafo y de renglón.
- [x] **Dado** que pauso, **cuando** el cronómetro está detenido, **entonces** **el tiempo no avanza** y, al reanudar, sigue desde el mismo grupo. Lo mismo pasa si la pestaña queda en segundo plano.

**Tamaño de letra y dispositivos:**

- [x] **Dado** el control **Aa** con tres opciones (pequeña, normal, grande), **cuando** cambio la opción **en pausa o antes de empezar**, **entonces** el texto se recompone con R = **40, 32 o 26** caracteres, el punto **sigue en el mismo grupo** y el tamaño real de la letra llena el ancho disponible (entre 15 y 30 px).
- [x] **Dado** el mismo texto y la misma opción de letra, **cuando** lo abro a **360, 768 y 1280 px** o giro la pantalla, **entonces** cada renglón tiene **exactamente las mismas palabras**; solo cambia el tamaño de la letra.
- [x] **Dado** `prefers-reduced-motion`, **cuando** el punto salta, **entonces** aparece en su nuevo lugar **sin animación**.

**Salida y fin:**

- [x] **Dado** cualquier momento de la lectura, **cuando** toco **✕**, **entonces** pide confirmación ("La lectura se reinicia") y el cronómetro queda en pausa mientras decido.
- [x] **Dado** que avanzo desde el último grupo, **cuando** termina el texto, **entonces** el cronómetro se detiene y llego a las **5 preguntas** (el mismo componente del Bolt 003); al terminarlas veo los **resultados**.

### Historia 2: Resultados (cuatro variantes)

> Como persona que terminó una lección, quiero ver cómo me fue sin que la velocidad me engañe, para saber si estoy leyendo mejor.

- [x] **Dado** una lectura en **manual**, **cuando** veo los resultados, **entonces** aparecen: **Comprensión 4 de 5 (80 %)**, **PPM efectiva 182** (con la cuenta visible: *228 PPM × 80 %*), comparación con la sesión anterior ("+12 frente a tu lectura anterior"), **+15 XP**, la racha y Safy celebrando. La velocidad **nunca** aparece fuera de la tarjeta de comprensión.
- [x] **Dado** una lectura en **automático**, **cuando** veo los resultados, **entonces** se muestra la **comprensión** y la "velocidad configurada (no es una medición)", y **no** aparece ni PPM ni PPM efectiva; un texto explica "para medir tu velocidad, lee en manual".
- [x] **Dado** el **punto de partida**, **cuando** termino sus 5 preguntas, **entonces** los resultados dicen "Este es tu punto de partida", muestran PPM efectiva con su comprensión, **no** comparan con nada y explican que se usará para ver cuánto avanzas.
- [x] **Dado** la lección del **juego** (Encuentra tu renglón), **cuando** termino el mini test con 3 de 5 o más, **entonces** los resultados muestran solo comprensión y XP (no hubo lectura cronometrada).
- [x] **Dado** cualquier variante, **cuando** toco **Continuar**, **entonces** vuelvo a la ruta; **y** si la comprensión es menor que el mínimo de muestra (3 de 5), sigue apareciendo la pantalla **Repetir** del Bolt 003, sin quitar XP.
- [x] **Dado** cualquier pantalla de resultados, **cuando** la leo, **entonces** el tono no culpa ("Hoy costó. Mañana va a salir mejor." si fue baja) y los números llevan la etiqueta "datos de muestra".

### Criterios transversales (todas las pantallas de la maqueta, incluidas las de los Bolts 002 y 003)

- [x] **Dado** un ancho de 360, 768 y 1280 px, **cuando** veo cada pantalla, **entonces** no hay texto cortado ni scroll horizontal, y todo botón, opción o control mide **44 px o más**.
- [x] **Dado** que uso solo el teclado, **cuando** recorro con Tab cualquier pantalla, **entonces** cada elemento interactivo recibe el foco con un anillo visible, el orden es lógico y el lector se maneja con **Espacio** y **flecha derecha** (**criterio arrastrado del Bolt 003**).
- [x] **Dado** el modo oscuro, **cuando** mido el contraste de los textos y de los anillos de foco, **entonces** cumplen **AA** (4,5:1 para texto, 3:1 para componentes) (**arrastrado del Bolt 003**).
- [x] **Dado** `prefers-reduced-motion` activado, **cuando** recorro la maqueta, **entonces** no hay rebotes, confeti ni saltos animados (**arrastrado del Bolt 003**).
- [x] La maqueta **sigue sin pedir recursos externos** ni dar errores en la consola.
- [x] **Dado** que el diseño final de la lectura usa la tipografía Literata, **cuando** abro la maqueta, **entonces** se usa una serif del sistema como aproximación (la fuente real se aloja en la fase 3) y no se pide nada fuera.

## 4. Contratos de datos

Sin cambios (la maqueta no guarda nada). Los grupos del texto, los tiempos y los números de los resultados son **datos de muestra dentro del archivo**.

## 5. Fuera de alcance

- Logros, perfil, ajustes, respaldo, recordatorio de respaldo y borrar perfil (**Bolt 005**), y la revisión final de todo.
- Saltos de 3 y 4 palabras, el bloqueo del retroceso de la Unidad 2, el lector **sin guía** de los tests y el botón de ayuda de las fases sin guía.
- El **motor real**: no se escribe agrupación ni composición reutilizable; solo lo mínimo para la demostración.
- Calcular PPM de verdad con las lecturas de quien prueba: los resultados llevan **números de muestra**.
- Sonidos, medallas reales, tipografías alojadas, código de producción, React o PWA.

## 6. Decisiones pendientes para Edson

1. **Dividir lo que falta de la fase 2** en este Bolt (lector y resultados) y un **Bolt 005** (perfil, logros, ajustes, respaldo y revisión final). Lo recomiendo; si no, se une todo.
2. **Usar esta maqueta para decidir P-09.** El lector mostrará la propuesta de [motor-lector.md](../motor-lector.md): grupos por peso visual con palabras funcionales unidas a la siguiente, **punto en el centro del grupo** (no en la unión de dos palabras), **renglones fijos de 32 caracteres** iguales en todos los aparatos y **tiempo por grupo según su peso**. ¿Estás de acuerdo en que, después de probarlo, confirmes o ajustes P-09 mirando esto (y no solo el texto del documento)?
3. **Cómo se llega al lector.** Propongo la tarjeta **⚡ Juego del día** en la ruta (como en el boceto de [diseno-ui.md](../diseno-ui.md), sección 5.4), que abre la Luciérnaga con el capítulo de ejemplo. El nodo "Luciérnaga" (hecho) seguiría solo avisando que ya lo completaste. ¿Te parece bien?

Sin que lo preguntemos, estas decisiones ya van en el plan: la velocidad automática empieza en 200 PPM (rango de 100 a 500 de la especificación); el capítulo y sus 5 preguntas son los del punto de partida (en la app real serían capítulos distintos); y el salto es 2, el de la Unidad 1.

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| Los grupos de muestra cumplen las reglas (cada palabra una vez y en orden, tope de 18, fronteras, sin palabra funcional al final) | Prueba automática sobre los datos | Historia 1 |
| Ningún renglón pasa de R y ningún grupo se parte, con R = 40, 32 y 26 | Prueba automática | Historia 1 |
| Mismos renglones con las mismas palabras a 360, 768 y 1280 px y al girar | Prueba automática en Edge | Historia 1 |
| El punto queda a menos de 2 px del centro del grupo y debajo de la línea | Prueba automática en Edge | Historia 1 |
| La suma de tiempos es `palabras ÷ PPM × 60 000` (error de 1 ms o menos) | Prueba automática | Historia 1 |
| La pausa detiene el tiempo y al reanudar sigue del mismo grupo | Prueba automática | Historia 1 |
| Espacio, flecha derecha, Atrás, Siguiente y tocar el texto avanzan bien; el auto-scroll mantiene visible el renglón | Prueba automática y manual | Historia 1 |
| Las cuatro variantes de resultados muestran lo indicado y **ninguna** muestra PPM sin comprensión | Prueba automática de textos | Historia 2 |
| Recorrido con Tab en todas las pantallas: cada control recibe foco con anillo visible | Prueba automática | Transversales |
| Contraste AA (claro y oscuro) de textos y anillos de foco | Cálculo automático | Transversales |
| `prefers-reduced-motion` emulado: sin animaciones | Prueba automática | Transversales |
| Sin recursos externos ni errores en la consola | Revisión del archivo y de la consola | Privacidad |
| Recorrido completo en el celular (claro y oscuro, vertical y horizontal) | Prueba manual de Edson | Todas |

Casos borde obligatorios aplicables (ver [../ai-dlc.md](../ai-dlc.md), sección 7.1): texto con diálogos y párrafos, grupo de una sola palabra, último grupo del texto, pausa justo en un cambio de renglón, cambiar el tamaño de letra a mitad de la lectura y salir con confirmación a mitad de una lectura automática.

## 9. Cómo probarlo (para el checkpoint 2)

1. Abre la maqueta en el celular, entra a la **ruta** y toca **⚡ Juego del día**.
2. Toca **Empezar a leer** y avanza en manual. Mira dónde cae el punto y si el ritmo se siente natural (**esto es lo que confirma P-09**).
3. Pausa, cambia el tamaño de letra y comprueba que el punto sigue donde iba. Gira el celular.
4. Vuelve a empezar en **automático** (prueba 150 y 300 PPM) y pausa a mitad.
5. Termina la lectura, responde las 5 preguntas y mira los resultados. Repite para ver también la variante automática.
6. Haz el punto de partida y la lección del juego para ver las otras dos variantes.
7. Prueba **✕ Salir** a mitad de una lectura.
8. Prueba en la computadora y con solo el teclado (Tab, Espacio, flecha derecha).
9. Dime qué cambiar y si apruebas.

---

## Resultado *(se completa al cerrar)*

- **Plan aprobado por Edson (checkpoint 1):** 2026-12-17, con las tres propuestas (dividir la fase 2 en los Bolts 004 y 005, usar esta maqueta para decidir P-09, y entrar al lector desde "Juego del día").
- **Pruebas hechas por Claude (2026-12-17, Edge sin ventana, 143 comprobaciones, 0 fallas):**
  - **Datos del lector:** los 66 grupos (132 palabras) reproducen el texto original palabra por palabra y cumplen las reglas de [motor-lector.md](../motor-lector.md): tope de 18 caracteres, peso de 2,5 como máximo, sin cruzar fronteras duras, sin rayas de diálogo dentro de un grupo y sin terminar en palabra funcional. La composición con R = 40, 32 y 26 no pasa de R, no parte grupos, cierra renglón en cada párrafo y reproduce el texto. La suma de los tiempos es exactamente palabras ÷ PPM × 60 000 (100, 200, 350 y 500 PPM).
  - **Punto rojo:** centrado a menos de 2 px del grupo y justo debajo de la línea. Siguiente, tocar el texto, Espacio, flecha derecha, flecha izquierda y Atrás funcionan. En el recorrido completo en manual, el grupo actual quedó visible sobre los controles en los 65 avances.
  - **Dispositivos:** mismos renglones a 360, 768, 1280 y 800×360 (girado); solo cambia la letra (de 21,9 a 29,9 px). La letra pequeña y la grande recomponen con R = 40 y 26, y el punto sigue en el mismo grupo.
  - **Pausa y modo automático:** la pausa detiene el tiempo y reanuda en el mismo grupo; la pestaña en segundo plano pausa sola; en automático a 500 PPM la lectura terminó sola en 16,2 s frente a 15,8 s esperados (el resto es el retraso normal de los temporizadores). El slider va de 100 a 500 PPM.
  - **Salir:** ✕ pausa la lectura y pide confirmación; "Seguir aquí" la deja en pausa; "Salir" vuelve a la ruta.
  - **Resultados:** las 4 variantes muestran lo planeado; la velocidad nunca aparece fuera de la tarjeta de comprensión; en automático no hay PPM efectiva; con 5 de 5 en el juego salen +20 XP y con 3 de 5, +10 XP; con menos de 3 aparece "Repetir" con el tono amable.
  - **Transversales:** 20 pantallas a 360, 768 y 1280 px sin scroll horizontal, con todo dentro de la pantalla y botones de 44 px o más; el lector en sus 5 estados también; recorrido con Tab en las 20 pantallas (todo control recibe el foco con anillo); contraste AA en claro y oscuro (405 textos); anillo de foco de 4:1 o más; movimiento reducido emulado; sin recursos externos ni errores de consola.
  - **Defecto encontrado y corregido durante la construcción:** los botones **Pausa** y **Siguiente** quedaban fuera de la pantalla porque **Atrás** ocupaba todo el ancho. Las pruebas automáticas no lo veían (los elementos fijos no cuentan en el scroll); se vio en las capturas. Se arregló el CSS y se añadieron pruebas de "todo dentro de la pantalla".
  - Capturas revisadas a 360 y 1280 px, en claro y oscuro.
- **Sin comprobar todavía:** que el **orden** de Tab sea el más natural (solo se comprobó que todo control recibe el foco); salir a mitad de una lectura **automática** (se probó en manual); pausar justo en un cambio de renglón; el aspecto en un iPhone y un Android reales y con la tipografía Literata verdadera (la maqueta usa una serif del sistema); y lo que **tú** sientes del ritmo del punto, que es lo que decide P-09.
- **Observación de diseño:** en modo automático, el botón **Pausa** queda pequeño junto a **Atrás**; Edson no pidió cambiarlo, así que queda como está. Se puede revisar en la revisión final del Bolt 005.
- **Decisión sobre P-09 tras ver el lector:** Edson aprobó el Bolt sin pedir ajustes al lector (ritmo del punto, grupos ni renglones). **P-09 sigue formalmente abierta en [decisiones.md](../decisiones.md)**: la propuesta queda como la base de la fase 5 y Edson la confirma (o la ajusta) de forma explícita antes de empezarla, como indica el roadmap.
- **Aprobación de Edson (checkpoint 2):** 2026-12-17 ("apruebo el bolt 4"). Los puntos "sin comprobar" pasan a la revisión final del Bolt 005.
