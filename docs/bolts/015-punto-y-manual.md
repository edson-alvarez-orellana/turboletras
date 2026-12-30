# Bolt 015: Punto rojo, avance manual, desplazamiento automático y cronómetro

- **UT:** UT-2 (Motor del lector)
- **Fase:** 5 (motor del lector), segundo Bolt de tres
- **Estado:** Cerrado
- **Rama:** `bolt/015-punto-y-manual`
- **Fecha de plan:** 2026-12-29
- **Cierre:** 2026-12-29

## 1. Qué se construye

El lector deja de ser solo una vista previa: ahora **se puede leer con el punto rojo**.
- El punto va bajo el centro de cada grupo ([motor-lector.md](../motor-lector.md), sección 2.3).
- Se avanza a mano, con el botón «Siguiente», tocando el texto o con el teclado, y se puede retroceder.
- La página se desplaza sola para que el punto nunca quede fuera de la vista.
- Un cronómetro mide el tiempo activo de lectura, con pausa, y se pausa solo si la persona se va a otra app o pestaña.

Todo ocurre en la pantalla «Lector de prueba» del Bolt 014 y **no se guarda nada**: las sesiones se guardan junto con las preguntas de comprensión, en el Bolt 016 o en la fase 6.

## 2. Cómo se verá funcionando

- En «Lector de prueba» siguen los controles de **Salto** y **Tamaño de letra**, y la vista previa con los fondos alternados. Debajo aparece el botón **«Empezar a leer»**.
- Al tocarlo, la pantalla pasa a **modo lectura**, calmado como en la maqueta ([diseno-ui.md](../diseno-ui.md), sección 5.6):
  - arriba, una barra mínima con **Salir**, la **barra de progreso** y **Pausa**;
  - el texto, sin fondos de grupo; **lo único que se mueve es el punto rojo**, bajo el primer grupo;
  - abajo, los botones **«Siguiente ▶»** (grande, para el pulgar) y **«◀ Atrás»** (pequeño).
- Cada «Siguiente», toque en el texto, **Espacio** o **flecha derecha** mueve el punto al grupo siguiente con un saltito, o sin animación si el aparato pide reducir el movimiento. **Flecha izquierda** o «Atrás» lo devuelve un grupo.
- Cuando el punto baja hacia el final de la pantalla, el texto sube solo para que el renglón actual quede a la vista.
- **Pausa** detiene el tiempo y tapa el texto (ver la decisión 3). «Seguir leyendo» lo retoma. Si cambias de app o de pestaña, la lectura se pausa sola.
- Al pasar del último grupo aparece **«¡Terminaste!»** con el tiempo de lectura (ver la decisión 1) y los botones **«Leer otra vez»** y **«Volver»**.
- Si giras el aparato o cambias el tamaño de la ventana, el punto sigue en el mismo grupo: solo se reacomoda.

## 3. Historias y criterios de aceptación

### Historia 1: Seguir el texto con el punto rojo

> Como niño o niña que practica, quiero un punto rojo bajo el trozo que estoy leyendo y avanzarlo yo, para llevar la vista con ritmo sin perderme.

**Criterios de aceptación** ([motor-lector.md](../motor-lector.md), secciones 2.3, 3 y 6):

- [x] **Dado** cualquier grupo, **cuando** se calcula la posición del punto, **entonces**:
  - la `x` es el centro del grupo, `(izquierda + derecha) / 2`;
  - la `y` queda justo debajo del renglón;
  - las dos coordenadas son relativas al contenedor del texto.
  
  Vale también para grupos de una sola palabra y de palabras de largo muy desigual.
- [x] **Dado** la pantalla «Lector de prueba», **cuando** toco «Empezar a leer», **entonces**:
  - aparece el punto bajo el primer grupo;
  - desaparecen los fondos de los grupos y los controles de salto y letra;
  - el foco queda en «Siguiente».
- [x] **Dado** el modo lectura, **cuando** toco «Siguiente», toco el texto o pulso Espacio o flecha derecha, **entonces** el punto pasa al grupo siguiente y la barra de progreso avanza.
- [x] **Dado** el modo lectura y un grupo que no es el primero, **cuando** toco «Atrás» o pulso flecha izquierda, **entonces** el punto vuelve un grupo. En el primer grupo, «Atrás» está desactivado.
- [x] **Dado** el motor de avance con el retroceso bloqueado (se usará en la Unidad 2), **cuando** se pide retroceder, **entonces** el grupo no cambia. En esta pantalla el retroceso está permitido.
- [x] **Dado** el último grupo, **cuando** avanzo, **entonces** la lectura termina y se ve «¡Terminaste!».
- [x] **Dado** un texto más alto que la pantalla (celular de 320 × 568 px, letra grande), **cuando** avanzo grupo a grupo hasta el final, **entonces** el punto queda siempre dentro de la parte visible. La página se desplaza sola: suave, o de golpe si el aparato pide reducir el movimiento.
- [x] **Dado** el modo lectura en un grupo cualquiera, **cuando** giro o redimensiono la ventana, o termina de cargar la letra, **entonces** el punto sigue en el mismo grupo y vuelve a quedar bajo su centro. Los renglones no cambian.
- [x] **Dado** un aparato con `prefers-reduced-motion`, **cuando** el punto salta, **entonces** no hay animación.
- [x] **Dado** el modo oscuro, **cuando** leo, **entonces** el punto usa el rojo del modo oscuro (`#FF4D5E`). El rojo solo se usa para el punto.
- [x] **Dado** un lector de pantalla, **cuando** recorre el modo lectura, **entonces**:
  - el texto se sigue leyendo como párrafos normales;
  - el punto no se anuncia (es decorativo);
  - los botones tienen nombre y se usan con teclado;
  - la barra de progreso dice en qué grupo voy (por ejemplo, «12 de 64»).

### Historia 2: Medir el tiempo de lectura de forma honesta

> Como niño o niña, quiero que el tiempo cuente solo mientras leo y que pueda pausar, para que la medida sea justa aunque me interrumpan.

**Criterios de aceptación** ([motor-lector.md](../motor-lector.md), secciones 1 y 6):

- [x] **Dado** un cronómetro con un reloj inyectado, **cuando** arranca, se pausa, se reanuda y se detiene, **entonces** el tiempo activo es la suma de los tramos en marcha y **no cuenta las pausas**. Pausar dos veces o reanudar sin pausar no cambia nada.
- [x] **Dado** «Empezar a leer», **cuando** lo toco, **entonces** el cronómetro arranca. **Cuando** avanzo desde el último grupo, se detiene.
- [x] **Dado** el modo lectura, **cuando** toco Pausa, **entonces**:
  - el tiempo se detiene;
  - el texto queda tapado;
  - «Siguiente», «Atrás», el toque y el teclado no avanzan.
  
  **Cuando** toco «Seguir leyendo», el tiempo sigue y el punto está donde quedó.
- [x] **Dado** el modo lectura en marcha, **cuando** la página pasa a segundo plano (otra app, otra pestaña o la pantalla apagada), **entonces** la lectura se pausa sola. Al volver, se ve la pausa y no se reanuda hasta tocar «Seguir leyendo».
- [x] **Dado** una lectura que termina, **cuando** se ve «¡Terminaste!», **entonces** el tiempo mostrado es el tiempo activo, en minutos y segundos (`1:05`). Con un reloj simulado, 65 s de lectura más 30 s de pausa muestran `1:05`.
- [x] **Dado** «¡Terminaste!», **cuando** toco «Leer otra vez», **entonces** vuelve la vista previa con el punto y el cronómetro en cero. **Cuando** toco «Volver», regresa a Inicio.
- [x] **Dado** un número de palabras y un tiempo activo, **cuando** se calcula la PPM, **entonces** es `palabras ÷ minutos`. Con tiempo cero no hay PPM (no se divide por cero). La PPM efectiva es `PPM × comprensión`. Las dos son funciones puras con pruebas y **no se muestran en este Bolt** (ver la decisión 1).
- [x] **Dado** cualquier momento de la lectura, **cuando** salgo con «Salir», **entonces** vuelvo a la vista previa y no se guarda nada.

## 4. Contratos de datos

Sin cambios en la base ni en el respaldo: no se guarda nada.

```ts
// src/motor/tipos.ts (se agrega)
/** Rectángulo en píxeles, como lo da getBoundingClientRect. */
export type Caja = { izquierda: number; derecha: number; arriba: number; abajo: number };
export type Punto = { x: number; y: number };

// src/motor/punto.ts
/** Centro visual del grupo, justo debajo del renglón, relativo al contenedor (2.3). */
export function posicionDelPunto(grupo: Caja, contenedor: Caja): Punto;

// src/motor/avance.ts
export type EstadoAvance = { indice: number; total: number; terminado: boolean };
export function iniciarAvance(total: number): EstadoAvance;
/** Desde el último grupo, marca `terminado`; después de terminar no cambia. */
export function siguiente(estado: EstadoAvance): EstadoAvance;
/** No retrocede en el primer grupo, ni si el retroceso está bloqueado (Unidad 2). */
export function anterior(estado: EstadoAvance, opciones: { retrocesoPermitido: boolean }): EstadoAvance;

// src/motor/cronometro.ts (reloj inyectado: la app usa performance.now, que no salta con la hora del sistema)
export type Cronometro = { acumuladoMs: number; enMarchaDesde: number | null };
export function crearCronometro(): Cronometro;
export function arrancar(c: Cronometro, ahora: number): Cronometro; // también reanuda
export function pausar(c: Cronometro, ahora: number): Cronometro;
export function tiempoActivo(c: Cronometro, ahora: number): number; // en ms

// src/motor/medidas.ts
export function ppm(palabras: number, tiempoMs: number): number | null; // null si el tiempo es 0
export function ppmEfectiva(ppm: number, comprension: number /* 0 a 1 */): number;
export function formatoTiempo(ms: number): string; // "1:05"

// src/motor/desplazamiento.ts
/**
 * Cuánto desplazar para que el renglón actual quede dentro de la franja cómoda
 * (del 20 % al 60 % del alto visible). Devuelve null si ya está dentro.
 */
export function desplazamientoParaVer(opciones: {
  arribaRenglon: number; // relativo al documento
  abajoRenglon: number;
  altoVisible: number;
  desplazamientoActual: number;
}): number | null;
```

## 5. Fuera de alcance

- **Bolt 016:**
  - el modo automático, con el reparto del tiempo de la sección 2.5;
  - las preguntas de comprensión y la pantalla de resultados con PPM y PPM efectiva;
  - guardar la sesión.
- Gestos de deslizar para avanzar o retroceder.
- Guardar el salto o el tamaño de letra en el perfil.
- Cambiar el tamaño de letra **durante** la lectura (el «Aa» de la maqueta). Se elige antes de empezar.
- Bloquear el retroceso en la pantalla: solo queda listo en el motor, para la Unidad 2.
- Textos del curso y su validador (fase 6).

## 6. Decisiones pendientes para Edson

Aprobadas por Edson el 2026-12-29, las cinco según lo recomendado.

1. **Qué se muestra al terminar.** *Recomendado:* **solo el tiempo** («Leíste el texto en 1:05»), sin PPM. Esta lectura no tiene preguntas, y la regla del producto es que la velocidad nunca se muestra sin la comprensión. La PPM se calcula y se prueba, y se muestra en el Bolt 016, junto con las preguntas.
2. **Reloj visible mientras se lee.** *Recomendado:* **no**. Un reloj corriendo mete presión y distrae, y la maqueta no lo tiene. El tiempo se ve al terminar.
3. **Qué pasa con el texto en pausa.** *Recomendado:* **se tapa**. Si el texto queda visible, se puede seguir leyendo con el tiempo detenido y la medida deja de ser honesta.
4. **Tocar el texto avanza.** *Recomendado:* **sí**, como dice la especificación (uso con una mano). Desplazar la página con el dedo no cuenta como toque, así que no avanza.
5. **Tarea de mantenimiento en este Bolt:** pasar `actions/checkout` y `actions/setup-node` de la versión 4 a la 5 en el CI, porque GitHub avisa que la 4 usa Node 20, que está obsoleto. *Recomendado:* **sí**. Son dos líneas, no es una dependencia de la app y siguen siendo acciones oficiales `actions/*` (D-39).

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `posicionDelPunto`: centro del grupo y debajo del renglón, relativo al contenedor; grupo de 1 palabra, de palabras desiguales y con el contenedor desplazado | unitaria | Historia 1 |
| `siguiente` y `anterior`: orden, primer grupo, último grupo → terminado, después de terminar no cambia, retroceso bloqueado, texto de un solo grupo | unitaria | Historia 1 |
| `desplazamientoParaVer`: renglón dentro de la franja → null; abajo de la franja → sube; arriba → baja; nunca negativo; renglón más alto que la franja | unitaria | Historia 1 |
| `cronometro`: arrancar, pausar, reanudar; pausas sin contar; pausar dos veces; tiempo con el reloj sin avanzar | unitaria | Historia 2 |
| `ppm`, `ppmEfectiva` y `formatoTiempo`: valores de referencia, tiempo cero, comprensión 0 y 1, redondeo de segundos | unitaria | Historia 2 |
| Empezar a leer: punto bajo el primer grupo, sin fondos ni controles, foco en «Siguiente» | E2E | Historia 1 |
| Punto bajo el centro del grupo (±1 px) a 320, 390 y 768 px, en varios grupos | E2E | Historia 1 |
| Avance con «Siguiente», toque, Espacio y flecha derecha; retroceso con «Atrás» y flecha izquierda; «Atrás» desactivado al inicio | E2E | Historia 1 |
| Recorrido completo a 320 × 568 con letra grande: el punto siempre visible | E2E | Historia 1 |
| Redimensionar en medio de la lectura: mismo grupo, punto reubicado, mismos renglones | E2E | Historia 1 |
| Movimiento reducido: sin animación; modo oscuro: color del punto | E2E | Historia 1 |
| Accesibilidad: párrafos leídos normal, punto oculto para el lector de pantalla, progreso con texto, botones con nombre | E2E | Historia 1 |
| Reloj simulado (`page.clock`): 65 s leyendo y 30 s en pausa → «1:05» | E2E | Historia 2 |
| Pausa: texto tapado y avance bloqueado; «Seguir leyendo» retoma en el mismo grupo | E2E | Historia 2 |
| Segundo plano (`visibilitychange`): pausa automática y sin reanudar solo | E2E | Historia 2 |
| «Leer otra vez», «Volver» y «Salir»: estado limpio y nada guardado en IndexedDB | E2E | Historia 2 |
| Con las cabeceras reales (CSP) y sin conexión: sin violaciones, sin errores y cero pedidos externos | E2E | Las dos |

Casos borde obligatorios del lector ([../ai-dlc.md](../ai-dlc.md), sección 7.1):
- posición del punto en grupos de largo distinto y en el último grupo de una sola palabra;
- texto de un solo grupo;
- toques muy rápidos seguidos, que deben avanzar uno por toque, sin saltarse grupos;
- uso sin conexión tras la primera carga.

La PPM se prueba en las pruebas unitarias. El modo automático es del Bolt 016.

## 9. Cómo probarlo (para el checkpoint 2)

En el computador, con la versión compilada que te levanto en `http://localhost:4173`:
1. Entra con un perfil, toca «Probar el lector (vista previa)» y luego «Empezar a leer».
2. Avanza con «Siguiente», con la barra espaciadora y con las flechas. ¿El punto cae bajo el centro de cada grupo? ¿El salto se siente cómodo?
3. Achica la ventana hasta que parezca un celular y lee hasta el final: el texto debe subir solo y el punto no debe salirse de la vista.
4. Pausa a la mitad, espera unos segundos y sigue. Después cambia de pestaña y vuelve: debe estar en pausa.
5. Al terminar, el tiempo no debe incluir las pausas.

**Después de fusionar**, en el sitio publicado: prueba en el celular, tocando el texto con una mano, y en una tablet. Esta es también la prueba de la fase 5 que quedó pendiente del Bolt 014.

Yo, antes de pedirte la aprobación, corro `npm run check` completo y te muestro el resultado en una tabla, junto con lo que diga el revisor.

---

## Resultado *(se completa al cerrar)*

- **Arnés (`npm run check`):** en verde (2026-12-29). Hay 1800 pruebas unitarias en 37 archivos, de las cuales 53 son nuevas (punto, avance, cronómetro, medidas y desplazamiento). Pasan también 275 pruebas de navegador, de las cuales 22 son nuevas. Quedan los 6 avisos de CSS que ya existían.
- **Hallazgos del revisor:** ningún bloqueante. Se aplicaron estas sugerencias:
  - `touch-action: manipulation` en el texto y los botones, para que dos toques rápidos en el iPhone avancen dos grupos en vez de hacer zoom.
  - Una tecla apretada sin soltar avanza una sola vez.
  - Al girar o redimensionar, además de recolocar el punto, la página se desplaza para que el renglón siga a la vista.
  - El encabezado se oculta antes de medir y desplazar.
- **Cambio fuera del plan:** mientras se lee se oculta el encabezado de la app, porque su logo lleva un punto rojo y la regla aprobada reserva el rojo para el punto (anotado en [diseno-ui.md](../diseno-ui.md), 5.6).
- **Notas para calibrar:**
  - Con letra pequeña a 320 px, el texto puede desplazarse de lado (Bolt 014); la página no sigue al punto hacia los lados. Se resuelve junto con la calibración de R y del mínimo de letra.
  - Tocar la barra de desplazamiento lateral del texto, en el computador, también avanza. Es menor.
  - Desplazar la página con el dedo sin avanzar solo se puede comprobar en el celular.
- **Aprobación de Edson:** 2026-12-29. Falta probarlo en el celular y en una tablet cuando esté publicado (prueba de la fase 5).
- **Commit o PR:** [#11](https://github.com/edson-alvarez-orellana/turboletras/pull/11)
