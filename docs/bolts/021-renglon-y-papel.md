# Bolt 021: Encuentra tu renglón (J-1.2) y Dedo y lápiz (J-1.3)

- **UT:** UT-4 (Curso y comprensión)
- **Fase:** 6 (Unidades 0 y 1)
- **Lote:** B, Unidad 1 (rama `lote/B-unidad-1`), segundo Bolt de tres
- **Estado:** Cerrado (publicado con el lote B el 2027-01-01, PR #15)
- **Fecha de plan:** 2026-12-31
- **Cierre:** *(pendiente)*

## 1. Qué se construye

Dos lecciones cortas de la Unidad 1 que **no miden comprensión** y por eso no tienen nota mínima (como «Mi meta» en la Unidad 0):

- **Encuentra tu renglón:** un calentamiento para no perder el lugar al saltar de renglón. El punto rojo recorre un renglón; al llegar al final, el texto se tapa y eliges **con qué palabra empieza el renglón siguiente**.
- **Dedo y lápiz:** llevar la guía al papel. Lees **2 minutos un libro de verdad** siguiendo la línea con el dedo o un lápiz, y luego anotas cuántas líneas leíste.

## 2. Cómo se verá funcionando

- **Encuentra tu renglón:**
  1. Explicación de una pantalla: «Sigue el punto hasta el final del renglón. Después te vamos a preguntar con qué palabra empieza el renglón que sigue».
  2. **8 rondas.** En cada una, el punto recorre solo un renglón a ritmo tranquilo (200 PPM, sin tocar nada); al terminar, el texto se tapa y aparecen **3 botones con palabras**. Una es la primera palabra del renglón siguiente; las otras dos, primeras palabras de otros renglones cercanos.
  3. Al elegir, ves si acertaste (verde o ámbar, con la correcta marcada) y pasas a la ronda siguiente.
  4. **Resultado:** «Acertaste 6 de 8» y el tiempo medio de respuesta («Respondiste en 1,8 s en promedio»). «Continuar» completa la lección.
- **Dedo y lápiz:**
  1. Explicación con Safy: busca un libro o una revista en papel, pon el dedo (o un lápiz) bajo la línea y llévalo de izquierda a derecha, sin apurarte. «Cuando estés listo, toca *Empezar*».
  2. **2 minutos** con una barra que se va llenando y el tiempo restante («Quedan 1:20»). Se puede pausar. Al terminar suena una vibración corta si el equipo la tiene (sin sonido).
  3. «¿Cuántas líneas leíste?» con un campo numérico (0 a 300) y botones − y +. También hay «No llevé la cuenta».
  4. **Resultado:** «Leíste 34 líneas en 2 minutos con el dedo como guía. Esa es la misma idea del punto rojo: tu ojo va donde va tu dedo». «Continuar» completa la lección.

## 3. Historias y criterios de aceptación

### Historia 1: Encuentra tu renglón

> Como estudiante, quiero practicar el salto al renglón siguiente, para no perder el lugar cuando leo.

- [ ] **Dado** la función pura `rondasDeRenglon(renglones, cantidad)`, **cuando** recibe los renglones compuestos de un texto, **entonces** devuelve `cantidad` rondas (o menos si no alcanzan) con: el renglón que se lee, la palabra correcta (primera del renglón siguiente) y 2 distractoras **distintas entre sí y de la correcta** (sin contar mayúsculas ni signos), tomadas de las primeras palabras de renglones cercanos; las 3 opciones salen en un orden que no delata a la correcta. Nunca elige el último renglón del texto (no tiene siguiente); el salto entre párrafos sí vale, porque el ojo también vuelve al inicio. Con la misma semilla da siempre las mismas rondas.
- [ ] **Dado** una ronda, **cuando** el punto termina el renglón, **entonces** el texto se tapa (no se puede ver la respuesta), aparecen las 3 palabras como botones de 44 px o más y el foco va al primero. Se puede responder con teclado.
- [ ] **Dado** que elijo una palabra, **cuando** acierto o fallo, **entonces** la elegida se marca (verde si acerté, ámbar si no) y la correcta queda indicada con texto, no solo color; luego sigue la ronda siguiente.
- [ ] **Dado** las 8 rondas, **cuando** termino, **entonces** veo «Acertaste N de 8» y el tiempo medio de respuesta, medido desde que aparecen las palabras hasta el toque (sin pausas). «Continuar» completa `u1-l2` (con `comprension: null`) y la ruta abre «Dedo y lápiz». No hay nota mínima.
- [ ] **Dado** la lección, **cuando** toco «Pausa» o «Salir», **entonces** el punto se detiene y el tiempo de respuesta no cuenta mientras tanto; «Salir» pide confirmación y vuelve a la ruta sin guardar.

### Historia 2: Dedo y lápiz

> Como estudiante, quiero practicar la guía con un libro de papel, para usarla también fuera de la app.

- [ ] **Dado** «Dedo y lápiz», **cuando** toco «Empezar», **entonces** corre una cuenta de **2 minutos** (constante) con barra y tiempo restante; «Pausa» la detiene y la pestaña oculta también; al llegar a 0 pasa sola a la pregunta.
- [ ] **Dado** la pregunta, **cuando** escribo un número, **entonces** solo acepta enteros de 0 a 300 (lo demás muestra «Escribe un número de 0 a 300» y no deja continuar); − y + cambian de a 1; «No llevé la cuenta» continúa sin número.
- [ ] **Dado** el resultado, **cuando** toco «Continuar», **entonces** se completa `u1-l3` con `comprension: null` y la ruta abre «Capítulo guiado». El número de líneas no se guarda en la base (decisión 3).
- [ ] **Dado** la cuenta en marcha, **cuando** toco «Terminé antes», **entonces** pasa a la pregunta y el resultado dice el tiempo real («en 1:35»).

## 4. Contratos de datos

Sin cambios en el esquema ni en el respaldo. Usa `completarLeccion` como «Mi meta».

```ts
// src/curso/renglon.ts (función pura)
export type RondaRenglon = {
  renglon: number;          // índice del renglón que se lee
  opciones: string[];       // 3 palabras, ya mezcladas
  correcta: number;         // índice en opciones
};
export function rondasDeRenglon(
  renglones: { primeraPalabra: string; parrafo: number }[],
  cantidad: number,
  semilla: number,
): RondaRenglon[];

// Constantes
export const RONDAS_RENGLON = 8;
export const PPM_RONDA_RENGLON = 200;
export const DURACION_DEDO_Y_LAPIZ_MS = 120_000;
export const LINEAS_MAXIMAS = 300;
```

Encuentra tu renglón usa **uno de los textos de práctica del Bolt 020** (`Leccion.textos`, rotando por intento como allí): no hace falta texto nuevo. Las palabras se toman del texto compuesto con el tamaño de letra del perfil.

## 5. Fuera de alcance

- Guardar las líneas de «Dedo y lápiz» o los aciertos de «Encuentra tu renglón» para mostrar su evolución (lote C, perfil con evolución).
- Sonido al terminar los 2 minutos (los sonidos llegan con la gamificación, y son opcionales).
- Otras guías en papel (tarjeta, regla).

## 6. Decisiones (aprobadas por Edson el 2026-12-31: todas las recomendadas)

1. **Sin nota mínima en estas dos lecciones:** «Encuentra tu renglón» es un calentamiento y «Dedo y lápiz» es autoinforme; se completan al terminarlas. *(Recomendado: la nota mínima es de comprensión y aquí no hay preguntas sobre el texto.)*
2. **Líneas, no páginas:** se pregunta por líneas leídas, porque las páginas cambian mucho entre libros. *(Recomendado.)*
3. **No guardar las líneas por ahora:** se muestran al terminar y nada más; guardarlas exige un campo nuevo, que conviene decidir con la evolución del perfil en el lote C. *(Recomendado.)*
4. **8 rondas a 200 PPM** en «Encuentra tu renglón», unos 2 minutos. *(Recomendado; son constantes y se ajustan con el piloto.)*

## 7. Dependencias nuevas

Ninguna. La vibración usa `navigator.vibrate` si existe (no pide permisos y no sale del dispositivo).

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `rondasDeRenglon`: distractoras distintas (mayúsculas y signos), pocas rondas posibles, textos de un párrafo, posición de la correcta repartida, misma semilla igual resultado | unitaria | H1 |
| Validación del número de líneas (vacío, negativo, decimal, 301, texto) | unitaria | H2 |
| Flujo de 8 rondas con reloj simulado; texto tapado al preguntar; teclado; pausa; «Salir» | E2E | H1 |
| Cuenta de 2 minutos con reloj simulado; pausa y pestaña oculta; «Terminé antes»; número inválido; «No llevé la cuenta» | E2E | H2 |
| Ruta: las lecciones se abren en orden | E2E | H1, H2 |

Casos borde: 320 px y 390 px, tema oscuro, sin conexión, CSP, `prefers-reduced-motion` (el punto salta sin animación), foco y lector de pantalla.

## 9. Cómo probarlo (en el checkpoint 2 del lote)

1. Con «Luciérnaga» hecha, abre «Encuentra tu renglón» y juega las 8 rondas: comprueba que al preguntar no se ve el texto y que el resultado muestra aciertos y tiempo.
2. Abre «Dedo y lápiz» con un libro a mano: lee los 2 minutos, anota las líneas y mira el resultado. Prueba también un número inválido y «Terminé antes».

---

## Resultado *(se completa al cerrar)*

- **Arnés (`npm run check:rapido`):** verde. Las pruebas de navegador (`e2e/renglon-y-papel.spec.ts`, 31 pruebas) están escritas y se corren al cerrar el lote (D-42).
- **Hallazgos del revisor:**
  - Bloqueantes corregidos: el campo de líneas y los botones − y + no llegaban a 44 px (ahora usan el campo de texto de la app y botones de 44 × 44); al preguntar, el foco iba al título y no a la primera palabra, como dice el criterio; un doble toque en «Ver resultado», «Continuar» o «No llevé la cuenta» completaba la lección dos veces.
  - Sugerencias aplicadas: el foco va a «Pausa» al empezar y al seguir; el número de líneas acepta espacios a los costados; código redundante quitado.
  - Para más adelante: en la pregunta de líneas no hay «Salir» (solo «No llevé la cuenta», que completa la lección); al volver de una pausa, el punto rehace el grupo en curso.
- **Commit en la rama del lote:** 92831aa (más a2d3373 y el del cierre del lote); en `main`: 2b75bf2 (PR #15, fusión con squash)
- **Aprobación de Edson (lote):** 2027-01-01 (checkpoint 2)
- **PR del lote:** *(enlace)*
