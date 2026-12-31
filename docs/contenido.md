# Contenido: textos, géneros y preguntas

## 1. Principios

- Una **historia por capítulos** que avanza a lo largo de las unidades, para que el usuario quiera seguir leyendo.
- Capítulos de **300 a 600 palabras**.
- Textos originales, con control de longitud y dificultad, y preguntas de comprensión hechas a medida para cada fragmento.
- No muy infantiles y fáciles de entender (público desde 10 años y jóvenes).
- Géneros: **Misterio**, **Aventura** y **Ciencia ficción suave**, más la opción **Mezclar** (por defecto, rota el género por capítulo).
- Más adelante: lecturas extra de dominio público (por ejemplo, leyendas de Bécquer, tradiciones de Ricardo Palma).

Requisitos adicionales de los textos de test y del índice de dificultad: [plan-tecnico.md](plan-tecnico.md), sección 8.

## 2. Estado del contenido

| Género | Capítulo 1 | Notas |
|---|---|---|
| Misterio | Escrito: «El reloj que no marcaba la hora» | ~150 palabras: **hay que ampliarlo a 300-600** |
| Aventura | Pendiente | Mismo formato |
| Ciencia ficción suave | Pendiente | Mismo formato |

## 3. Capítulo de ejemplo (Misterio, capítulo 1)

**«El reloj que no marcaba la hora»**

> Mateo llegó al colegio con las zapatillas empapadas y una sola idea en la cabeza: el reloj de la plaza se había detenido otra vez. Pero esta vez era distinto. Las manecillas marcaban las 3:17, la misma hora en que, hacía exactamente un año, la biblioteca del barrio se había quedado sin su libro más antiguo.
>
> —No es casualidad —susurró Lucía, su mejor amiga, mientras sacaba una libreta con la tapa llena de estrellas—. Alguien quiere que lo notemos.
>
> Los dos cruzaron la plaza corriendo. Al pie del reloj, medio escondido entre las hojas mojadas, brillaba un sobre pequeño. No tenía remitente. Solo una frase escrita con tinta plateada: «Si buscas la respuesta, mira donde el tiempo termina».
>
> Mateo y Lucía se miraron. Arriba, el reloj dio un chasquido, como si respirara.

### Preguntas de comprensión

| # | Pregunta | Respuesta | Tipo |
|---|---|---|---|
| 1 | ¿Qué hora marcaba el reloj de la plaza? | 3:17 | Literal |
| 2 | ¿Qué había pasado hacía un año a esa misma hora? | La biblioteca se quedó sin su libro más antiguo. | Literal |
| 3 | ¿Qué decía la frase del sobre? | «Si buscas la respuesta, mira donde el tiempo termina». | Literal |

**Versión con opciones (aprobada por Edson el 2026-12-29, Bolt 016).** Es la que usa «Lector de prueba». La correcta va en negrita; las preguntas 4 y 5 son de **inferencia** e **idea principal** (tipos en [teoria-lectura-veloz.md](teoria-lectura-veloz.md), sección 8.3).

1. *(Literal)* ¿Qué hora marcaban las manecillas del reloj de la plaza? 3:07 · **3:17** · 7:13 · 1:37
2. *(Literal)* ¿Qué había pasado hacía un año a esa misma hora? El reloj de la plaza se detuvo por primera vez · Lucía encontró un sobre con tinta plateada · **La biblioteca del barrio se quedó sin su libro más antiguo** · El colegio cerró por la lluvia
3. *(Literal)* ¿Qué decía la frase del sobre? **«Si buscas la respuesta, mira donde el tiempo termina»** · «Si buscas el libro, mira donde el reloj empieza» · «La respuesta está en la biblioteca» · «No es casualidad»
4. *(Inferencia)* ¿Por qué Lucía dice que «no es casualidad»? Porque Mateo llegó con las zapatillas empapadas · Porque el sobre no tenía remitente · Porque el reloj da un chasquido todos los días · **Porque el reloj se detuvo a la misma hora en que desapareció el libro**
5. *(Idea principal)* ¿De qué trata sobre todo el texto? Un niño llega tarde al colegio por la lluvia · **Dos amigos encuentran una pista de un misterio ligado al reloj y al libro perdido** · Cómo se arregla un reloj antiguo · Una niña que colecciona libretas con estrellas

> Las preguntas de las lecciones deben incluir distractores plausibles, como estas.

## 4. Test de lectura del punto de partida (Unidad 0, J-0.1)

**Borrador escrito por Claude el 2026-12-31 para el Bolt 018 (lote A). Edson lo revisa en el checkpoint 2 del lote (P-04).** Es el mismo para todos, no pertenece a ningún género del curso y se lee **sin guía**. Tiene 372 palabras en 7 párrafos. El test final (Unidad 8) se escribirá con el mismo largo (±3 %) y la misma dificultad.

**«El huerto en la azotea»** (id `test-inicial`)

> Cuando la directora anunció que el colegio iba a tener un huerto, nadie entendió dónde lo pondrían. El patio era pequeño, estaba cubierto de cemento y en los recreos no cabía ni una pelota más. Entonces ella señaló hacia arriba, y todos levantaron la vista hacia la azotea, donde solo había tanques de agua y unas sillas viejas.
>
> Valentina se anotó la primera semana. No sabía nada de plantas, pero le gustaba la idea de tener algo propio que cuidar. El profesor de ciencias, don Ramiro, llegó con bolsas de tierra, cajones de madera y un cuaderno donde anotaba todo: cuánta agua recibía cada cajón, cuántas horas de sol tenía y qué semillas se habían sembrado.
>
> Los primeros días fueron un desastre. El viento de la tarde volaba las hojas más tiernas y las palomas se comían las semillas antes de que pudieran brotar. Matías, que siempre tenía una opinión sobre todo, dijo que en una azotea jamás crecería nada. Valentina no le respondió, pero esa noche se quedó pensando en el problema.
>
> Al día siguiente llegó con un rollo de malla que su abuela usaba en el gallinero. Entre todos la estiraron sobre los cajones y la sujetaron con piedras. Don Ramiro propuso además mover los cajones junto al muro más alto, donde el viento pegaba con menos fuerza. Lo anotó en el cuaderno con letras grandes: «Prueba número dos».
>
> Pasaron tres semanas. Una mañana, Valentina subió antes de la primera clase y vio unas hojitas verdes que asomaban entre la tierra oscura. Eran los rabanitos, los más rápidos en crecer. Bajó corriendo a avisar y, por primera vez, Matías subió sin que nadie se lo pidiera.
>
> Al final del semestre el huerto tenía lechugas, tomates pequeños, cebollín y una planta de hierbabuena que se había extendido más de lo previsto. Con la primera cosecha prepararon una ensalada para todo el curso. Matías se sirvió dos veces y, entre bocado y bocado, admitió que se había equivocado.
>
> Don Ramiro guardó el cuaderno en la biblioteca para que el curso siguiente supiera qué había funcionado y qué no. En la última página, Valentina escribió una sola frase: «Casi todo lo que sale mal la primera vez se puede intentar de otra manera».

### Preguntas (la correcta en negrita)

Las opciones tienen largos parecidos, para que la correcta no se note por ser la más larga, y la idea principal no repite el título (que se ve durante la lectura). Revisadas tras la revisión del Bolt 018.

1. *(Literal)* ¿Qué problema tuvieron los primeros días? Se acabó el agua de los tanques y no pudieron regar las plantas · **El viento volaba las hojas y las palomas comían las semillas** · La tierra llegó mojada y los cajones de madera se pudrieron · Don Ramiro perdió el cuaderno con todas sus notas del huerto
2. *(Literal)* ¿Qué fue lo primero que creció? Las lechugas · Los tomates pequeños · **Los rabanitos** · La hierbabuena
3. *(Inferencia)* ¿Por qué Matías subió a la azotea sin que nadie se lo pidiera? Porque tenía su clase de ciencias justo en la azotea · Porque quería quitar la malla que habían puesto · Porque quería demostrar que nada iba a crecer · **Porque ver que algo había crecido le dio curiosidad**
4. *(Inferencia)* ¿Qué muestra la frase que Valentina escribió en el cuaderno? **Que aprendió a no rendirse ante un primer fracaso** · Que prefería no volver a sembrar en la azotea · Que Matías siempre tuvo razón sobre el huerto · Que el cuaderno de notas ya no servía para nada
5. *(Idea principal)* ¿De qué trata sobre todo el texto? Unos estudiantes que fracasan y abandonan su idea del huerto · **Unos estudiantes que no se rinden hasta que su huerto crece** · Una pelea entre Valentina y Matías por el huerto del colegio · Un profesor que enseña a cuidar plantas con un cuaderno

## 5. Detective de hábitos (Unidad 0, J-0.2)

**Borrador escrito por Claude el 2026-12-31 para el Bolt 019 (lote A). Edson lo revisa en el checkpoint 2 del lote (P-04).** Todas las preguntas tienen las mismas tres respuestas: «Casi nunca» (0 puntos), «A veces» (1) y «Seguido» (2). No hay respuestas buenas ni malas. Se muestran los **dos hábitos con más puntos** (desempate por el orden de la tabla) y solo si suman 2 o más. La pregunta de vocalización habla de labios y murmullo, no de la voz interna (P-10, punto 2, confirmado el 2026-12-31).

| Orden | Hábito | Pregunta | Frase que muestra Safy | Unidad |
|---|---|---|---|---|
| 1 | `perder_renglon` | Al pasar al renglón siguiente, ¿te pierdes o lees dos veces el mismo? | Perder el renglón: con la guía visual vas a practicar no perder el lugar. | 1 |
| 2 | `distraccion` | ¿Te das cuenta de que leíste un párrafo entero pensando en otra cosa? | Distraerte al leer: seguir un ritmo con la guía te ayuda a mantener la atención. | 1 |
| 3 | `regresiones` | ¿Vuelves atrás a releer una palabra aunque ya la entendiste? | Volver atrás sin necesidad: vas a practicar releer solo cuando de verdad sirve. | 2 |
| 3 | `regresiones` | ¿Relees una oración completa por costumbre, sin que haga falta? | (la misma) | 2 |
| 4 | `palabra_a_palabra` | ¿Sientes que lees palabra por palabra, una a la vez? | Leer palabra por palabra: vas a practicar leer en grupos de palabras. | 3 |
| 5 | `vocalizacion` | Cuando lees en silencio, ¿mueves los labios o murmuras? | Mover los labios al leer: vas a practicar leer por frases, sin murmurar. | 4 |
| 6 | `olvidar_lo_leido` | Al terminar una página, ¿te cuesta contar de qué trataba? | Olvidar lo que leíste: vas a practicar encontrar las ideas clave y resumir. | 5 |
| 7 | `palabras_dificiles` | ¿Te detienes mucho cuando aparece una palabra que no conoces? | Frenarte en palabras difíciles: vas a practicar deducirlas por el contexto. | 6 |
| 8 | `mismo_ritmo` | ¿Lees todo al mismo ritmo, sea un cuento, una tarea o la búsqueda de un dato? | Leer todo al mismo ritmo: vas a practicar cambiar de marcha según lo que lees. | 7 |

Mensaje cuando ningún hábito suma 2 puntos: «¡Bien! No vemos hábitos que te frenen mucho. Igual vas a practicar para leer todavía mejor.»

## 6. Pendientes de contenido

1. Ampliar el capítulo 1 de Misterio a 300-600 palabras.
2. Escribir el capítulo 1 de Aventura y de Ciencia ficción con el mismo formato.
3. Escribir el texto del test final, equivalente al inicial (sección 4), cuando se haga la Unidad 8.
4. Escribir los capítulos y preguntas de las unidades 1 a 8.
5. Conservar los párrafos y diálogos en el texto al cargarlo en el lector (el prototipo los aplanaba).
