# Bolt 020: Luciérnaga (J-1.1) y la nota mínima (P-08)

- **UT:** UT-4 (Curso y comprensión)
- **Fase:** 6 (Unidades 0 y 1)
- **Lote:** B, Unidad 1 (rama `lote/B-unidad-1`), primer Bolt de tres
- **Estado:** Cerrado (publicado con el lote B el 2027-01-01, PR #15)
- **Fecha de plan:** 2026-12-31
- **Cierre:** *(pendiente)*

## 1. Qué se construye

La primera lección de la Unidad 1, y con ella el **esquema de toda lección de lectura**: explicación → lectura con el punto rojo → mini test → resultado. En **Luciérnaga** lees un texto corto con el punto rojo, en grupos de 2 palabras, y tocas «Siguiente» a tu ritmo; al final ves tu comprensión, tu velocidad y **qué tan parejo fue tu ritmo**.

Aquí se estrena la **nota mínima (P-08)**: si no llegas a ella, la lección se repite **con otro texto**, sin castigo. El lector de las lecciones sale del «Probar el lector» y se comparte con el test de lectura; de paso se corrige el defecto del lote A: el test vuelve a ajustar la letra si giras el teléfono.

## 2. Cómo se verá funcionando

- Al terminar la Unidad 0, la ruta muestra la **Unidad 1: Guía visual** con sus 4 lecciones: «Luciérnaga» (actual), «Encuentra tu renglón», «Dedo y lápiz» y «Capítulo guiado» (bloqueadas).
- **Luciérnaga:**
  1. **Explicación** (una pantalla, con Safy): «Vas a seguir el punto rojo. Toca *Siguiente* (o Espacio, o la flecha derecha) cuando termines de leer cada grupo. No es una carrera: lo que importa es un ritmo parejo y entender».
  2. **Lectura:** un texto corto (200 a 300 palabras) en renglones fijos, con el punto rojo bajo el grupo actual (salto 2). Hay botón «Pausa» y «Salir». No hay cronómetro a la vista.
  3. **Mini test:** 5 preguntas, igual que en el test de lectura.
  4. **Resultado:** comprensión, velocidad y PPM efectiva (siempre juntas) y una línea del ritmo: «Tu ritmo fue **parejo**», «**algo irregular**» o «**irregular**», con una frase amable.
- **Si llegas a la nota mínima** (propuesta: **3 de 5**): «¡Lección completada!» y «Continuar» vuelve a la ruta con la lección siguiente abierta.
- **Si no llegas:** Safy dice «Esta vez no llegaste a 3 de 5. Vamos con otro texto». Con «Intentar otra vez» empieza la lección con el texto siguiente; con «Volver a la ruta» la lección sigue como actual. Desde el **segundo intento fallido** se suma una ayuda: «Lee un poco más despacio: aquí la velocidad no suma, entender sí».
- Una lección hecha se puede volver a abrir para practicar; el resultado nunca la vuelve a bloquear.

## 3. Historias y criterios de aceptación

### Historia 1: leer con la guía y aprobar con la nota mínima

> Como estudiante, quiero leer con el punto rojo y saber si entendí lo suficiente, para avanzar en el curso sin quedarme con dudas.

- [ ] **Dado** la Unidad 0 completa, **cuando** abro la ruta, **entonces** veo la Unidad 1 con 4 lecciones y «Luciérnaga» como actual; la franja «Llega pronto» pasa a la Unidad 2.
- [ ] **Dado** «Luciérnaga», **cuando** la abro, **entonces** veo la explicación y, con «Empezar», el texto en renglones fijos con el punto rojo bajo el primer grupo (salto 2) y el tamaño de letra del perfil.
- [ ] **Dado** la lectura, **cuando** toco «Siguiente», Espacio o la flecha derecha, **entonces** el punto pasa al grupo siguiente; en el último grupo, «Terminé» lleva al mini test. «Pausa», Espacio en pausa, ocultar la pestaña y «Salir» se comportan como en el test de lectura (el tiempo no corre en pausa ni con «Salir» abierto).
- [ ] **Dado** la función pura `aprobada(resultado)`, **cuando** se calcula, **entonces** es verdadera solo si la comprensión es **mayor o igual que `NOTA_MINIMA_PCT`** (propuesta: 60) **y** la lectura es fiable. Las dos constantes están en un solo lugar.
- [ ] **Dado** el mini test respondido con 3 o más aciertos en una lectura fiable, **cuando** veo el resultado, **entonces** dice «¡Lección completada!» y en UNA transacción se guardan la sesión (con `con_guia: true`, `modo: "manual"`, `tamano_salto: 2` y `leccion_id: "u1-l1"`), sus respuestas y la lección como completada.
- [ ] **Dado** menos de 3 aciertos, o una lectura no fiable, **cuando** veo el resultado, **entonces** dice que no llegué y por qué, con «Intentar otra vez» y «Volver a la ruta»; se guardan la sesión y sus respuestas, la lección queda **en curso** con un intento más y sigue como actual en la ruta.
- [ ] **Dado** la función pura `textoDelIntento(lista, intentos)`, **cuando** se calcula, **entonces** devuelve el texto `intentos mod largo` de la lista. **Dado** un intento fallido, **cuando** toco «Intentar otra vez», **entonces** leo **otro** texto distinto del anterior (con 3 textos, se repite el primero recién en el cuarto intento).
- [ ] **Dado** dos o más intentos fallidos en la lección, **cuando** veo el resultado, **entonces** aparece además la ayuda «Lee un poco más despacio…».
- [ ] **Dado** la lección hecha, **cuando** la vuelvo a abrir y la hago con menos de 3 aciertos, **entonces** sigue hecha: el estado completado nunca se pierde.
- [ ] **Dado** el modo temporal o una falla al guardar, **cuando** termino, **entonces** veo el resultado y un aviso (`role="alert"`) sin perder lo que se ve; nada se borra.

### Historia 2: ver qué tan parejo fue mi ritmo

> Como estudiante, quiero saber si avancé con un ritmo parejo, para aprender a leer sin tirones.

- [ ] **Dado** la función pura `regularidadDelRitmo(intervalos, pesos)`, **cuando** recibe los milisegundos entre toques y el peso visual de cada grupo, **entonces** divide cada intervalo por el peso de su grupo, ignora el primero y los que incluyen una pausa, y clasifica el coeficiente de variación: **parejo** (≤ 0,35), **algo irregular** (≤ 0,6) o **irregular** (más). Con menos de 10 intervalos válidos devuelve `null` y no se muestra la línea. Los umbrales son constantes iniciales, para calibrar en el piloto.
- [ ] **Dado** el resultado de Luciérnaga, **cuando** hay regularidad, **entonces** se muestra en una línea con su frase, **debajo** de comprensión y velocidad (la velocidad nunca va sola).

### Historia 3 (técnica): un solo lector de lecciones

> Como equipo, queremos un único lector con renglones fijos y escalado de letra, para que el test, «Probar el lector» y las lecciones se comporten igual.

- [ ] **Dado** el componente nuevo `LectorGuiado` y la función de escalado compartida, **cuando** se usan en el test de lectura, en «Probar el lector» y en las lecciones, **entonces** las tres pantallas se ven y funcionan como hoy (las pruebas de navegador existentes siguen pasando sin cambiar lo que comprueban).
- [ ] **Dado** el test de lectura abierto, **cuando** cambia el ancho de la ventana (girar el teléfono), **entonces** la letra se vuelve a ajustar y ningún renglón se desborda (defecto anotado en el Bolt 018).

## 4. Contratos de datos

Sin cambios en el esquema de la base (versión 1) ni en el formato del respaldo: `estado: "en_curso"` y `intentos` ya existen.

```ts
// src/contenido/curso.ts
export type TipoLeccion =
  | "test_lectura" | "cuestionario_habitos" | "mi_meta"
  | "lectura_guiada"        // J-1.1 y J-1.4 (Bolt 022)
  | "encuentra_renglon"     // J-1.2 (Bolt 021)
  | "dedo_y_lapiz";         // J-1.3 (Bolt 021)
export type Leccion = {
  id: string;
  titulo: string;
  tipo: TipoLeccion;
  /** Solo en lectura_guiada y encuentra_renglon: ids de textos.json, en orden de intento. */
  textos?: string[];
};

// src/contenido/textos.ts
export type UsoTexto = "test" | "practica" | "capitulo";
export type TextoCurso = {
  id: string;
  titulo: string;
  parrafos: string[];
  es_test: boolean;
  uso: UsoTexto;                     // nuevo; el validador comprueba el largo según el uso
  genero: GeneroDeHistoria | null;   // nuevo; solo en "capitulo" (Bolt 022)
  preguntas: Pregunta[];
};
export type GeneroDeHistoria = "misterio" | "aventura" | "ciencia_ficcion";

// src/curso/nota.ts (funciones puras)
export const NOTA_MINIMA_PCT = 60;                 // P-08, propuesta
export const INTENTOS_PARA_AYUDA = 2;
export function aprobada(r: { comprensionPct: number; fiable: boolean }): boolean;
export function textoDelIntento(textos: string[], intentos: number): string;

// src/motor/ritmo.ts
export type Regularidad = "parejo" | "algo_irregular" | "irregular";
export function regularidadDelRitmo(intervalosMs: number[], pesos: number[]): Regularidad | null;

// src/datos/contratos.ts: guardarLectura recibe qué hacer con la lección
guardarLectura(
  perfilId: string,
  sesion: Omit<Sesion, "id" | "perfil_id">,
  respuestas: Omit<Respuesta, "id" | "sesion_id">[],
  leccion: { id: string; aprobada: boolean } | null,
): Promise<Resultado<Sesion>>;
// aprobada: true  → completada (como hoy; una completada no vuelve atrás)
// aprobada: false → si no está completada, queda "en_curso"; en ambos casos intentos + 1
```

Los textos de práctica: **3 textos originales** de 200 a 300 palabras (`uso: "practica"`), con 5 preguntas cada uno (2 literales, 2 de inferencia y 1 de idea principal), en `textos.json` y en [contenido.md](../contenido.md), sección nueva. El validador comprueba el largo según el uso: test 330 a 420, práctica 200 a 300 y capítulo 300 a 600 palabras.

## 5. Fuera de alcance

- XP, racha, celebraciones y sonidos (lote C). Aquí solo «¡Lección completada!».
- Modo automático en las lecciones (Unidad 4). La Unidad 1 es solo manual con salto 2.
- Guardar la regularidad del ritmo (no hay campo en la base; se mostrará en la evolución del perfil más adelante si hace falta).
- Un «texto más fácil» después de varios fallos: hace falta contenido graduado. Por ahora, otro texto y la ayuda.
- El repaso de la unidad y la regla del 80 % para cambiar de fase de guía (ver decisión 5).

## 6. Decisiones (aprobadas por Edson el 2026-12-31: todas las recomendadas)

1. **Nota mínima (P-08): 3 de 5 (60 %)**, igual para todas las lecciones de lectura. *(Recomendado: es el mismo borde que ya usa la regla de lectura superficial; el 80 % queda para el repaso de la unidad.)* Alternativa: 4 de 5 (80 %), más exigente desde el primer día.
2. **Intentos:** se puede repetir sin límite, siempre con otro texto, y **desde el segundo fallo aparece la ayuda**. Nunca se salta la lección. *(Recomendado.)* Alternativa: después de 3 fallos, dejar pasar igual.
3. **Lectura no fiable no aprueba:** si leíste a más de 1500 PPM, o muy rápido con poca comprensión, la lección no se completa aunque aciertes. *(Recomendado: si no, tocar «Siguiente» sin leer y adivinar alcanzaría.)*
4. **Ritmo en palabras, no en números:** «parejo / algo irregular / irregular», sin porcentaje. *(Recomendado: el número no le dice nada a un niño.)*
5. **Repaso de la Unidad 1:** se deja para después (con la gamificación o con las Unidades 2 y 3), porque el lote B ya trae 4 lecciones. *(Recomendado.)*
6. **Contenido (P-04):** escribo los 3 textos de práctica con sus preguntas y los revisas en el checkpoint 2 del lote, como en el lote A. *(Recomendado.)*

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `aprobada`, `textoDelIntento` (bordes: 59,99 / 60, fiable falso, lista de 1, intentos 0 y grandes) | unitaria | H1 |
| `regularidadDelRitmo` (parejo exacto, bordes 0,35 y 0,6, pausas, menos de 10, pesos 0) | unitaria | H2 |
| `guardarLectura` con `aprobada` falso y verdadero, con completada previa, una sola transacción, perfil inexistente | unitaria | H1 |
| Validador: `uso`, `genero`, largos por uso, ids de `Leccion.textos` que existen | unitaria | H1 |
| Ruta con la Unidad 1; flujo aprobado; flujo fallido con otro texto y ayuda al segundo fallo; teclado; pausa; «Salir»; modo temporal; respaldo con la lección en curso | E2E | H1, H2 |
| Test de lectura y «Probar el lector» sin cambios; reescalado al cambiar el ancho | E2E | H3 |

Casos borde: 320 px y 390 px, tema oscuro, sin conexión, CSP, foco y lector de pantalla, falla al guardar ([../ai-dlc.md](../ai-dlc.md), sección 7.1).

## 9. Cómo probarlo (en el checkpoint 2 del lote)

1. Con un perfil que ya terminó la Unidad 0, abre la ruta: la Unidad 1 aparece con «Luciérnaga» como actual.
2. Haz Luciérnaga respondiendo bien: debe decir «¡Lección completada!» y abrir «Encuentra tu renglón».
3. Con otro perfil, hazla respondiendo mal a propósito: debe ofrecer otro texto; al fallar dos veces, aparece la ayuda.
4. Durante la lectura, toca «Siguiente» parejo y luego a tirones, y mira cómo cambia la línea del ritmo.
5. En el test de lectura (perfil nuevo), gira el teléfono o achica la ventana mientras lees: la letra se reajusta.

---

## Resultado *(se completa al cerrar)*

- **Arnés (`npm run check:rapido`):** verde (2170 pruebas unitarias, tipos, formato y contenido). Las pruebas de navegador están escritas (`e2e/luciernaga.spec.ts` y ajustes en ruta, hábitos, perfiles y test) y se corren al cerrar el lote (D-42).
- **Desviación (historia 3), aceptada por Edson en el checkpoint 2 (2027-01-01):** el criterio decía que `LectorGuiado` se usa en el test, en «Probar el lector» y en las lecciones. Se compartió **el escalado de la letra** (`useEscalado`, en los tres) y **el punto rojo con su desplazamiento** (`usePuntoGuia`, en «Probar el lector» y las lecciones); `LectorGuiado` se usa solo en las lecciones. «Probar el lector» conserva su vista previa, el modo automático y el retroceso, y el test no tiene punto. El teclado, la pausa y «Salir» siguen escritos en cada uno; se propone unificarlos (`usePausaYSalir`) cuando se toque el lector en la Unidad 2. El defecto del test al girar el teléfono sí quedó resuelto.
- **Hallazgos del revisor:**
  - Bloqueantes corregidos: en pausa, Espacio no reanudaba la lectura; tras «Intentar otra vez» el foco se perdía (ahora vuelve al título y la página sube); la desviación de arriba quedó anotada.
  - Sugerencias aplicadas: «Necesitas 3 de 5» se calcula con la constante; «Prueba a avanzar» pasó a «Intenta avanzar»; preguntas de práctica ajustadas (la 3 de `practica-1` alineada con el texto, la inferencia de `practica-2` reemplazada por una de verdad y opciones de largo parejo para que la correcta no se note).
  - Para más adelante: un estilo común del lector en lugar de importar `LectorPrueba.module.css`; no contar en `mejor_comprension` las lecturas no fiables (lote C, junto con las mejores marcas); dar solo `{ id, aprobada }` en `guardarLectura` (hoy también acepta el id solo, que usa el test); el cuadro «¿Salir?» fuera de la lectura dice «Seguir leyendo»; si falla el guardado al aprobar, se ve «¡Lección completada!» con el aviso, aunque la ruta no avanza.
  - Interpretación de @QA: en modo temporal no se muestra el aviso de guardado (se guarda en memoria y ya hay una franja propia).
  - `u1-l2` ya trae sus textos en `curso.json` (los usa el Bolt 021).
- **Commit en la rama del lote:** ec0e068 (más a2d3373 y el del cierre del lote); en `main`: 2b75bf2 (PR #15, fusión con squash)
- **Corrección al subir el lote (2027-01-01):** en GitHub (Linux), al pasar a 320 px a media lectura, un renglón quedaba unos píxeles más ancho que la pantalla, porque el ancho de la letra no siempre es proporcional a su tamaño. `useEscalado` ahora vuelve a medir con la letra nueva ya puesta y, si un renglón se sale, la achica antes de pintar (solo achica, así no oscila). Vale para el test de lectura, «Probar el lector» y las lecciones.
- **Aprobación de Edson (lote):** 2027-01-01 (checkpoint 2; textos de práctica aprobados, P-04)
- **PR del lote:** *(enlace)*
