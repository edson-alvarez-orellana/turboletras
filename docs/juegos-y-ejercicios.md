# Juegos y ejercicios por unidad

> Catálogo de los "juegos" que forman las lecciones del curso, con la técnica que entrena cada uno. Parte de las técnicas de [teoria-lectura-veloz.md](teoria-lectura-veloz.md) y de las categorías del método ILVEM ([metodo-ilvem.md](metodo-ilvem.md)) y de los libros de referencia (juegos J-L.x en [libros-de-referencia.md](libros-de-referencia.md)), y las traduce en mecánicas que se pueden construir **sin servidor**.
> Estado: **v1.1** (2026-12-11). **Catálogo del MVP aprobado por Edson** (20 juegos, ver sección 3); el resto sigue siendo propuesta de diseño (P-10 en [decisiones.md](decisiones.md)). El resumen de ILVEM no incluye ejercicios concretos: los juegos son **de diseño propio** inspirados en sus categorías.
> Estructura del curso: [curso.md](curso.md). Una lección = explicación breve + **juego (ejercicio)** + mini test de comprensión.

---

## 1. Reglas de diseño de todos los juegos

1. **Velocidad y comprensión siempre juntas.** Ningún juego muestra una velocidad sin la comprensión asociada.
2. **Una sola habilidad por juego** y **un solo cambio a la vez** (tipo de guía o tamaño de salto, nunca ambos).
3. **Corrección local y automática:** opción múltiple, tocar, ordenar o arrastrar, y tiempos medidos por la app. **Sin texto libre** que haya que calificar (no hay servidor).
4. **Cortos:** de 1 a 4 minutos por juego, de 3 a 5 por lección.
5. **Tests y reto final sin guía** (ver [producto.md](producto.md), sección 3). Los juegos de práctica pueden llevarla.
6. **En modo automático no hay medición de PPM:** es la velocidad configurada.
7. **Repetir no castiga:** nada de vidas ni corazones; si no se alcanza la nota mínima, se repite con otro texto (D-33).
8. **Sin promesas.** Los textos de cada juego no dicen "leerás el doble de rápido"; explican qué se entrena.
9. **Accesibles:** tamaño de letra ajustable, tema claro y oscuro, sin parpadeo rápido, objetivos táctiles grandes, avance por teclado, `prefers-reduced-motion`.
10. **Los textos de test no se reutilizan** como práctica (efecto de práctica).

### Etiquetas

| Etiqueta | Significado |
|---|---|
| **Evidencia** | **Sólida**, **Moderada**, **Limitada** o **Sin transferencia demostrada** (se usa como calentamiento o diversión, sin promesas) |
| **Origen** | **[Teoría]** ya definido en la documentación; **[ILVEM]** inspirado en una categoría del resumen; **[Edson]** técnica descrita por Edson, que **no está en el resumen**; **[Propia]** idea de diseño del proyecto |
| **MVP** | **Sí** si entra en las unidades 0 a 3 (primera versión) |

> Las citas de evidencia son orientativas; **verificar la fuente original antes de mostrar una cifra o una afirmación en la app** ([teoria-lectura-veloz.md](teoria-lectura-veloz.md), sección 16).

---

## 2. Catálogo por unidad

### Unidad 0: Punto de partida

| ID | Juego | Cómo se juega | Técnica y origen | Mide | Evidencia | MVP |
|---|---|---|---|---|---|---|
| J-0.1 | **Test de lectura** | Lee un texto fijo, **sin guía**, con cronómetro; luego 5 preguntas (2 literales, 2 inferenciales, 1 de idea principal) | Medición válida [Teoría] | PPM, comprensión, PPM efectiva | Sólida (medición) | Sí |
| J-0.2 | **Detective de hábitos** | 8 a 10 preguntas con 3 respuestas (por ejemplo, "¿Cuántas veces vuelves atrás sin necesidad?"). Al final, el zorro muestra tus 2 hábitos principales y qué unidades los trabajan | Diagnóstico de hábitos [ILVEM] | Perfil de hábitos (autoinforme) | Limitada (orientativo) | Sí |
| J-0.3 | **Mi meta** | Elige género, meta diaria en minutos y tamaño de letra | Hábito y preferencia [Propia] | Configuración | n. a. | Sí |

### Unidad 1: Guía visual

| ID | Juego | Cómo se juega | Técnica y origen | Mide | Evidencia | MVP |
|---|---|---|---|---|---|---|
| J-1.1 | **Luciérnaga** | Lectura guiada manual con el punto rojo, grupos de **salto 2**; tocas "Siguiente" al ritmo que sientes | Guía visual y ritmo [Teoría]; saltos oculares y puntos de fijación [ILVEM] | **Regularidad del ritmo** (qué tan parejos son tus toques) y comprensión | Limitada a moderada | Sí |
| J-1.2 | **Encuentra tu renglón** | Lees un renglón guiado; al llegar al final eliges, entre 3 opciones, **cuál es la primera palabra del renglón siguiente** | Barrido de retorno sin perder el sitio [Propia] | Aciertos y tiempo de reacción | Sin transferencia demostrada (se usa como calentamiento) | Sí |
| J-1.3 | **Dedo y lápiz** | Lección guiada con un **libro en papel**: 2 minutos con el dedo bajo la línea; registras cuántas líneas leíste (Bolt 021: líneas, no páginas) | Transferencia al papel [Teoría] | Autorregistro | Limitada | Sí |
| J-1.4 | **Capítulo guiado** | Lees un capítulo corto de tu historia con el punto rojo y respondes el mini test | Núcleo del curso [Teoría] | PPM (manual), comprensión | Moderada | Sí |

### Unidad 2: Adiós a las regresiones

| ID | Juego | Cómo se juega | Técnica y origen | Mide | Evidencia | MVP |
|---|---|---|---|---|---|---|
| J-2.1 | **Sin marcha atrás** | Lectura con el retroceso **bloqueado**. La app cuenta cuántas veces intentaste volver y al final te lo muestra ("Intentaste volver 4 veces y aun así acertaste 5 de 5: no hacía falta releer") | Reducir regresiones inútiles [Teoría]; "destrucción creativa" de hábitos [ILVEM] | Intentos de retroceso, comprensión | Moderada | Sí |
| J-2.2 | **Releer con propósito** | Tienes **2 relecturas por texto**, de un párrafo cada una. Úsalas solo cuando algo no tenga sentido; ganas bonus si mantienes la comprensión usando pocas | Regresión útil frente a inútil [Teoría] | Relecturas usadas, comprensión | Moderada | Sí |
| J-2.3 | **¿Releer o seguir?** | Se muestran situaciones breves (un pronombre que no se entiende, una palabra rara, una frase confusa) y eliges si conviene releer o seguir leyendo | Metacognición lectora [Teoría] | Aciertos de decisión | Moderada | Sí |

### Unidad 3: Campo visual

| ID | Juego | Cómo se juega | Técnica y origen | Mide | Evidencia | MVP |
|---|---|---|---|---|---|---|
| J-3.1 | **Relámpago** | Aparece un grupo de palabras (hasta unos 18 caracteres) durante una fracción de segundo (empieza en ~500 ms y baja según aciertos); luego eliges lo que viste entre 3 opciones | Campo visual, ejercicio de exposición breve [ILVEM] | Aciertos y tiempo de exposición | **Limitada:** no hay evidencia sólida de que mejore la lectura corriente; se presenta como juego y calentamiento, sin promesas | Sí |
| J-3.2 | **Columna central** | Texto en renglones cortos (12 a 18 caracteres) y un punto rojo en el centro de cada renglón: **una fijación por renglón** | Aprovechar el campo visual con una fijación central [ILVEM; Teoría] | Comprensión | Limitada a moderada | Sí |
| J-3.3 | **Trocitos de sentido** | Una oración aparece sin cortes; **tocas** donde la dividirías en ideas. La app compara con el corte de referencia y te muestra las diferencias | Lectura por unidades de pensamiento [ILVEM] | Coincidencia con el corte de referencia | Moderada (en niños), mixta en adultos | Sí |
| J-3.4 | **Ordena los trozos** | Una oración se muestra en 3 o 4 trozos desordenados y los arrastras para reconstruirla | Unidades de pensamiento [ILVEM] | Aciertos y tiempo | Limitada | Sí |
| J-3.5 | **Saltos más largos** | Lectura guiada manual, primero con **salto 3** y luego **salto 4**, con texto fácil; el salto crece solo si la comprensión supera el umbral | Progresión de la guía [Teoría] | PPM (manual) y comprensión | Moderada | Sí |
| J-3.6 | **Pirámide** | Una pirámide de palabras: la cima es **una sola palabra** y cada fila añade más, hasta una base de unos 18 a 20 caracteres. Bajas **por el centro**, con una fijación por fila. Después de cada pirámide, una pregunta comprueba lo que de verdad viste (por ejemplo, "¿Qué palabra estaba al extremo derecho de la fila 4?"). Si aciertas, la siguiente pirámide es un poco más ancha; si fallas, se queda igual | Campo visual: ver cada vez más con una fijación [Edson; ILVEM: campo visual] | **Hasta qué fila llegas bien** = tu campo cómodo (se guarda y puede sugerir tu tamaño de salto) | **Limitada:** no hay evidencia sólida de que amplíe el campo ni de que mejore la lectura corriente; sí es una buena medida y práctica de fijación central. Se presenta sin promesas | Sí |

### Unidad 4: Ritmo y voz interna

| ID | Juego | Cómo se juega | Técnica y origen | Mide | Evidencia | MVP |
|---|---|---|---|---|---|---|
| J-4.1 | **Metrónomo** | Lectura en **modo automático** a un ritmo cómodo fijo; si la comprensión alcanza el umbral, sube 10 PPM la próxima vez | Ritmo constante [Teoría] | Velocidad configurada (no es PPM medida) y comprensión | Limitada a moderada | No |
| J-4.2 | **Voz por frases** | Lectura automática con grupos; las instrucciones piden **no mover los labios ni murmurar** (vocalización visible) y dejar que la voz interna suene **por frases**, sin tararear ni contar | Subvocalización: de palabra por palabra a por frases [Teoría]; reducción de la vocalización [ILVEM] | Comprensión | Limitada | No |
| J-4.3 | **Lectura repetida** | Un texto corto se lee **dos veces**; en la segunda se sube un poco el ritmo y se compara la comprensión | Lectura repetida y fluidez [Teoría] | Mejora de comprensión y de ritmo | **Sólida** (fluidez) | No |

### Unidad 5: Comprensión activa

| ID | Juego | Cómo se juega | Técnica y origen | Mide | Evidencia | MVP |
|---|---|---|---|---|---|---|
| J-5.1 | **Antes de leer** | Se muestran el título y la primera línea; predices de qué trata (opción múltiple) y después de leer se compara | Previsualizar [Teoría; SQ3R] | Acierto de la predicción | Sólida (estrategias) | No |
| J-5.2 | **La idea principal** | Eliges la mejor frase-resumen entre 4: una muy general, una muy específica, una incorrecta y la acertada | Idea principal [ILVEM; Teoría] | Aciertos | Sólida | No |
| J-5.3 | **Tres niveles** | Preguntas de nivel **literal**, **inferencial** y **crítico**, con la etiqueta de cada tipo para que aprendas a reconocerlas | Comprensión literal, inferencial y crítica [ILVEM] | Aciertos por nivel | Moderada | No |
| J-5.4 | **Resumen exprés** | Se muestran 8 oraciones de un texto breve; marcas las 3 más importantes | Resumir [Teoría; ILVEM: técnicas de estudio] | Coincidencia con la selección de referencia | Moderada | No |
| J-5.5 | **Recordar sin mirar** | El texto desaparece y respondes de memoria. **Al día siguiente** vuelve una pregunta de ese texto | Recuperación y repetición espaciada [Teoría] | Retención a 1 día | **Sólida** | No |
| J-5.6 | **Mapa de ideas** | Arrastras 4 o 5 elementos del cuento (personaje, lugar, problema, pista, solución) a sus casillas | Organizadores gráficos [ILVEM: técnicas de estudio] | Aciertos | Moderada | No |

### Unidad 6: Vocabulario y contexto

| ID | Juego | Cómo se juega | Técnica y origen | Mide | Evidencia | MVP |
|---|---|---|---|---|---|---|
| J-6.1 | **Detective de palabras** | Una palabra poco común aparece en una oración; usas las pistas del contexto (sinónimo, contraste, ejemplo o definición) para elegir su significado | Deducir por contexto [Teoría] | Aciertos y tipo de pista | Moderada a sólida | No |
| J-6.2 | **Partes de palabra** | Descompones o armas palabras con prefijos, raíces y sufijos (*des-*, *in-*, *-mente*, *-ción*) | Morfología [Teoría] | Aciertos | Moderada | No |
| J-6.3 | **¿Clave o seguir?** | Decides si una palabra desconocida es clave para entender o se puede pasar por alto | Cobertura léxica y priorización [Teoría] | Aciertos | Limitada | No |
| J-6.4 | **Cadena de imágenes** | Aprendes 5 palabras nuevas asociando una imagen o una mini historia; al día siguiente vuelven como repaso | Memoria con asociación e imágenes mentales [ILVEM]; repetición espaciada [Teoría] | Retención a 1 día | Moderada a sólida | No |

### Unidad 7: Velocidad flexible

| ID | Juego | Cómo se juega | Técnica y origen | Mide | Evidencia | MVP |
|---|---|---|---|---|---|---|
| J-7.1 | **Cambio de marcha** | Tres textos con tres objetivos (disfrutar, estudiar, buscar un dato) y la meta de elegir el ritmo adecuado a cada uno | Tipos de lectura (Carver) [Teoría] | Comprensión según objetivo | Moderada | No |
| J-7.2 | **Caza-datos** | Encuentra un dato (fecha, nombre, cifra) en un texto lo más rápido posible; sin preguntas de comprensión | *Scanning* [Teoría]; agudeza y observación [ILVEM] | Tiempo y aciertos | Moderada para la habilidad de rastreo | No |
| J-7.3 | **Hojear** | 20 segundos para hojear un texto y luego 3 preguntas generales sobre la idea global | *Skimming* [Teoría] | Aciertos | Moderada | No |
| J-7.4 | **Semáforo** | Lectura automática a tres velocidades (cómoda, retadora, difícil); marcas cuán fácil resultó y la app calcula tu **rango personal** con buena comprensión | Ritmo flexible [Teoría] | Rango de velocidad con comprensión mínima | Limitada | No |

### Unidad 8: Reto final

| ID | Juego | Cómo se juega | Técnica y origen | Mide | Evidencia | MVP |
|---|---|---|---|---|---|---|
| J-8.1 | **Retest** | Texto equivalente al de la Unidad 0, **sin guía**, con cronómetro y 5 preguntas | Medición válida [Teoría] | PPM, comprensión, PPM efectiva y **mejora respecto al inicio** | Sólida (medición) | No |
| J-8.2 | **Reto sin punto** | Lectura de práctica sin la guía; XP extra y medalla "Leí sin ayuda" | Retirada de la guía [Teoría] | Comprensión | Moderada | No |
| J-8.3 | **Mi evolución** | Gráfico de tus sesiones y tus medallas | Retroalimentación honesta [Teoría] | Tendencia (promedio de las últimas 3 sesiones) | n. a. | No |

### Calentamientos opcionales (transversales)

| ID | Juego | Cómo se juega | Técnica y origen | Evidencia | MVP |
|---|---|---|---|---|---|
| J-C.1 | **Ojo de águila** | Encuentra la palabra distinta entre varias muy parecidas, en 30 segundos | Búsqueda visual y observación [ILVEM] | **Sin transferencia demostrada:** solo calentamiento y diversión | Sí |
| J-C.2 | **Pausa de enfoque** | 30 segundos de respiración guiada antes de leer; se puede saltar | Concentración y control mental [ILVEM] | **Sin transferencia demostrada:** solo calentamiento, sin promesas | Sí |

---

## 3. Qué entra en la primera versión (unidades 0 a 3)

**Juegos del MVP [Decidido, 2026-12-11]:** J-0.1 a J-0.3, J-1.1 a J-1.4, J-2.1 a J-2.3, J-3.1 a J-3.6, J-C.1 y J-C.2 (**18 juegos**), más **J-L.1 Mitad de la palabra**, **J-L.2 Palabras con huecos** y **J-L.9 Cuento en columna** (Unidad 3, desde los libros de referencia): **21 juegos en total** (J-L.2 se añadió el 2026-12-17). Si el MVP resulta pesado, J-L.1, J-L.2 y J-L.9 pasan a la versión siguiente.

**Juegos de los libros, ubicación aprobada** (ficha completa en [libros-de-referencia.md](libros-de-referencia.md)):

| Id | Juego | Ubicación |
|---|---|---|
| J-L.1 | Mitad de la palabra | **MVP**, Unidad 3 |
| J-L.9 | Cuento en columna | **MVP**, Unidad 3 |
| J-L.2 | Palabras con huecos | **MVP**, Unidad 3 (subió el 2026-12-17; antes: versión posterior, Unidad 6) |
| J-L.3 | Prueba de la frase repetida | Versión posterior, Unidad 4 |
| J-L.5 | Ventanilla | Versión posterior, Unidad 3 o 4 |
| J-L.6 | Pausa de ojos | Versión posterior, transversal |
| J-L.7 | Pregunta primero | Versión posterior, Unidad 7 |
| J-L.4, J-L.8, J-L.10 | Dos columnas, Familia de palabras, Fotos | **Fuera por ahora** (se solapan con J-3.2 y J-3.5, o tienen prioridad baja o media) |

**Capacidades nuevas que exigen respecto al lector básico:**

| Capacidad | La necesitan | Notas |
|---|---|---|
| Lectura guiada (punto rojo, manual y automática) | J-1.1, J-1.4, J-3.2, J-3.5 | Ya especificada ([motor-lector.md](motor-lector.md)) |
| Test sin guía con cronómetro | J-0.1 | Ya especificado |
| Cuestionario de opciones | J-0.2, J-2.3 | Interfaz simple |
| **Exposición breve** de un texto (mostrar y ocultar con precisión de milisegundos) | J-3.1 | **Nueva.** Probar la precisión en dispositivos reales; un solo destello por intento, sin parpadeo repetido |
| Contar intentos de retroceso y relecturas | J-2.1, J-2.2 | Pequeño añadido al motor |
| Tocar para cortar y arrastrar para ordenar | J-3.3, J-3.4 | Interfaz táctil accesible (con alternativa de teclado) |
| Selección de respuesta con tiempo de reacción | J-1.2, J-C.1 | Interfaz simple |
| Registro de autoevaluación (páginas, líneas) | J-1.3 | Un campo numérico |
| Filas centradas con una marca central y una pregunta de comprobación por fila | J-3.6 (y J-3.2) | Reutiliza el componente de "Columna central"; el largo de cada fila se calcula en caracteres |
| Texto con partes tapadas (mitad de las letras, letras o palabras ocultas) y respuesta por elección o escritura | J-L.1, J-L.2 | Los huecos de J-L.2 se generan al autorar la frase (no al azar) y se validan con el script de contenido; la escritura necesita alternativa de elección para móvil |

**Contenido que exigen:** cortes de referencia para las oraciones de J-3.3 y J-3.4 (se autoran junto a los textos y se validan con el script de contenido), listas de frases para J-3.1 y palabras para J-C.1, las opciones de J-1.2 y las frases de J-L.2 con sus niveles de dificultad (cuántas letras se quitan; debe haber una sola solución razonable por hueco).

---

## 4. Consecuencias para el modelo de datos y el contenido

Cambios a definir en el **Bolt** que corresponda (no se implementan aún):

1. **Tipo de ejercicio** en el contenido de cada lección: `lectura_guiada`, `lectura_automatica`, `test_lectura`, `cuestionario_habitos`, `relampago`, `columna_central`, `cortar_ideas`, `ordenar_trozos`, `elegir_resumen`, `previsualizar`, `mapa_ideas`, `recordar_sin_mirar`, `detective_palabras`, `partes_palabra`, `caza_datos`, `hojear`, `calentamiento`, y los de los libros que entren (`mitad_palabra`, `palabras_huecos`, `cuento_columna`).
2. **Tipo de pregunta nuevo:** `critica`, que se suma a `literal`, `inferencia`, `vocabulario` e `idea_principal`.
3. **Resultados por juego:** una tabla `resultados_juego` (perfil, juego, fecha, puntaje y métricas propias como intentos de retroceso o tiempo de exposición), distinta de `sesiones`, que sigue reservada a las lecturas con PPM. **Hecho en el Bolt 024** (esquema versión 2, D-44) para «Encuentra tu renglón» y «Dedo y lápiz»; los juegos nuevos suman su valor de `juego`.
4. **Datos del perfil:** el resultado de J-0.2 (hábitos) y el **campo cómodo** medido por J-3.6 se guardan en el perfil.
5. **Repasos programados** para J-5.5 y J-6.4: una tabla `repasos` (perfil, elemento, próxima fecha), calculada localmente.
6. **Respaldo:** exportar e importar deben incluir las tablas nuevas, con migración del archivo ([plan-tecnico.md](plan-tecnico.md), sección 5.4).
7. **Medallas** posibles: "Sin marcha atrás" (J-2.1 sin intentos de retroceso), "Ojo de águila", "Cazador de ideas" (J-3.3).

---

## 5. Riesgos y salvaguardas

| Riesgo | Salvaguarda |
|---|---|
| Que los juegos de campo visual ("Relámpago") se presenten como "amplían tu visión" | Texto honesto en la lección: es práctica de aprovechar cada fijación; sin promesas ([teoria-lectura-veloz.md](teoria-lectura-veloz.md), sección 13) |
| Destellos de texto que molestan a personas sensibles | Un solo destello por intento, exposición mínima de unos 150 ms, opción de desactivar el juego y alternativa sin destello |
| Premiar la velocidad sin comprensión en los juegos | Todo puntaje de juego de lectura incluye la comprensión |
| Mucho contenido que producir (cortes de referencia, banco de frases, opciones) | Plantillas y script de validación; se empieza por las unidades 0 a 3 |
| Juegos que dependen de texto libre | Solo opción múltiple, tocar, ordenar o arrastrar |
| Parecerse al material de un tercero | Diseño propio; no se copian ejercicios del curso ([metodo-ilvem.md](metodo-ilvem.md), sección 5) |
