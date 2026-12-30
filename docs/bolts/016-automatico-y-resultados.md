# Bolt 016: Modo automático, preguntas de comprensión y resultados

- **UT:** UT-2 (Motor del lector)
- **Fase:** 5 (motor del lector), tercer Bolt de tres
- **Estado:** Cerrado
- **Rama:** `bolt/016-automatico-y-resultados`
- **Fecha de plan:** 2026-12-29
- **Cierre:** 2026-12-29

## 1. Qué se construye

Con este Bolt el lector queda completo, como pide la fase 5:
- **Modo automático:** el punto avanza solo, a una velocidad de 100 a 500 PPM. El tiempo se reparte según el peso de cada grupo, con pausas extra al final de una oración, de un párrafo y al cambiar de renglón ([motor-lector.md](../motor-lector.md), sección 2.5).
- **Preguntas de comprensión** sobre el cuento de Mateo, al terminar de leer.
- **Resultados** con la comprensión y, solo en modo manual, la **PPM efectiva** (PPM × comprensión). Es la primera vez que la app muestra una velocidad, y siempre va junto a la comprensión.

Todo sigue en «Lector de prueba» y **no se guarda nada**. Guardar sesiones llega en la fase 6, con las lecciones.

## 2. Cómo se verá funcionando

- En la vista previa aparece un control nuevo, **Modo**, con «Manual» (por defecto) y «Automático». Con «Automático» aparece **Velocidad**: de 100 a 500 PPM, de 25 en 25, empezando en 200.
- **En automático**, al tocar «Empezar a leer» el punto avanza solo:
  - se detiene un poquito más al final de cada oración y de cada párrafo, y al saltar al renglón siguiente;
  - abajo están **«◀ Atrás»**, que vuelve un grupo y sigue desde ahí, y **«Pausa»** grande;
  - tocar el texto no hace nada, para que un toque sin querer no cambie la lectura;
  - Espacio pausa o sigue, y la flecha izquierda retrocede;
  - la pausa tapa el texto igual que en manual, y también se pausa sola si cambias de app o de pestaña.
- **Al terminar**, en los dos modos, se ve «¡Terminaste!» con el tiempo y un botón nuevo, **«Responder preguntas»**. «Leer otra vez» y «Volver» siguen ahí.
- **Preguntas:** cinco, una por pantalla, cada una con cuatro opciones.
  - Al elegir una se ve enseguida si acertaste («¡Muy bien!», en verde y con un visto). Si no, ves «Casi. La respuesta era…», en un tono suave, sin rojo. Luego toca «Continuar».
  - El texto no se puede volver a mirar durante las preguntas.
- **Resultados:**
  - **Manual:** «Comprensión 4 de 5», **«PPM efectiva 146»** destacada y, debajo, «Velocidad 182 PPM» y el tiempo.
  - **Automático:** «Comprensión 4 de 5» y «Velocidad configurada: 200 PPM (no es una medición)». Sin PPM efectiva, porque en automático no hay velocidad medida.
  - Si leíste a más de 600 PPM y entendiste menos del 60 %, aparece una nota amable: «Leíste muy rápido para lo que recordaste. Prueba un poco más despacio». Esta es la regla de lectura superficial ([plan-tecnico.md](../plan-tecnico.md), 6.1).
  - Botones «Leer otra vez» y «Volver».

## 3. Historias y criterios de aceptación

### Historia 1: Leer con el punto en automático

> Como niño o niña que practica, quiero que el punto avance solo a una velocidad que elijo, para entrenar un ritmo constante sin tener que tocar la pantalla.

**Criterios de aceptación** ([motor-lector.md](../motor-lector.md), secciones 2.5 y 3; [plan-tecnico.md](../plan-tecnico.md), 6.1):

- [x] **Dado** los grupos y renglones de un texto y una velocidad, **cuando** se calculan los tiempos, **entonces**:
  - la suma es exactamente `palabras ÷ PPM × 60 000 ms` (±1 ms);
  - un grupo más pesado dura más que uno más liviano con el mismo contexto;
  - el último grupo de una oración tiene un 25 % más; el de un párrafo, un 50 % (no se suman las dos); el último de un renglón, un 10 % más;
  - ningún tiempo es cero ni negativo.
  
  Vale para los saltos 2, 3 y 4, las tres letras, las velocidades de 100 y 500 PPM y un texto de un solo grupo.
- [x] **Dado** la vista previa, **cuando** elijo «Automático», **entonces** aparece «Velocidad» con 200 PPM. Va de 100 a 500 en pasos de 25, con nombre y teclado. Con «Manual» no aparece.
- [x] **Dado** el modo automático, **cuando** toco «Empezar a leer», **entonces**:
  - el punto avanza solo, grupo por grupo, cada uno con su tiempo;
  - con el reloj simulado, a 200 PPM todo el texto dura `palabras ÷ 200 × 60 000 ms` (±1 grupo);
  - el desplazamiento automático y la barra de progreso funcionan igual que en manual.
- [x] **Dado** la lectura automática en marcha, **cuando** toco «Atrás» o pulso flecha izquierda, **entonces** el punto vuelve un grupo y sigue avanzando desde ahí.
- [x] **Dado** la lectura automática, **cuando** toco «Pausa», pulso Espacio o la página pasa a segundo plano, **entonces** el punto se detiene y el texto se tapa. **Cuando** toco «Seguir leyendo», el grupo actual vuelve a contar su tiempo completo.
- [x] **Dado** la lectura automática, **cuando** toco el texto, **entonces** no pasa nada.
- [x] **Dado** la lectura automática, **cuando** llega al último grupo y se acaba su tiempo, **entonces** se ve «¡Terminaste!». No se muestra «tu PPM»: la velocidad es la configurada, no una medición.
- [x] **Dado** cualquier salida a mitad de la lectura («Salir» o «Volver»), **cuando** ocurre, **entonces** el avance automático se detiene: ningún temporizador sigue corriendo.

### Historia 2: Preguntas y resultados con comprensión

> Como niño o niña, quiero responder unas preguntas sobre lo que leí y ver cuánto entendí junto con mi velocidad, para saber si leo mejor y no solo más rápido.

**Criterios de aceptación** ([plan-tecnico.md](../plan-tecnico.md), 6.1; [diseno-ui.md](../diseno-ui.md), 5.7 y 6):

- [x] **Dado** un resultado de lectura (modo, palabras, tiempo activo, aciertos y preguntas), **cuando** se calcula, **entonces**:
  - la comprensión es `aciertos ÷ preguntas × 100`;
  - **en manual**, la PPM es `palabras ÷ minutos` y la PPM efectiva es `PPM × comprensión ÷ 100`;
  - **en automático**, PPM y PPM efectiva no existen (`null`) y se guarda la velocidad configurada;
  - `fiable` es `false` solo si la PPM pasa de 600 con comprensión menor del 60 %.
  
  Es una función pura con pruebas.
- [x] **Dado** «¡Terminaste!», **cuando** toco «Responder preguntas», **entonces** veo la pregunta 1 de 5, con sus cuatro opciones, y el foco en el enunciado. El texto ya no está a la vista.
- [x] **Dado** una pregunta, **cuando** elijo una opción, **entonces**:
  - si acerté, veo «¡Muy bien!» con un visto, en verde;
  - si no, veo «Casi. La respuesta era: …» en un tono suave (sin rojo) y la opción correcta marcada;
  - las opciones quedan fijas (no se puede cambiar la respuesta) y aparece «Continuar»;
  - el aviso se anuncia al lector de pantalla.
- [x] **Dado** la última pregunta, **cuando** toco «Continuar», **entonces** veo los resultados:
  - **en manual:** comprensión «N de 5», la PPM efectiva destacada y, debajo, la velocidad y el tiempo. **La PPM nunca aparece sin la comprensión al lado;**
  - **en automático:** la comprensión y «Velocidad configurada: N PPM (no es una medición)», sin PPM efectiva.
- [x] **Dado** una lectura manual con más de 600 PPM y menos del 60 % de comprensión, **cuando** veo los resultados, **entonces** aparece la nota de lectura superficial. En los demás casos no aparece.
- [x] **Dado** los resultados, **cuando** toco «Leer otra vez» o «Volver», **entonces** vuelvo a la vista previa o a Inicio, y **no se guarda nada** en el dispositivo.
- [x] **Dado** el reloj simulado, una lectura manual de 65 s y 4 aciertos de 5, **cuando** veo los resultados, **entonces** los números coinciden con la función del primer criterio, redondeados a entero.

## 4. Contratos de datos

Sin cambios en la base ni en el respaldo: no se guarda nada.

```ts
// src/motor/ritmo.ts (motor-lector.md, 2.5)
export const PPM_MINIMA = 100;
export const PPM_MAXIMA = 500;
export const PASO_PPM = 25;
export const PPM_INICIAL = 200;
/** Milisegundos de cada grupo, en el orden de los grupos. Suman palabras ÷ ppm × 60 000. */
export function tiemposDelTexto(grupos: Grupo[], renglones: Renglon[], ppm: number): number[];

// src/motor/resultado.ts (plan-tecnico.md, 6.1)
export type ModoLectura = "manual" | "automatico";
export const PPM_SUPERFICIAL = 600;
export const COMPRENSION_SUPERFICIAL = 60;
export type ResultadoLectura = {
  modo: ModoLectura;
  palabras: number;
  tiempoMs: number; // tiempo activo, sin pausas
  aciertos: number;
  preguntas: number;
  comprensionPct: number; // 0 a 100
  ppm: number | null; // solo en manual
  ppmEfectiva: number | null; // solo en manual
  ppmConfigurada: number | null; // solo en automático: no es una medición
  fiable: boolean; // false si ppm > 600 y comprensión < 60
};
export function calcularResultado(entrada: {
  modo: ModoLectura;
  palabras: number;
  tiempoMs: number;
  aciertos: number;
  preguntas: number;
  ppmConfigurada?: number;
}): ResultadoLectura;

// src/features/lector/preguntasDePrueba.ts (contenido de la vista previa, junto al texto de prueba)
export type TipoPregunta = "literal" | "inferencia" | "idea_principal" | "vocabulario" | "critica";
export type Pregunta = {
  id: string;
  tipo: TipoPregunta;
  enunciado: string;
  opciones: string[]; // 4
  correcta: number; // índice en opciones
};
export const PREGUNTAS_DE_PRUEBA: Pregunta[];
```

**Las cinco preguntas propuestas** (decisión 1). Se agregan también a [contenido.md](../contenido.md), sección 3. La correcta va en negrita, y su posición varía entre las preguntas.

1. *(Literal)* ¿Qué hora marcaban las manecillas del reloj de la plaza? 3:07 · **3:17** · 7:13 · 1:37
2. *(Literal)* ¿Qué había pasado hacía un año a esa misma hora?
   - El reloj de la plaza se detuvo por primera vez.
   - Lucía encontró un sobre con tinta plateada.
   - **La biblioteca del barrio se quedó sin su libro más antiguo.**
   - El colegio cerró por la lluvia.
3. *(Literal)* ¿Qué decía la frase del sobre?
   - **«Si buscas la respuesta, mira donde el tiempo termina».**
   - «Si buscas el libro, mira donde el reloj empieza».
   - «La respuesta está en la biblioteca».
   - «No es casualidad».
4. *(Inferencia)* ¿Por qué Lucía dice que «no es casualidad»?
   - Porque Mateo llegó con las zapatillas empapadas.
   - Porque el sobre no tenía remitente.
   - Porque el reloj da un chasquido todos los días.
   - **Porque el reloj se detuvo a la misma hora en que desapareció el libro.**
5. *(Idea principal)* ¿De qué trata sobre todo el texto?
   - Un niño llega tarde al colegio por la lluvia.
   - **Dos amigos encuentran una pista de un misterio ligado al reloj y al libro perdido.**
   - Cómo se arregla un reloj antiguo.
   - Una niña que colecciona libretas con estrellas.

## 5. Fuera de alcance

- **Guardar la sesión** (tabla `sesiones` y respuestas): fase 6, con las lecciones, la XP y la racha. Exige un cambio de esquema con pruebas de migración.
- La **nota mínima** para completar una lección (P-08) y repetir con otro texto: fase 6.
- Cambiar la velocidad **durante** la lectura automática. Se elige antes de empezar.
- Bloquear el retroceso (Unidad 2): ya está listo en el motor desde el Bolt 015.
- Ampliar el cuento a 300-600 palabras y los textos de test equivalentes (pendientes de [contenido.md](../contenido.md)).
- XP, racha, mascota y confeti en los resultados (la maqueta 5.7 los muestra para las lecciones).

## 6. Decisiones pendientes para Edson

Aprobadas por Edson el 2026-12-29, las cinco según lo recomendado, con las preguntas tal como están.

1. **Las cinco preguntas** de la sección 4: tres literales, una de inferencia y una de idea principal. Son las tres que ya estaban en [contenido.md](../contenido.md), con distractores, más dos nuevas. *Recomendado:* aprobarlas así, o cambiar las que quieras. Revisar textos y preguntas te corresponde a ti (P-04).
2. **Velocidad inicial y paso:** *recomendado* empezar en **200 PPM**, en pasos de **25**, entre 100 y 500.
3. **Una pregunta por pantalla con respuesta inmediata** («¡Muy bien!» o «Casi»), en lugar de todas juntas con la nota al final. *Recomendado:* una por pantalla, como en Duolingo; enseña más que una nota al final.
4. **En automático, tocar el texto no hace nada** y Espacio pausa. *Recomendado:* así, para que un toque sin querer no salte grupos.
5. **No guardar estas lecturas en el perfil.** *Recomendado:* no guardarlas. Son de una pantalla de prueba y ensuciarían la evolución del perfil. Se guardan desde la fase 6, con las lecciones.

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `tiemposDelTexto`: suma exacta, peso, pausas de oración, párrafo y renglón, sin ceros, saltos 2 a 4, 100 y 500 PPM, un solo grupo | unitaria | Historia 1 |
| `calcularResultado`: comprensión, PPM y PPM efectiva en manual, `null` en automático, `fiable` en sus bordes (600 y 60), cero aciertos, tiempo cero | unitaria | Historia 2 |
| Preguntas de prueba: 5 preguntas, 4 opciones distintas cada una, índice correcto válido, tipos válidos | unitaria | Historia 2 |
| Control Modo y Velocidad: aparece solo en automático, 200 por defecto, de 100 a 500 de 25 en 25, con teclado | E2E | Historia 1 |
| Automático con reloj simulado: el punto avanza solo y el texto completo dura lo esperado; la barra de progreso y el desplazamiento siguen | E2E | Historia 1 |
| Automático: «Atrás» y flecha izquierda vuelven un grupo y siguen; tocar el texto no avanza | E2E | Historia 1 |
| Automático: pausa con botón, Espacio y segundo plano; el punto no avanza en pausa; al seguir, el grupo cuenta su tiempo completo | E2E | Historia 1 |
| Automático: «Salir» a mitad, y ningún avance después (reloj simulado) | E2E | Historia 1 |
| Fin en automático sin «tu PPM» | E2E | Historia 1 |
| Preguntas: una por pantalla, foco, acierto y «Casi» con la correcta marcada, sin rojo, anuncio para el lector de pantalla, «Continuar» | E2E | Historia 2 |
| Resultados en manual (65 s, 4 de 5) y en automático; PPM siempre junto a la comprensión | E2E | Historia 2 |
| Nota de lectura superficial: aparece con más de 600 PPM y menos del 60 %; no aparece en otro caso | E2E | Historia 2 |
| Leer otra vez y Volver: nada guardado en IndexedDB | E2E | Historia 2 |
| Pruebas del Bolt 015: el fin sigue igual y tiene además «Responder preguntas» | E2E | Las dos |
| Con las cabeceras reales (CSP) y sin conexión: sin violaciones, sin errores y cero pedidos externos | E2E | Las dos |

Casos borde obligatorios del lector ([../ai-dlc.md](../ai-dlc.md), sección 7.1):
- PPM y modo automático, incluido el reparto del tiempo;
- último grupo de una sola palabra;
- pausa y reanudación sin que el tiempo avance;
- uso sin conexión tras la primera carga.

## 9. Cómo probarlo (para el checkpoint 2)

En el computador, con la versión compilada que te levanto en `http://localhost:4173`:
1. Entra con un perfil, toca «Probar el lector (vista previa)», elige «Automático» y deja 200 PPM. Toca «Empezar a leer» y mira el ritmo: ¿se detiene un poco al final de cada oración y al cambiar de renglón?
2. Prueba «Atrás» y «Pausa» a mitad de la lectura.
3. Al terminar, toca «Responder preguntas», responde las cinco y mira los resultados en automático.
4. Repite en «Manual»: los resultados deben mostrar la PPM efectiva junto a la comprensión.
5. Lee lo más rápido que puedas y responde mal a propósito: debe aparecer la nota de lectura superficial.

**Después de fusionar**, en el sitio publicado: prueba en el celular y en una tablet. Con eso se cierra la fase 5.

Yo, antes de pedirte la aprobación, corro `npm run check` completo y te muestro el resultado en una tabla, junto con lo que diga el revisor.

---

## Resultado *(se completa al cerrar)*

- **Arnés (`npm run check`):** en verde (2026-12-29). Hay 1859 pruebas unitarias en 40 archivos, de las cuales 59 son nuevas (ritmo, resultado y preguntas). Pasan también 313 pruebas de navegador, de las cuales 38 son nuevas. Quedan los 6 avisos de CSS que ya existían. Una prueba nueva del modo automático sin conexión fallaba a veces porque medía el punto mientras avanzaba solo. @QA la corrigió deteniendo el reloj simulado antes de medir, y pasó 10 de 10 repeticiones.
- **Hallazgos del revisor:** ningún bloqueante. Se aplicaron estas sugerencias:
  - Al tocar «Atrás» en automático, el foco vuelve a «Pausa», así Espacio sigue pausando. Si «Atrás» queda deshabilitado en el primer grupo, el foco pasa a «Siguiente».
  - Al responder una pregunta, el foco pasa a «Continuar» con un efecto en vez de una microtarea.
  - `calcularResultado` con 0 preguntas da 0 % de comprensión en vez de `NaN`. Hoy no puede pasar, pero servirá cuando haya contenido variable (fase 6).
  - En [motor-lector.md](../motor-lector.md), 2.5, se precisó que el +10 % del cambio de renglón se aplica solo dentro del mismo párrafo.
  - No se aplicaron: usar el índice como clave de las opciones (Biome lo prohíbe; el texto de la opción sirve porque una prueba exige opciones distintas), quitar `aria-pressed` y fijar la velocidad al empezar (hoy no se puede cambiar durante la lectura).
- **Aprobación de Edson:** 2026-12-29. Falta probar los Bolts 014, 015 y 016 en el celular y en una tablet cuando estén publicados (prueba de la fase 5).
- **Commit o PR:** [#12](https://github.com/edson-alvarez-orellana/turboletras/pull/12)
