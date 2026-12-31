# Bolt 019: Detective de hábitos (J-0.2) y Mi meta (J-0.3)

- **UT:** UT-4 (Curso y comprensión)
- **Fase:** 6 (Unidades 0 y 1)
- **Lote:** A, Unidad 0 (rama `lote/A-unidad-0`), tercer Bolt de tres
- **Estado:** Cerrado (publicado con el lote A el 2026-12-31)
- **Fecha de plan:** 2026-12-31
- **Cierre:** *(pendiente)*

## 1. Qué se construye

Las dos lecciones que cierran la Unidad 0. **Detective de hábitos** es un cuestionario corto sobre cómo lees. Al final, Safy te muestra tus dos hábitos principales y qué unidades los trabajan. **Mi meta** es para elegir el género de las historias, los minutos por día y el tamaño de letra, que el lector usa desde ese momento.

## 2. Cómo se verá funcionando

- **Detective de hábitos:**
  - una pantalla de explicación;
  - **9 preguntas**, una por pantalla, cada una con 3 respuestas («Casi nunca», «A veces» y «Seguido», o equivalentes);
  - no hay respuestas buenas ni malas: no se marca nada en verde ni en ámbar;
  - al final, Safy dice «Tus dos hábitos para trabajar» con una frase amable para cada uno y la unidad que lo trabaja (por ejemplo, «Volver atrás sin necesidad → Unidad 2»);
  - si casi todo fue «Casi nunca», un mensaje de felicitación sin inventar problemas.
- **Mi meta:** una sola pantalla con tres grupos de opciones y una vista previa de la letra:
  - **Género:** Misterio, Aventura, Ciencia ficción o Mezclar (por defecto);
  - **Minutos por día:** 5 (por defecto), 10, 15 o 20;
  - **Tamaño de letra:** pequeña, normal o grande.

  Con «Guardar» se graba en el perfil.
- Al terminar las dos, la ruta muestra la Unidad 0 completa y «Unidad 1: Guía visual. Llega pronto».
- Las dos lecciones hechas se pueden volver a abrir. El cuestionario se puede responder de nuevo y en «Mi meta» se pueden cambiar las opciones, porque todavía no hay pantalla de Ajustes.

## 3. Historias y criterios de aceptación

### Historia 1: Detective de hábitos

> Como persona que empieza, quiero saber qué hábitos me frenan al leer, para entender qué voy a practicar.

- [x] **Dado** la lección actual «Detective de hábitos», **cuando** la abro, **entonces** veo una explicación de una pantalla («No hay respuestas buenas ni malas: responde cómo lees de verdad») y luego «Pregunta 1 de 9».
- [x] **Dado** una pregunta, **cuando** elijo una de sus 3 respuestas, **entonces** paso a la siguiente; puedo volver a la anterior con «Atrás» y cambiar la respuesta; se puede responder todo con el teclado y el foco va al enunciado de cada pregunta.
- [x] **Dado** la función pura `perfilDeHabitos(respuestas)`, **cuando** se calcula, **entonces** suma los puntos de cada hábito (0, 1 o 2 por respuesta), devuelve los **dos** con más puntos, desempata por el orden fijo de la lista de hábitos e ignora los hábitos con 0 puntos. Si ningún hábito suma 2 o más, devuelve una lista vacía.
- [x] **Dado** el final, **cuando** veo el resultado, **entonces** aparecen mis dos hábitos con su frase y la unidad que los trabaja; con la lista vacía, el mensaje de felicitación. «Continuar» completa `u0-l2` y vuelve a la ruta con «Mi meta» como actual.
- [x] **Dado** «Salir» a mitad, **cuando** confirmo, **entonces** vuelvo a la ruta sin completar la lección.
- [x] **Dado** el contenido, **cuando** corre `npm run test:contenido`, **entonces** se comprueba que hay 9 preguntas, cada una de un hábito conocido, con 3 respuestas de 0, 1 y 2 puntos, y que cada hábito apunta a una unidad que existe.

### Historia 2: Mi meta

> Como persona que empieza, quiero elegir qué historias leer, cuánto por día y el tamaño de letra, para que el curso se ajuste a mí.

- [x] **Dado** «Mi meta», **cuando** la abro, **entonces** veo los tres grupos con los valores actuales de mi perfil ya marcados (por defecto Mezclar, 5 minutos y normal). Cada grupo es un conjunto de opciones con nombre, que se usa con el teclado.
- [x] **Dado** el tamaño de letra, **cuando** cambio la opción, **entonces** la vista previa muestra un renglón de ejemplo con ese largo de renglón (40, 32 o 26 caracteres, [motor-lector.md](../motor-lector.md), 2.4).
- [x] **Dado** «Guardar», **cuando** lo toco, **entonces** `genero_preferido`, `meta_diaria_min` y `tamano_letra` quedan en el perfil, `u0-l3` queda completada y vuelvo a la ruta con la Unidad 0 completa. Si guardar falla, se muestra un mensaje claro y no se completa la lección.
- [x] **Dado** un tamaño de letra guardado, **cuando** abro el test de lectura o «Probar el lector», **entonces** los renglones empiezan con ese tamaño (en «Probar el lector» se puede seguir cambiando para esa lectura, sin tocar el perfil).
- [x] **Dado** «Mi meta» ya hecha, **cuando** la abro y cambio algo, **entonces** se guarda el cambio y la lección sigue hecha.
- [x] **Dado** un respaldo exportado después de guardar la meta, **cuando** lo importo en un dispositivo limpio, **entonces** el perfil trae el mismo género, los mismos minutos y el mismo tamaño.

## 4. Contratos de datos

**Sin cambio de versión del esquema ni del respaldo:** los tres campos ya existen en el perfil. El resultado de los hábitos **no se guarda** (decisión 1).

```ts
// src/contenido/habitos.ts (contenido estático)
export type Habito =
  | "perder_renglon"   // Unidad 1
  | "regresiones"      // Unidad 2
  | "palabra_a_palabra" // Unidad 3
  | "vocalizacion"     // Unidad 4: labios o murmullo, no la voz interna (P-10)
  | "distraccion"      // Unidad 1
  | "olvidar_lo_leido" // Unidad 5
  | "palabras_dificiles" // Unidad 6
  | "mismo_ritmo";     // Unidad 7
export type PreguntaHabito = {
  id: string;
  habito: Habito;
  enunciado: string;
  respuestas: [string, string, string]; // 0, 1 y 2 puntos
};
export const HABITOS: { habito: Habito; frase: string; unidad: number }[]; // orden = desempate
export const PREGUNTAS_HABITOS: PreguntaHabito[]; // 9

// src/curso/habitos.ts (función pura)
export function perfilDeHabitos(respuestas: Record<string, 0 | 1 | 2>): Habito[]; // 0 a 2

// Nuevo método de RepositorioProgreso
actualizarPreferencias(
  perfilId: string,
  cambios: Partial<Pick<Perfil, "genero_preferido" | "meta_diaria_min" | "tamano_letra">>,
): Promise<Resultado<Perfil>>;
```

## 5. Fuera de alcance

- Guardar el resultado de los hábitos en el perfil (decisión 1).
- Usar los hábitos para sugerir lecciones. La meta diaria todavía no se cuenta: la racha y la meta del día llegan en el lote C.
- Tema claro u oscuro y la pantalla de Ajustes (lote C).

## 6. Decisiones para Edson

**Aprobadas por Edson el 2026-12-31, todas según lo recomendado** (checkpoint 1 del lote A).

1. **¿Se guarda el resultado de los hábitos?** Propuesta: **no, por ahora**. Solo se muestra al final y se puede volver a hacer cuando quieras. Guardarlo obliga a cambiar el formato del respaldo, y por ahora nada lo usa. *(Recomendado.)* Alternativa: guardarlo en el perfil, como anticipaba [juegos-y-ejercicios.md](../juegos-y-ejercicios.md), 4.4, con el cambio del formato del respaldo y sus pruebas de migración.
2. **Voz interna (P-10, punto 2).** La pregunta sobre la vocalización habla de **mover los labios o murmurar**, no de "escuchar una voz al leer". La app no intenta eliminar la voz interna; la lleva a leer por frases. Propuesta: confirmar este punto de P-10 tal cual. *(Recomendado.)*
3. **Preguntas y frases (P-04).** Propuesta: escribo las 9 preguntas y las frases de los hábitos, y las revisas en el checkpoint 2 del lote con el texto del test. *(Recomendado.)*

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `perfilDeHabitos`: dos mayores, desempate por orden, ceros fuera, lista vacía, respuestas incompletas | unitaria | Historia 1 |
| Validación del cuestionario (9 preguntas, hábitos y unidades conocidos, 3 respuestas) | contenido | Historia 1 |
| `actualizarPreferencias`: guarda solo los tres campos, valores no válidos rechazados, perfil inexistente | unitaria (fake-indexeddb) | Historia 2 |
| Cuestionario completo con teclado, «Atrás», resultado y felicitación, «Salir» sin completar | E2E | Historia 1 |
| Mi meta: valores marcados, vista previa, guardar, Unidad 0 completa, volver a cambiar | E2E | Historia 2 |
| El lector usa el tamaño guardado; respaldo con preferencias | E2E + unitaria | Historia 2 |

Casos borde: tocar «Guardar» dos veces seguidas; perfil borrado en otra pestaña; modo temporal; sin conexión y CSP reales.

## 9. Cómo probarlo (en el checkpoint 2 del lote)

1. Con el test ya hecho, abre «Detective de hábitos». Responde, vuelve atrás una vez para cambiar una respuesta y mira tus dos hábitos.
2. Abre «Mi meta», cambia el tamaño de letra y mira la vista previa. Guarda.
3. La ruta muestra la Unidad 0 completa. Abre «Probar el lector» desde Perfil: los renglones empiezan con tu tamaño.
4. Revisa las preguntas y las frases de los hábitos (P-04).

---

## Resultado *(se completa al cerrar)*

- **Arnés:** en verde (2026-12-31). Pasan las verificaciones rápidas, con 2051 pruebas unitarias, de las cuales 73 son nuevas. El validador revisa el cuestionario: 9 preguntas y 8 hábitos. Hubo además una corrida previa de las 419 pruebas de navegador, de las cuales 36 son nuevas. El arnés completo corre al cerrar el lote.
- **Hallazgos del revisor:** ningún bloqueante. Se aplicaron estas sugerencias:
  - El título dice «Tu hábito para trabajar» cuando hay uno solo.
  - Al volver con «Atrás», la respuesta elegida se ve marcada, en violeta y no en verde.
  - Si un respaldo trae minutos que no están en la lista, se marca el valor más cercano.
  - Después de guardar, el perfil en memoria se vuelve a leer.
  - El error del validador nombra la pregunta y el hábito.
  - Dos ajustes de redacción: «no perder el lugar» y «¿Lees todo al mismo ritmo…?».
- **Decidido en el checkpoint 2 (2026-12-31):** «Volver atrás sin necesidad» conserva sus dos preguntas y su doble peso, porque es el hábito más común. Las preguntas y las frases de los hábitos quedan aprobadas (P-04).
- **Para más adelante:**
  - La vista previa de la letra usa tamaños fijos, mientras que el lector ajusta el tamaño al ancho.
  - El validador acepta unidades de 0 a 8 en lugar de leer las unidades del curso.
- **Nota del commit:** el commit del Bolt 018 ya incluía parte de las pruebas del validador del 019, y este commit agrega tres pruebas de navegador del 018 que pidió su revisión: foco, «Salir» con el tiempo detenido y sin rojo en toda la página.
- **Commit en la rama del lote:** b46c631 (más cecd562, del cierre del lote)
- **Aprobación de Edson (lote):** 2026-12-31
- **PR del lote:** https://github.com/edson-alvarez-orellana/turboletras/pull/13
