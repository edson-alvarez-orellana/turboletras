# Motor del lector: especificación

El motor es lógica en TypeScript puro, sin React (ver [plan-tecnico.md](plan-tecnico.md), sección 4.2). Esta especificación sale del diseño original y de un prototipo funcional cuyo código completo se conserva en [referencia/prototipo-lector.md](referencia/prototipo-lector.md).

## 1. Cronómetro integrado

- Arranca al tocar **"Empezar a leer"** y se detiene al terminar el texto.
- **PPM** = palabras ÷ minutos.
- **PPM efectivas** = PPM × porcentaje de comprensión (para que la velocidad no engañe).
- Permite pausar. En modo automático, la pausa detiene también el tiempo.

## 2. Punto rojo (puntero)

- El texto se divide en **grupos de N palabras** (N = 2, 3 o 4).
- Cada grupo es un elemento que **nunca se parte entre dos líneas** (`white-space: nowrap`).
- Posición del punto, siempre **justo debajo de la línea de texto**:
  - Grupo con cantidad **par** de palabras (2 o 4): en la **unión entre las dos palabras centrales** (punto medio entre el final de una y el inicio de la otra).
  - Grupo con cantidad **impar** (3, o 1 en el último grupo): centrado bajo la **palabra del medio**.
- El punto es grande y brillante, con una pequeña animación al saltar, y respeta `prefers-reduced-motion`.

> **Revisión confirmada por Edson el 2026-12-29 (P-09, D-40).** El prototipo agrupaba solo por cantidad de palabras y ponía el punto en la unión de las palabras centrales. Probándolo se vio que (1) el punto quedaba al final de una palabra con la siguiente entera después, (2) los pares de palabras muy cortas o muy largas rompían el ritmo, y (3) la frase podía quedar partida entre dos filas. Las reglas de las secciones 2.1 a 2.5 corrigen esos tres problemas y **sustituyen** a la agrupación por cantidad y a la regla de posición par o impar de arriba.

### 2.1 Principio: el salto se mide en caracteres, no solo en palabras

El campo visual útil es de unos 18 caracteres alrededor del punto de fijación ([teoria-lectura-veloz.md](teoria-lectura-veloz.md), sección 3.2). Las palabras cortas y frecuentes se saltan o se perciben junto a su vecina; las largas necesitan su propia fijación. Por eso el **"tamaño del salto" (2, 3 o 4)** es una **capacidad de peso visual**, no un número exacto de palabras. Lo que sí se garantiza es que cada grupo cabe en un golpe de vista razonable.

**Peso visual de una palabra** (según sus letras, sin contar la puntuación):

| Letras | Peso |
|---|---|
| 1 a 3 | 0,5 |
| 4 a 8 | 1 |
| 9 a 11 | 1,5 |
| 12 o más | 2 |

**Límite de caracteres por grupo** (incluye espacios y puntuación): **18, 22 y 26** para los saltos 2, 3 y 4. Es un tope duro. Los valores son **iniciales y deben calibrarse** con el piloto.

### 2.2 Regla de agrupación

Se recorre el texto de izquierda a derecha y se forma cada grupo así:

1. **Se añade la siguiente palabra** mientras el peso total no pase de N y los caracteres no pasen del tope.
2. **Nunca se cruza una frontera dura:** fin de oración (`.`, `?`, `!`, `…`), cambio de párrafo, dos puntos, punto y coma y raya de diálogo (`—`, que inicia grupo nuevo).
3. **Se prefiere cerrar en una frontera blanda:** coma, raya de inciso o justo antes de una conjunción o un relativo (`y`, `o`, `pero`, `que`, `porque`, `cuando`, `mientras`).
4. **Un grupo no termina en palabra funcional** (artículos, preposiciones, conjunciones, pronombres átonos y posesivos átonos: `el`, `la`, `de`, `en`, `con`, `y`, `que`, `se`, `su`…). Esa palabra pasa al grupo siguiente, de modo que "de la" o "con las" siempre acompañan a la palabra que sigue. Para lograrlo, el peso puede superar a N en **hasta 0,5** (sin pasar nunca del tope de caracteres).
5. **Palabra pesada:** si una palabra por sí sola pesa lo que el salto, forma un grupo de una palabra. Una palabra más larga que el tope también se admite sola.
6. **Grupo demasiado liviano:** si queda por debajo de peso 1 antes de una frontera dura (por ejemplo, "Sí."), se acepta tal cual.
7. **Sin palabra suelta al final de la oración:** si el último grupo de una oración quedaría con una sola palabra, se une al grupo anterior cuando cabe; si no cabe, se **reequilibra**, pasando la última palabra del grupo anterior al último (por ejemplo, `detenido otra | vez.` pasa a `detenido | otra vez.`).
8. **Sin palabra de contenido suelta si puede llevarse a sus vecinas** (D-41). Esta regla tiene prioridad sobre la regla 4. Se aplica a una palabra que no es funcional, no es pesada y no termina en puntuación, cuando queda sola en su grupo. Si el grupo siguiente es del mismo párrafo y empieza con palabras funcionales, la palabra se lleva esas palabras mientras el peso no pase de N (sin el margen de 0,5) ni del tope de caracteres. Hay dos límites:
   - **Deja al menos una funcional** con la palabra de contenido que viene después (`idea en | la cabeza`, no `idea en la | cabeza`). La excepción es que la funcional termine en coma: entonces se la lleva y ahí cierra (`hora en que, | hacía`).
   - **No se lleva nada** si la primera palabra del grupo siguiente es una conjunción o un relativo de la regla 3 (`y`, `pero`, `que`…), ni si empieza con raya. En esos casos la oración empieza otra parte y el corte es natural.

La lista de palabras funcionales es **cerrada** (unas 60 palabras del español) y vive en `src/motor/palabras-funcionales`. Con esta regla, el tamaño real de los grupos varía: en el salto 2 la media será algo mayor que dos palabras en textos con muchas palabras cortas, y habrá grupos de una sola palabra ante palabras largas. La sesión guarda el tamaño pedido y la **media real de palabras por grupo** (ver [plan-tecnico.md](plan-tecnico.md), sección 5.1).

**Ejemplo ilustrativo** (salto 2, primer párrafo del capítulo de ejemplo; se confirmará con una prueba de referencia):

`Mateo llegó | al colegio | con las zapatillas | empapadas | y una sola | idea en | la cabeza: | el reloj | de la plaza | se había | detenido | otra vez.`

La regla 4 se ve en `con las zapatillas`: supera el peso 2 en 0,5 para que `con las` no quede colgando. `empapadas` queda sola por dos motivos. No hay forma de cerrar `empapadas y una` sin terminar en una palabra funcional, y la regla 8 no se lleva la `y`, porque es una conjunción. La regla 8 se ve en `idea en | la cabeza:`. Sin esa regla, `idea` habría quedado sola (`idea | en la cabeza:`). En el resto del texto, con salto 2, la regla 8 da `hora en que, | hacía`, `quedado sin | su libro` y `mira donde | el tiempo`. Con los saltos 3 y 4 no cambia nada en el texto de Mateo. Siguen siendo de una sola palabra los grupos de palabras largas o sin funcionales detrás que llevarse (`empapadas`, `detenido`, `exactamente`).

### 2.3 Posición del punto: centro visual del grupo

El punto se coloca **bajo el centro geométrico del grupo**, es decir, a medio camino entre el borde izquierdo y el derecho del grupo ya dibujado: `x = (izquierda + derecha) / 2`. Con esto desaparece la regla de par e impar y el punto ya no cae al final de una palabra con la siguiente entera después. Sigue yendo **justo debajo de la línea de texto**.

Esto cambia una regla que venía del diseño inicial (punto en la unión de las dos palabras centrales); Edson lo confirmó (D-40).

### 2.4 Composición fija de renglones (igual en todos los dispositivos)

**Principio:** la app decide qué grupos van en cada renglón. **El navegador nunca reparte el texto en filas.** Mismo texto, mismo tamaño de salto y mismo perfil de renglón dan **los mismos renglones en cualquier celular, tablet o computador**. Así un grupo no puede quedar entre dos filas, y cualquier error se puede reproducir y probar sin depender de un aparato concreto.

**Proceso (todas funciones puras, sin medir la pantalla):**

1. **Agrupar** el texto con las reglas de la sección 2.2.
2. **Componer renglones:** se empaquetan **grupos completos** en renglones de hasta **R caracteres** (espacios incluidos). Un grupo nunca se divide. Se elige dónde cerrar cada renglón así:
   - un **cambio de párrafo** siempre cierra el renglón;
   - un **fin de oración** cierra el renglón si ya está al menos al 60 % de R;
   - una **coma u otra frontera blanda** lo cierra si está al menos al 70 %;
   - en cualquier otro caso se cierra cuando el siguiente grupo ya no cabe;
   - se evita dejar renglones sueltos de menos del 35 % de R, repartiendo con el anterior.
3. **Dibujar:** cada renglón es un bloque independiente (`display: block; white-space: nowrap`). **No hay reflujo.**
4. **Adaptar al dispositivo solo escalando la letra:** se mide el renglón más ancho (con la tipografía ya cargada) y el tamaño de letra se calcula para que ese renglón llene el ancho disponible, con un máximo (por ejemplo 30 px en tablet) y un mínimo de legibilidad (por ejemplo 15 px). La **composición no cambia**, solo el tamaño.
5. **Posición del lector:** se guarda como **índice de grupo**, no como coordenada; girar la pantalla o redimensionar solo reescala y el punto sigue donde iba.

**Perfiles de renglón (R) y tamaño de letra del usuario:**

| Preferencia del usuario | R (caracteres por renglón) | Efecto |
|---|---|---|
| Letra pequeña | 40 | Más texto por renglón |
| **Letra normal (por defecto)** | **32** | Referencia |
| Letra grande | 26 | Renglones más cortos y letra más grande en la misma pantalla |

Así "tamaño de letra" decide la **composición** (depende de la preferencia del usuario) y el dispositivo solo decide la **escala** (no depende de la pantalla). Para el salto 4, que admite grupos de hasta 26 caracteres, R no puede ser menor que el tope del salto: se usa `R = máximo(R, tope del salto)`.

**Se vuelve a componer solo cuando cambia:** el texto, el tamaño del salto o la preferencia de letra. Redimensionar, girar o abrir en otro aparato no recompone.

**Consecuencias a tener en cuenta**
- Los renglones cortos usan más altura: un capítulo de 300 a 600 palabras ocupa unos 60 a 120 renglones con R = 32. El auto-scroll (sección 6, punto 2) es obligatorio, y el interlineado se afina para no alargar de más la página.
- Con R = 32 cada renglón tiene entre uno y tres grupos. Los renglones de unos 30 caracteres son habituales en columnas de lectura rápida, pero **el valor se debe calibrar con el piloto** (R y los porcentajes de cierre son iniciales).
- La tipografía debe estar **cargada y alojada en la app** antes de medir (sección 4); si no, el tamaño calculado sería erróneo.
### 2.5 Ritmo en modo automático

Dar el mismo tiempo por palabra hace que un grupo de palabras largas pase demasiado rápido y uno de palabras cortas se arrastre. Se propone repartir el tiempo así [Propuesta; los porcentajes son iniciales y se calibran]:

- Peso de tiempo de un grupo: `0,5 + 0,5 × (peso del grupo ÷ peso medio de los grupos)`.
- Pausa extra: **+25 %** al final de una oración, **+50 %** al final de un párrafo y **+10 %** al saltar a la fila siguiente dentro del mismo párrafo (barrido de retorno; al final de un párrafo ya rige el +50 %, que lo incluye).
- Los tiempos se **normalizan** para que el total del texto siga siendo `palabras ÷ PPM × 60000 ms`. Así la velocidad configurada sigue siendo honesta: es el promedio; lo que cambia es cómo se reparte.

En modo manual no hay tiempos, solo el orden de los grupos.

## 3. Modos de avance

**Manual**
- Botón "Siguiente" con flecha, o tocar el texto, avanza al siguiente grupo.
- Pensado para uso con una mano.

**Automático**
- El punto avanza solo.
- Velocidad ajustable de **100 a 500 PPM**, con pausa.
- Tiempo por grupo: el tiempo total del texto es `palabras ÷ PPM × 60000 ms`, repartido entre los grupos según la sección 2.5. (El prototipo usaba `palabras del grupo ÷ PPM × 60000 ms`, es decir, el mismo tiempo por palabra.)
- Se puede retroceder un grupo, **salvo en la Unidad 2**, donde el retroceso se **bloquea**.

## 4. Apoyo visual

- Tamaño de letra ajustable.
- Modo oscuro y claro mediante `prefers-color-scheme`.
- Tipografías: **Nunito** (interfaz) y **Literata** (lectura).
- Botón de ayuda opcional en las fases sin guía.

## 5. Qué implementa el prototipo

- Grupos de 2, 3 o 4 palabras.
- Punto rojo en la unión de las palabras (par) o bajo la palabra central (impar).
- Modo manual y automático (100 a 500 PPM).
- Cronómetro y cálculo de PPM.
- Modo claro y oscuro.
- Tipografías Nunito y Literata.

### Cómo funciona (resumen del algoritmo)

1. **Tokenizar:** `texto.split(/\s+/)` produce la lista de palabras.
2. **Agrupar:** se recorre la lista de N en N; cada grupo es un `<span class="g">` con `white-space:nowrap` y cada palabra un `<span class="w">`.
3. **Colocar el punto** (`place()`):
   - par: `x = (a.right + b.left) / 2` entre las palabras centrales `k/2-1` y `k/2`;
   - impar: `x = m.left + m.width / 2` de la palabra `(k-1)/2`;
   - `top` = parte inferior del grupo + 1 px; ambas coordenadas se calculan relativas al contenedor.
4. **Avance automático** (`sched()`): `setTimeout` por grupo con `ms = palabras_del_grupo / ppm * 60000`; al disparar, avanza y se reprograma.
5. **Tiempo:** `acumulado + (corriendo ? ahora - inicio : 0)`; al pausar se acumula y se detiene.
6. **Terminar:** al avanzar desde el último grupo se detiene el reloj y se calcula `PPM = total / (acumulado / 60000)`.

## 6. Limitaciones conocidas del prototipo (a corregir al migrar)

1. El punto debe reposicionarse cuando termine de cargar la fuente (`document.fonts.ready`) y al redimensionar.
2. Falta **auto-scroll** para mantener el punto visible en textos largos.
3. Falta botón y gesto de **retroceder** (bloqueado en la Unidad 2).
4. En modo automático **no se debe mostrar "tu PPM"**: es la velocidad configurada, no una medición.
5. Falta soporte de **teclado** y accesibilidad (`role="button"`, foco, Espacio y flecha derecha).
6. Se pierden **párrafos y diálogos** (`split(/\s+/)` aplana el texto).
7. La agrupación es solo por cantidad. Falta agrupar por **peso visual y frases naturales** (sección 2.2): grupos de pares muy cortos o muy largos rompen el ritmo, las palabras funcionales quedan al final del grupo y el último grupo puede quedar con una palabra.
7b. El punto va en la **unión de las palabras centrales**; con palabras de largo desigual cae al final de una y deja la otra entera después. Debe ir en el **centro visual del grupo** (sección 2.3).
7c. El navegador reparte el texto en filas según el ancho del aparato, así que lo que ve cada usuario cambia y un grupo puede quedar mal ubicado (error observado por Edson al probar el prototipo; no se pudo reproducir en Edge de escritorio con anchos de 280 a 768 px, por lo que puede ser específico de otro navegador o aparato). Hay que **componer los renglones en la app** (sección 2.4).
7d. El tiempo es el mismo por palabra; falta repartirlo según el peso del grupo y las pausas de oración, párrafo y cambio de fila (sección 2.5).
8. Las fuentes vienen de Google Fonts; deben **alojarse localmente** (sin conexión y por privacidad).
9. No hay pausa en modo manual: el tiempo sigue corriendo si el usuario se va.
10. No se detecta la pestaña en segundo plano (`visibilitychange`).
11. Faltan preguntas de comprensión y guardado de sesiones.

## 7. Pruebas que debe tener el motor

- Agrupación con N = 2, 3 y 4, con total de palabras múltiplo y no múltiplo de N.
- **Pruebas de referencia** (texto de ejemplo completo, agrupación esperada fijada a mano): palabras funcionales al inicio y no al final del grupo, palabras largas solas, frontera de oración, de diálogo y de dos puntos, tope de caracteres, último grupo.
- **Propiedad:** para cualquier texto y cualquier N, todas las palabras aparecen una sola vez y en orden, ningún grupo supera el tope de caracteres, ningún grupo cruza una frontera dura y ninguno termina en palabra funcional salvo que sea imposible evitarlo.
- **Composición de renglones:** mismo texto, salto y perfil dan exactamente los mismos renglones; ningún renglón supera R; ningún grupo se divide; los párrafos cierran renglón; la unión de los renglones reproduce el texto original palabra por palabra.\n- **Independencia del dispositivo (E2E):** abrir el mismo texto con tres tamaños de pantalla (por ejemplo 320, 390 y 768 px de ancho) produce **el mismo contenido en cada renglón**; solo cambia el tamaño de letra. Girar la pantalla no cambia los renglones ni la posición del lector.
- Posición del punto en el centro visual del grupo, incluidos grupos de una palabra y de palabras de largo muy desigual.
- Reparto del tiempo: la suma de los tiempos de los grupos es igual a `palabras ÷ PPM × 60000 ms`.
- Cálculo de PPM y PPM efectiva.
- Tiempo por grupo en modo automático.
- Pausa y reanudación sin que el tiempo avance durante la pausa.
- Bloqueo del retroceso en la Unidad 2.
