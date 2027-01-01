# Bolt 023: XP y racha

- **UT:** UT-5 (Progreso y gamificación)
- **Fase:** 7 (Gamificación)
- **Lote:** C, gamificación (rama `lote/C-gamificacion`), primer Bolt de cinco
- **Estado:** Cerrado (lote C publicado el 2027-01-01, PR #17)
- **Fecha de plan:** 2027-01-01
- **Cierre:** 2027-01-01

## 1. Qué se construye

Los dos primeros números del juego: la **XP** (puntos de experiencia) y la **racha** de días seguidos leyendo, con su **día de gracia** por semana. Se calculan con funciones puras y se guardan en la misma transacción que la lectura o la lección, como pide [plan-tecnico.md](../plan-tecnico.md), secciones 6.4 y 6.5. La ruta los muestra arriba y cada resultado dice cuánto ganaste.

## 2. Cómo se verá funcionando

- Arriba de la ruta, como en la maqueta aprobada: **🔥 7 días de racha** y **⭐ 240 XP**, en todos los tamaños (la columna derecha de escritorio de la maqueta queda para cuando haya más que mostrar).
- Al aprobar una lectura: una franja bajo el resultado con **«+15 XP»** y, si es la primera actividad del día, **«🔥 Racha: 8 días»**. Si la racha se salvó con el día de gracia: «Usaste tu día de gracia de esta semana: tu racha sigue».
- Al no llegar a la nota mínima: no se gana XP, **nunca se resta**, y la racha del día igual cuenta (el esfuerzo cuenta).
- Si ayer y anteayer no leíste y ya usaste la gracia de esa semana, la ruta muestra **🔥 0** hasta que vuelvas a leer.

## 3. Historias y criterios de aceptación

### Historia 1: ganar XP al aprender

> Como estudiante, quiero ganar puntos cuando termino una lección, para sentir que avanzo.

- [x] **Dado** la función pura `xpDeActividad`, **cuando** recibe una lectura con mini test aprobada, **entonces** da **10 XP**, **+5** si la comprensión es de 80 % o más y **+5 más** si es 100 % (3/5 → 10, 4/5 → 15, 5/5 → 20).
- [x] **Dado** una lectura con mini test que **no** llegó a la nota mínima, **cuando** se calcula, **entonces** da **0 XP** (nunca un número negativo).
- [x] **Dado** una lección sin mini test (test de lectura, hábitos, «Mi meta», «Encuentra tu renglón», «Dedo y lápiz»), **cuando** se completa **la primera vez**, **entonces** da **10 XP**; al repetirla ya completada da **0 XP** (decisión 1).
- [x] **Dado** una lectura con mini test de una lección ya completada (práctica), **cuando** se aprueba, **entonces** vuelve a dar su XP (decisión 1).
- [x] **Dado** que guardo una lectura o completo una lección, **cuando** la transacción termina, **entonces** `xp_total` del perfil sube en lo ganado **en la misma transacción**; si algo falla no cambia nada (ni la lectura ni la XP).

### Historia 2: la racha con día de gracia

> Como estudiante, quiero ver cuántos días seguidos llevo leyendo y no perderlos por una sola falta, para mantener el hábito sin presión.

- [x] **Dado** la función pura `actualizarRacha(estado, hoy)`, **cuando** la última actividad fue **hoy**, **entonces** la racha no cambia; si fue **ayer**, sube en 1; si fue hace más de 2 días (o nunca), vuelve a **1**.
- [x] **Dado** que la última actividad fue **anteayer** (faltó un solo día) y la gracia de la **semana ISO del día faltado** no está usada, **cuando** se actualiza, **entonces** la racha sube en 1, `gracia_usada_semana` queda con esa semana y se informa `usoGracia: true`; si esa gracia ya estaba usada, vuelve a 1.
- [x] **Dado** cualquier racha, **cuando** se actualiza, **entonces** `racha_maxima` es siempre el mayor valor alcanzado.
- [x] **Dado** cambios de día, de semana, de mes y de año (31 dic → 1 ene, semana 52/53 → 1), **cuando** se calcula, **entonces** el resultado es correcto; los días son locales del dispositivo (`diaLocal`, como en el lote A).
- [x] **Dado** la función pura `rachaVisible(estado, hoy)`, **cuando** la racha ya no se puede salvar hoy, **entonces** devuelve 0; si todavía se salva leyendo hoy (ayer, o anteayer con gracia libre), devuelve la racha guardada.
- [x] **Dado** que guardo una lectura (aprobada o no) o completo una lección, **cuando** es la primera actividad del día, **entonces** la racha se actualiza en la misma transacción (decisión 2).

### Historia 3: verlo en la ruta y en los resultados

- [x] **Dado** que entro a la ruta, **cuando** la miro, **entonces** veo 🔥 racha visible y ⭐ XP total, con texto para lectores de pantalla («7 días de racha», «240 XP»), también a 320 px sin desbordes.
- [x] **Dado** que termino una lección o una lectura, **cuando** veo el resultado, **entonces** aparece lo ganado («+15 XP», o «No sumaste XP esta vez: la próxima sí» si no llegué) y la racha si subió; la velocidad sigue sin mostrarse sin la comprensión.
- [x] **Dado** que guardar falla, **cuando** veo el resultado, **entonces** no se anuncia XP ni racha (no se celebra lo que no quedó guardado).
- [x] **Dado** el modo temporal, **cuando** gano XP, **entonces** funciona igual en la memoria y no se escribe nada en el dispositivo.

### Arreglo que entra aquí

- [x] **Dado** una lectura **no fiable**, **cuando** se guarda, **entonces** no cuenta para `mejor_comprension` (pendiente del revisor del lote B).

## 4. Contratos de datos

El esquema **no cambia** (los campos `xp_total`, `racha_actual`, `racha_maxima`, `ultima_actividad` y `gracia_usada_semana` ya existen).

```ts
// src/curso/xp.ts
export type Actividad =
  | { tipo: "lectura"; aprobada: boolean; comprensionPct: number }
  | { tipo: "sin_texto"; primeraVez: boolean };
export const XP_LECCION = 10;
export const XP_COMPRENSION_80 = 5;
export const XP_COMPRENSION_100 = 5;
export function xpDeActividad(a: Actividad): number;

// src/curso/racha.ts
export type EstadoRacha = {
  racha_actual: number;
  racha_maxima: number;
  ultima_actividad: string | null; // AAAA-MM-DD local
  gracia_usada_semana: string | null; // "2027-W01"
};
export function semanaIso(dia: string): string;
export function actualizarRacha(
  e: EstadoRacha,
  hoy: string,
): EstadoRacha & { subio: boolean; usoGracia: boolean };
export function rachaVisible(e: EstadoRacha, hoy: string): number;

// src/datos/contratos.ts
/** Lo que ganó una actividad guardada, para la pantalla de resultados. Los Bolts 024 y 025 suman campos. */
export type Premio = {
  xp_ganado: number;
  xp_total: number;
  racha_actual: number;
  racha_subio: boolean;
  uso_gracia: boolean;
};
// guardarLectura(...) pasa a devolver Resultado<{ sesion: Sesion; premio: Premio }>
// completarLeccion(...) pasa a devolver Resultado<Premio>
```

## 5. Fuera de alcance

- Meta diaria y su XP (Bolt 024), medallas (Bolt 025), perfil con evolución (Bolt 026), animaciones y sonidos (Bolt 027).
- XP del «Reto sin guía» (+10): llega con las unidades que lo tengan.
- Recalcular XP o racha con el historial de antes de este lote (decisión 3).
- Cualquier pérdida: no hay vidas, corazones ni XP negativa.

## 6. Decisiones pendientes para Edson

1. **XP al repetir.** Propuesta: las lecturas con mini test dan XP **cada vez que apruebas** (es práctica real); las lecciones sin mini test, **solo la primera vez** (si no, «Mi meta» repetida daría XP gratis). *(Recomendado.)* Alternativa: XP solo la primera vez en todas.
2. **Qué cuenta para la racha.** Propuesta: **cualquier lectura guardada o lección terminada**, aunque no llegues a la nota mínima: el esfuerzo del día cuenta. *(Recomendado.)* Alternativa: solo lo aprobado.
3. **Perfiles que ya tienen progreso.** Propuesta: XP y racha **empiezan en 0** al publicar el lote (todavía no hay piloto; es lo más simple y honesto). *(Recomendado.)* Alternativa: dar 10 XP por cada lección ya completada.

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `xpDeActividad` (3/5, 4/5, 5/5, fallo, sin texto primera vez y repetida) | unitaria | H1 |
| `actualizarRacha`, `semanaIso`, `rachaVisible` (mismo día, ayer, anteayer con y sin gracia, 3+ días, fin de mes, fin de año, semana 53, racha máxima) | unitaria | H2 |
| XP y racha en la transacción de `guardarLectura` y `completarLeccion`; falla a mitad sin cambios; modo temporal | unitaria (repositorio) | H1, H2, H3 |
| `mejor_comprension` sin lecturas no fiables | unitaria | Arreglo |
| Ruta con 🔥 y ⭐; «+15 XP» tras aprobar; «No sumaste XP» tras fallar; sin anuncio si guardar falla; 320 px; tema oscuro; reloj fijado en días seguidos y con un día de gracia | E2E | H3 |

Casos borde: fechas en el cambio de año, perfil sin actividad previa (`null`), dos pestañas guardando el mismo día, reloj del dispositivo que retrocede (no baja la racha ni da negativos).

## 9. Cómo probarlo (en el checkpoint 2 del lote)

1. Entra con tu perfil: arriba de la ruta ves 🔥 y ⭐ (empiezan en 0).
2. Haz «Luciérnaga» y saca 4 de 5: el resultado dice «+15 XP» y «🔥 Racha: 1 día». En la ruta, ⭐ 15.
3. Vuelve a hacerla y falla a propósito: «No sumaste XP esta vez», la XP no baja.
4. Repite «Mi meta»: ya no suma XP.

---

## Resultado *(se completa al cerrar)*

- **Verificación rápida (`npm run check:rapido`):** en verde, 2414 pruebas unitarias. Al cerrar el lote, `npm run check` en verde (655 E2E y 2781 unitarias, 2027-01-01).
- **Hallazgos del revisor:** un bloqueante, corregido: «Dedo y lápiz» y «Encuentra tu renglón» no mostraban lo ganado; ahora muestran la franja. Sugerencias aplicadas: una racha en 0 (perfil de antes del lote) empieza en 1 **sin gastar la gracia**; los contadores de la ruta empiezan vacíos y leen el perfil fresco (sin parpadeo del valor viejo); [plan-tecnico.md](../plan-tecnico.md), 6.5, al día; la columna derecha de escritorio queda fuera. Queda como interpretación del criterio: «Detective de hábitos» y «Mi meta» no tienen pantalla de resultado, así que lo ganado se ve en el contador ⭐ de la ruta.
- **Commit en la rama del lote:** `a4da822` en `lote/C-gamificacion` (fusionada con squash en `main`, PR #17)
- **Aprobación de Edson (lote):** 2027-01-01 (checkpoint 2: «se siente como un juego»)
- **PR del lote:** [#17](https://github.com/edson-alvarez-orellana/turboletras/pull/17)
