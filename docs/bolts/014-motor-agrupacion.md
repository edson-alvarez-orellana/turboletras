# Bolt 014: Agrupación por peso, renglones fijos y letra de lectura (Lector de prueba)

- **UT:** UT-2 (Motor del lector)
- **Fase:** 5 (motor del lector), primer Bolt de tres
- **Estado:** Cerrado
- **Rama:** `bolt/014-motor-agrupacion`
- **Fecha de plan:** 2026-12-29
- **Cierre:** 2026-12-29

## 1. Qué se construye

La base del motor del lector, con las reglas confirmadas en P-09 (D-40, [motor-lector.md](../motor-lector.md), secciones 2.1, 2.2 y 2.4):
- **Agrupar** el texto en grupos de palabras según su peso visual.
- **Componer los renglones** en la app, para que salgan iguales en cualquier aparato.
- **Escalar la letra** al ancho de la pantalla, sin cambiar los renglones.

Todo eso es lógica pura en `src/motor/`, con pruebas. Para verlo funcionando hay una pantalla nueva, **«Lector de prueba»**, con el texto de Mateo y la letra de lectura **Literata** alojada en la app.

Todavía **no** hay punto rojo ni avance: eso es el Bolt 015.

## 2. Cómo se verá funcionando

- En **Inicio** aparece el enlace **«Probar el lector (vista previa)»**.
- La pantalla «Lector de prueba» muestra el cuento «El reloj que no marcaba la hora» con la letra Literata, en renglones cortos.
  - Cada grupo de palabras se distingue con un fondo suave que alterna entre grupos, para ver cómo quedaron.
  - Arriba hay dos controles: **Salto** (2, 3 o 4) y **Tamaño de letra** (pequeña, normal o grande). Al cambiarlos, los grupos y los renglones se rearman.
- **El mismo texto se compone igual en todos los aparatos.** Si achicas o agrandas la ventana, o abres la pantalla en el celular o en una tablet, cada renglón tiene exactamente las mismas palabras. Solo cambia el tamaño de la letra, que se ajusta para que el renglón más largo llene el ancho.
- El enlace ← Volver regresa a Inicio.

## 3. Historias y criterios de aceptación

### Historia 1: Grupos de palabras que se leen de un vistazo

> Como niño o niña que practica, quiero que las palabras vengan agrupadas en trozos naturales, para leer con saltos cómodos.

**Criterios de aceptación** (reglas de [motor-lector.md](../motor-lector.md), 2.1 y 2.2):

- [ ] **Dado** la primera oración del texto de Mateo y el salto 2, **cuando** se agrupa, **entonces** el resultado es exactamente el ejemplo de referencia de la sección 2.2: `Mateo llegó | al colegio | con las zapatillas | empapadas | y una sola | idea en | la cabeza: | el reloj | de la plaza | se había | detenido | otra vez.`. Esa prueba fija la interpretación de las reglas. *(Ejemplo cambiado en el checkpoint 2 por D-41.)*
- [ ] **Dado** cualquier texto y cualquier salto (2, 3 o 4), **cuando** se agrupa, **entonces** se cumplen estas propiedades:
  - todas las palabras aparecen una sola vez y en orden;
  - ningún grupo supera el tope de caracteres (18, 22 o 26), salvo una palabra que sola ya lo supera;
  - ningún grupo cruza un fin de oración, un cambio de párrafo, dos puntos, un punto y coma ni el inicio de una raya de diálogo;
  - ningún grupo termina en una palabra funcional, salvo que sea imposible evitarlo (por ejemplo, antes de un fin de oración) o que lo pida la regla 8 (D-41).
- [ ] **Dado** una palabra que sola pesa lo que el salto, o que supera el tope, **cuando** se agrupa, **entonces** forma un grupo de una sola palabra.
- [ ] **Dado** el final de una oración, **cuando** el último grupo quedaría con una sola palabra, **entonces** se une al grupo anterior si cabe; si no cabe, se reequilibra pasando una palabra.
- [ ] *(Agregado en el checkpoint 2, D-41.)* **Dado** el texto de Mateo con salto 2, **cuando** se agrupa, **entonces** aparecen `idea en | la cabeza:`, `la misma | hora en que, | hacía`, `quedado sin | su libro` y `mira donde | el tiempo`. `empapadas` sigue sola antes de `y una sola`. Con los saltos 3 y 4 los grupos no cambian respecto de la regla anterior.
- [ ] **Dado** palabras con tilde, eñe, números con hora (`3:17`), comillas angulares («…») o rayas de diálogo (—), **cuando** se agrupa, **entonces**:
  - el peso cuenta solo las letras y los números, sin la puntuación;
  - el texto de cada grupo conserva la puntuación original.

### Historia 2: Los mismos renglones en cualquier aparato, con letra de lectura

> Como niño o niña, quiero ver el texto siempre en los mismos renglones y con una letra cómoda, para que ningún grupo quede partido y el lector funcione igual en mi celular o en una tablet.

**Criterios de aceptación** ([motor-lector.md](../motor-lector.md), 2.4):

- [ ] **Dado** el mismo texto, salto y tamaño de letra, **cuando** se componen los renglones dos veces, **entonces**:
  - el resultado es idéntico;
  - ningún renglón supera R caracteres (32 con letra normal, 40 con pequeña, 26 con grande, y nunca menos que el tope del salto);
  - ningún grupo se divide entre dos renglones;
  - cada párrafo empieza en un renglón nuevo;
  - al unir los renglones se reproduce el texto original palabra por palabra.
- [ ] **Dado** la composición, **cuando** un renglón llega a un fin de oración con al menos el 60 % de R, o a una frontera blanda con al menos el 70 %, **entonces** ahí se cierra, y se evitan renglones sueltos de menos del 35 % de R.
- [ ] **Dado** la pantalla «Lector de prueba», **cuando** se abre a 320, 390 y 768 px de ancho, **entonces**:
  - cada renglón tiene exactamente el mismo texto en los tres anchos;
  - el tamaño de letra cambia y queda entre el mínimo (15 px) y el máximo (30 px);
  - ningún renglón se sale del ancho ni se parte en dos líneas.
- [ ] **Dado** la pantalla abierta, **cuando** se gira o se redimensiona la ventana, **entonces** los renglones no cambian; solo se reescala la letra.
- [ ] **Dado** que cambio el salto o el tamaño de letra, **cuando** elijo otra opción, **entonces** los grupos y los renglones se rearman según la nueva opción. La elección no se guarda en el perfil, porque es una vista previa.
- [ ] **Dado** la app sin conexión (después de la primera carga), **cuando** abro «Lector de prueba», **entonces**:
  - el texto se ve en **Literata** servida desde la propia app (`public/fonts/`, con su licencia OFL);
  - la letra se calcula **después** de que la tipografía cargó;
  - hay cero pedidos a otros sitios y ningún error en la consola.
- [ ] **Dado** un lector de pantalla, **cuando** recorre el texto, **entonces** lo lee como párrafos normales, en orden, sin anunciar cada grupo por separado. Los controles tienen nombre y se usan con teclado.

## 4. Contratos de datos

Sin cambios en la base ni en el respaldo.

```ts
// src/motor/tipos.ts
export type Salto = 2 | 3 | 4;
export type PreferenciaLetra = "pequena" | "normal" | "grande"; // mismo valor que tamano_letra del perfil

/** Un grupo de palabras que se lee de un vistazo. */
export type Grupo = {
  indice: number; // posición en el texto, desde 0
  palabras: string[]; // con su puntuación original
  texto: string; // las palabras unidas por un espacio
  peso: number; // suma del peso visual de sus palabras
  parrafo: number; // índice del párrafo
  finDeOracion: boolean;
  finDeParrafo: boolean;
  fronteraBlanda: boolean; // termina en coma, raya de inciso o antes de conjunción o relativo
};

/** Un renglón: grupos completos, nunca partidos. */
export type Renglon = { grupos: number[]; texto: string; largo: number };

// src/motor/agrupar.ts
export function pesoDePalabra(palabra: string): number; // 0,5 / 1 / 1,5 / 2 según las letras
export function agrupar(parrafos: string[], salto: Salto): Grupo[];

// src/motor/renglones.ts
export const CARACTERES_POR_RENGLON: Record<PreferenciaLetra, number>; // 40 / 32 / 26
export function componerRenglones(grupos: Grupo[], salto: Salto, letra: PreferenciaLetra): Renglon[];

// src/motor/escala.ts
/** Tamaño de letra para que el renglón más ancho llene el ancho disponible (pura). */
export function tamanoDeLetra(opciones: {
  anchoMedido: number; // ancho del renglón más largo medido con `tamanoMedido`
  tamanoMedido: number;
  anchoDisponible: number;
  minimo?: number; // 15
  maximo?: number; // 30
}): number;
```

- La lista cerrada de **palabras funcionales** (unas 60) vive en `src/motor/palabras-funcionales.ts`.
- El **texto de prueba** (el cuento de Mateo, por párrafos) vive en `src/features/lector/textoDePrueba.ts`, **no** en `src/contenido/`. El validador de contenido del curso llega en la fase 6 y hoy fallaría con cualquier archivo en esa carpeta.
- La pantalla usa `document.fonts.ready` antes de medir. Mide con un elemento oculto en Literata y vuelve a escalar con `ResizeObserver`, sin recomponer.

## 5. Fuera de alcance

- **Bolt 015:** el punto rojo, el avance manual, el desplazamiento automático y el cronómetro.
- **Bolt 016:** el modo automático (con el reparto del tiempo de la sección 2.5) y los resultados con comprensión.
- Guardar el salto o el tamaño de letra en el perfil.
- Los textos del curso y su validador (fase 6).
- Calibrar los números (topes, R y porcentajes): son los iniciales del documento.

## 6. Decisiones pendientes para Edson

Aprobadas por Edson el 2026-12-29, las tres según lo recomendado.

1. **Entrada a la vista previa:** el enlace «Probar el lector (vista previa)» va en Inicio, a la vista de todos los que usen el sitio. Se quita o se reemplaza cuando llegue el curso (fase 6). *Recomendado*, porque todavía no hay niños usando el sitio.
2. **Cómo se ven los grupos en la vista previa:** con un fondo suave que alterna entre grupos, solo en esta pantalla. En el lector real (Bolt 015) los grupos no se marcan: solo se ve el punto. *Recomendado.*
3. **Texto de prueba:** el cuento de Mateo de [contenido.md](../contenido.md), de unas 130 palabras y con diálogo, comillas y una hora. *Recomendado.*

## 7. Dependencias nuevas

Ninguna. El archivo de **Literata** (`woff2`, licencia OFL) se baja **una sola vez** del paquete público `@fontsource-variable/literata` y se copia a `public/fonts/` con su licencia. El paquete **no queda** en `package.json`; es lo mismo que se hizo con Nunito en el Bolt 007.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| Peso de palabra: 1 a 3 letras 0,5; 4 a 8 1; 9 a 11 1,5; 12 o más 2; sin contar la puntuación; con tildes y eñes | unitaria | Historia 1 |
| Referencia: primera oración, salto 2 → el ejemplo de la sección 2.2, exacto | unitaria | Historia 1 |
| Propiedades con muchos textos (incluidos textos armados al azar) y los tres saltos: orden y unicidad, tope, fronteras duras, sin funcional al final salvo imposible | unitaria | Historia 1 |
| Palabra pesada o más larga que el tope → sola; última palabra suelta de la oración → se une o se reequilibra | unitaria | Historia 1 |
| Diálogo (raya), dos puntos, punto y coma, comillas, `3:17`, puntos suspensivos | unitaria | Historia 1 |
| Renglones: idénticos al repetir; ≤ R; grupos enteros; párrafo nuevo en renglón nuevo; unión = texto original; R ≥ tope del salto; cierres por oración y frontera blanda; sin renglón suelto < 35 % | unitaria | Historia 2 |
| `tamanoDeLetra`: proporcional al ancho, con tope mínimo y máximo | unitaria | Historia 2 |
| «Lector de prueba» a 320, 390 y 768 px: mismo texto por renglón, letra distinta y dentro de 15 a 30 px, ningún renglón desbordado ni partido | E2E | Historia 2 |
| Redimensionar no cambia los renglones; cambiar salto o letra sí los rearma | E2E | Historia 2 |
| Literata desde la app (`document.fonts.check`), sin conexión, cero pedidos externos, sin errores ni violaciones de la CSP | E2E | Historia 2 |
| Accesibilidad: texto leído como párrafos, controles con nombre y teclado, foco en el título | E2E | Historia 2 |
| Enlace en Inicio → Lector de prueba → Volver | E2E | Historia 2 |

Casos borde obligatorios: texto de una sola palabra, párrafo vacío, palabra más larga que R, muchos espacios o saltos de línea seguidos y textos solo de palabras funcionales.

## 9. Cómo probarlo (para el checkpoint 2)

En el computador, con la versión compilada que te levanto en `http://localhost:4173`:
1. Entra con un perfil y toca «Probar el lector (vista previa)».
2. Mira los grupos con el salto 2: ¿se leen como trozos naturales? ¿Ninguno termina en «de», «la» o «con»?
3. Cambia a salto 3 y 4, y a letra pequeña y grande.
4. Achica y agranda la ventana del navegador: los renglones deben mantener las mismas palabras; solo cambia el tamaño de la letra.

**Después de fusionar**, en el sitio publicado: abre la misma pantalla en tu celular y en una tablet. Los renglones deben verse con las mismas palabras que en el computador.

Yo, antes de pedirte la aprobación, corro `npm run check` completo y te muestro el resultado en una tabla, junto con lo que diga el revisor.

---

## Resultado *(se completa al cerrar)*

- **Arnés (`npm run check`):** en verde (2026-12-29, después de D-41). Hay 1747 pruebas unitarias en 32 archivos, de las cuales 1199 son nuevas: motor, escala, texto de prueba y Literata. Pasan también 253 pruebas de navegador, 12 de ellas nuevas. Quedan los 6 avisos de CSS que ya existían.
- **Hallazgos del revisor:** ningún bloqueante. Se aplicaron estas sugerencias:
  - El observador de tamaño reescala solo si cambia el ancho, con una tolerancia de 0,15 px, para que el tamaño no oscile.
  - Se pide Literata con `document.fonts.load` antes de medir, porque `ready` solo espera las fuentes que ya se pidieron.
  - Hay un espacio real entre renglones, para copiar el texto y para los lectores de pantalla.
  - La regla 7, al reequilibrar, ya no usa el margen de 0,5.
  - El roadmap quedó alineado con este plan.
- **Cambio en el checkpoint 2 (D-41):** Edson vio con salto 2 palabras sueltas como `idea` y `hora`. Se agregó la regla 8 de `motor-lector.md`, sección 2.2.
- **Interpretaciones y notas para calibrar:**
  - «sobre» y «bajo» no están en la lista de palabras funcionales, porque también son sustantivos («un sobre pequeño», en el cuento).
  - La regla 3 se aplica al armar los grupos solo con la coma. «Justo antes de una conjunción o relativo» se usa como frontera blanda al cerrar renglones, no para cortar grupos.
  - Los renglones demasiado cortos solo se corrigen al final del párrafo. Uno intermedio puede quedar corto si el grupo siguiente es largo, por ejemplo con letra grande y salto 4.
  - Con letra pequeña a 320 px, el mínimo de 15 px no alcanza: el renglón más largo se pasa un 1 % del ancho. En ese caso el texto se puede desplazar de lado en vez de cortarse. Hay que calibrarlo junto con R y el mínimo, con los aparatos reales.
  - **Regla 8, interpretaciones de @QA:**
    - Si la regla 8 dejaría el grupo siguiente como una palabra suelta al cierre de una oración, las pruebas no la exigen, para no chocar con la regla 7.
    - Ante `e`, `u`, `ni` y `sino` las pruebas tampoco la exigen.
    - Los saltos 3 y 4 del cuento quedaron fijados exactos: son iguales a los que había antes de D-41.
  - @QA resolvió con su propia definición qué significa «terminar en funcional cuando es inevitable» (ver `src/tests/motor-lector.test.ts`).
- **Aprobación de Edson:** 2026-12-29, tras probar en el computador la pantalla «Lector de prueba» con los saltos 2, 3 y 4, las tres letras y la ventana a distintos anchos. En la primera prueba pidió la regla 8 (D-41); la segunda prueba salió bien. Falta comparar los renglones en el celular y en una tablet cuando esté publicado.
- **Commit o PR:** [#10](https://github.com/edson-alvarez-orellana/turboletras/pull/10)
