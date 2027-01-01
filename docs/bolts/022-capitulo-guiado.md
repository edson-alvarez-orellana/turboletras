# Bolt 022: Capítulo guiado (J-1.4) y el cierre de la Unidad 1

- **UT:** UT-4 (Curso y comprensión)
- **Fase:** 6 (Unidades 0 y 1)
- **Lote:** B, Unidad 1 (rama `lote/B-unidad-1`), tercer Bolt de tres
- **Estado:** Cerrado (publicado con el lote B el 2027-01-01, PR #15)
- **Fecha de plan:** 2026-12-31
- **Cierre:** *(pendiente)*

## 1. Qué se construye

La última lección de la Unidad 1 y el **primer capítulo de la historia**. En **Capítulo guiado** lees el capítulo 1 del género que elegiste en «Mi meta» con el punto rojo, respondes el mini test y, si llegas a la nota mínima, **terminas la Unidad 1**. Para eso se escriben los **capítulos 1 de los tres géneros** (Misterio, Aventura y Ciencia ficción), de 300 a 600 palabras, con 5 preguntas cada uno.

Usa el mismo esquema de lección que Luciérnaga (Bolt 020); lo nuevo es el contenido, la elección del capítulo según el género y el cierre de la unidad.

## 2. Cómo se verá funcionando

- La explicación presenta la historia: «Capítulo 1 de tu historia de **Misterio**: *El reloj que no marcaba la hora*». Si elegiste «Mezclar», empieza por Misterio.
- La lectura y el mini test son como en Luciérnaga (salto 2, manual, sin cronómetro a la vista), sin la línea del ritmo.
- **Si llegas a 3 de 5:** «¡Terminaste la Unidad 1!», con Safy y la frase «Ya sabes seguir una guía. En la Unidad 2 vas a dejar de volver atrás sin necesidad». «Continuar» vuelve a la ruta: las 4 lecciones de la Unidad 1 están hechas y la franja dice «Unidad 2: Adiós a las regresiones. Llega pronto».
- **Si no llegas:** se repite **con el capítulo 1 de otro género** («Vamos con otra historia: *Aventura*»), con la misma ayuda desde el segundo fallo.
- Al cambiar el género en «Mi meta», la próxima vez que abras «Capítulo guiado» empieza por el nuevo.

## 3. Historias y criterios de aceptación

### Historia 1: leer el primer capítulo de mi historia

> Como estudiante, quiero leer una historia del género que me gusta, para practicar con algo que quiero leer.

- [ ] **Dado** la función pura `capitulosEnOrden(genero, textos)`, **cuando** recibe el género del perfil y los capítulos 1, **entonces** devuelve primero el del género elegido (Misterio si es «Mezclar») y después los otros dos, en el orden fijo Misterio, Aventura, Ciencia ficción.
- [ ] **Dado** «Capítulo guiado» como actual, **cuando** la abro, **entonces** la explicación nombra el género y el título del capítulo que voy a leer, que es `capitulosEnOrden(...)[intentos mod 3]`.
- [ ] **Dado** la lectura y el mini test, **cuando** termino, **entonces** se comporta como Luciérnaga: nota mínima, sesión con `leccion_id: "u1-l4"`, otro capítulo al fallar, ayuda desde el segundo fallo y aviso si no se pudo guardar. No se muestra la línea del ritmo.
- [ ] **Dado** el validador de contenido, **cuando** corre, **entonces** exige exactamente un capítulo 1 por género (`uso: "capitulo"`, con `genero`), de 300 a 600 palabras, con 5 preguntas (2 literales, 2 de inferencia y 1 de idea principal) de 4 opciones.

### Historia 2: terminar la Unidad 1

> Como estudiante, quiero saber que terminé la unidad, para sentir que avancé.

- [ ] **Dado** que apruebo «Capítulo guiado», **cuando** veo el resultado, **entonces** dice «¡Terminaste la Unidad 1!» con su frase; al continuar, la ruta muestra la Unidad 1 completa y la Unidad 2 «Llega pronto».
- [ ] **Dado** la Unidad 1 completa, **cuando** abro cualquiera de sus lecciones, **entonces** puedo practicarla otra vez y nada vuelve a bloquearse.
- [ ] **Dado** un respaldo exportado con la Unidad 1 completa, **cuando** lo importo en otro perfil o equipo, **entonces** la ruta queda igual.
- [ ] **Dado** el ciclo entero sin conexión (Unidad 0 y Unidad 1, con la app instalada), **cuando** lo recorro, **entonces** todo funciona y se guarda: es el «hecho cuando» de la fase 6.

## 4. Contratos de datos

Sin cambios en el esquema ni en el respaldo. Usa los tipos del Bolt 020 (`uso`, `genero`, `Leccion.textos`).

```ts
// src/curso/capitulos.ts (función pura)
export function capitulosEnOrden(
  genero: GeneroPreferido,          // del perfil: "misterio" | "aventura" | "ciencia_ficcion" | "mezclar"
  capitulos: TextoCurso[],          // los de uso "capitulo"
): TextoCurso[];
```

**Contenido nuevo** (en `textos.json` y en [contenido.md](../contenido.md)):

| Género | Capítulo 1 | Estado |
|---|---|---|
| Misterio | «El reloj que no marcaba la hora», **ampliado** de ~150 a unas 400 palabras; se conserva el comienzo y las 5 preguntas aprobadas en el Bolt 016 se revisan para el texto largo | por escribir |
| Aventura | nuevo, unas 400 palabras | por escribir |
| Ciencia ficción suave | nuevo, unas 400 palabras | por escribir |

«Probar el lector» sigue usando la versión corta de ~150 palabras.

## 5. Fuera de alcance

- Los capítulos 2 en adelante (Unidades 2 y 3, lote D).
- La rotación de género por capítulo de «Mezclar» (se usa recién desde el capítulo 2).
- El repaso de la unidad y la medalla «Unidad completada» (lote C).
- El índice de legibilidad (Fernández-Huerta) en el validador: se anota en cada texto a mano, como orientación.

## 6. Decisiones (aprobadas por Edson el 2026-12-31: todas las recomendadas)

1. **Al fallar, otro género:** el texto «distinto» que exige la regla (D-33) es el capítulo 1 de otra historia. *(Recomendado: no hace falta escribir capítulos de reserva.)* Alternativa: escribir un capítulo 1 alternativo por género (3 textos más).
2. **«Mezclar» empieza por Misterio.** *(Recomendado.)*
3. **Contenido (P-04):** escribo los tres capítulos con sus preguntas y los revisas en el checkpoint 2. *(Recomendado.)*

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `capitulosEnOrden` con los 4 géneros y con capítulos faltantes | unitaria | H1 |
| Validador: un capítulo por género, largos, preguntas | unitaria | H1 |
| Capítulo según el género, otro género al fallar, cambio de género en «Mi meta» | E2E | H1 |
| Cierre de la Unidad 1 en la ruta; práctica de lecciones hechas; respaldo; ciclo completo sin conexión | E2E | H2 |

Casos borde: 320 px y 390 px, tema oscuro, sin conexión, CSP, modo temporal, falla al guardar.

## 9. Cómo probarlo (en el checkpoint 2 del lote)

1. Con las tres primeras lecciones hechas, abre «Capítulo guiado»: debe ofrecer el capítulo de tu género.
2. Falla a propósito una vez: el siguiente intento es de otro género.
3. Apruébala: «¡Terminaste la Unidad 1!» y la ruta completa.
4. Corta la conexión (modo avión) con la app instalada y recorre un perfil nuevo desde el test de lectura hasta el final de la Unidad 1.
5. Lee los tres capítulos y sus preguntas en [contenido.md](../contenido.md) (P-04).

---

## Resultado *(se completa al cerrar)*

- **Arnés (`npm run check:rapido`):** verde (2286 pruebas unitarias). Las pruebas de navegador (`e2e/capitulo-guiado.spec.ts`, con el ciclo completo sin conexión) se corren al cerrar el lote (D-42).
- **Interpretación del criterio del validador (aceptada por Edson en el checkpoint 2, 2027-01-01):** pide «exactamente un capítulo 1 por género», pero como los capítulos no llevan número, el validador exige **al menos un capítulo por género** (así no chocará con los capítulos 2 del lote D). Que hoy haya exactamente uno lo comprueba una prueba unitaria.
- **Hallazgos del revisor:** sin bloqueantes. Sugerencias aplicadas:
  - «¡Terminaste la Unidad 1!» no aparece si no se pudo guardar (la ruta no avanzaría).
  - Contenido: la pregunta 3 de Ciencia ficción ahora es de inferencia de verdad; la 4 de Misterio pregunta «a quién apunta la pista» (no «sospechar»); «la alarma general» pasó a «el timbre de la mañana»; las respuestas correctas cambian de posición y no son casi nunca la opción más larga.
  - Para más adelante: que el validador compruebe que «Capítulo guiado» lista un capítulo de cada género (hoy lo cubre una prueba unitaria).
- **Commit en la rama del lote:** 8e97a2e (más a2d3373 y el del cierre del lote); en `main`: 2b75bf2 (PR #15, fusión con squash)
- **Corrección del checkpoint 2 (decidida por Edson el 2027-01-01):** si se falla «Capítulo guiado» y después se cambia el género en «Mi meta», el orden de los capítulos cambia y el intento siguiente podía repetir el capítulo fallado. Ahora la lección lee la última lectura (`obtenerUltimaLectura`) y, si no aprobó y toca justo ese texto, usa el siguiente.
- **Aprobación de Edson (lote):** 2027-01-01 (checkpoint 2; capítulos aprobados, P-04)
- **PR del lote:** *(enlace)*
