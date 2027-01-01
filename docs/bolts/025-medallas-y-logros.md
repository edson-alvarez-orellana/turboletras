# Bolt 025: Medallas y Logros

- **UT:** UT-5 (Progreso y gamificación)
- **Fase:** 7 (Gamificación)
- **Lote:** C, gamificación (rama `lote/C-gamificacion`), tercer Bolt de cinco
- **Estado:** Cerrado (lote C publicado el 2027-01-01, PR #17)
- **Fecha de plan:** 2027-01-01
- **Cierre:** 2027-01-01

## 1. Qué se construye

Las **8 medallas** de [plan-tecnico.md](../plan-tecnico.md), sección 6.6, con la condición real de cada una (funciones puras), guardadas en `medallas_perfil` en la misma transacción que la actividad que las gana. Y la pestaña **🏅 Logros**, tal como quedó en la maqueta aprobada (Bolt 005): las ganadas con color y fecha, las demás en gris con cómo conseguirlas.

## 2. Cómo se verá funcionando

- La barra de abajo pasa a tener **Ruta · Logros · Perfil** (en escritorio, el menú lateral).
- **Logros:** «3 de 8 medallas» y la colección en dos columnas. Ganada: icono a color, nombre y «✓ Ganada el 1 ene». Sin ganar: en gris, con la condición («Lee 3 días seguidos.») y «Aún no».
- Al ganar una medalla, el resultado dice **«🏅 Nueva medalla: Comprensión perfecta»** (la celebración animada llega en el Bolt 027).

| Medalla | Se gana cuando |
|---|---|
| 📖 Primera lectura | Guardas tu primera lectura (el test de lectura cuenta) |
| ⚡ Rápido y claro | Una lectura fiable, no automática, a **300 PPM o más con 80 % de comprensión o más** |
| 🔥 Racha de 3 días | Tu **racha máxima** llega a 3 |
| 🌋 Racha de 7 días | Tu racha máxima llega a 7 |
| 🧭 Leí sin ayuda | Terminas una lectura **sin el punto rojo** fuera de los tests (decisión 1) |
| 🎯 Comprensión perfecta | 5 de 5 en una lectura fiable |
| 🏁 Unidad completada | Completas todas las lecciones de una unidad (la Unidad 0 cuenta) |
| 📈 Mejora del 20 % | Una lectura fiable de una lección supera en un 20 % la PPM efectiva de tu punto de partida |

## 3. Historias y criterios de aceptación

### Historia 1: ganar medallas

> Como estudiante, quiero ganar medallas por mis logros, para tener metas pequeñas que me motiven.

- [x] **Dado** la función pura `medallasGanadas(datos, curso)`, **cuando** recibe las lecturas, el progreso, la racha máxima y el punto de partida, **entonces** devuelve exactamente las medallas cuya condición se cumple según la tabla (cada una con su prueba de «justo en el límite» y «justo debajo»).
- [x] **Dado** una lectura **no fiable** o en **modo automático**, **cuando** se evalúan las medallas, **entonces** no cuenta para «Rápido y claro», «Comprensión perfecta» ni «Mejora del 20 %» (en automático el PPM no es una medición).
- [x] **Dado** un perfil **sin punto de partida**, **cuando** se evalúa «Mejora del 20 %», **entonces** no se gana (sin dividir por cero).
- [x] **Dado** que una actividad guardada gana una o más medallas, **cuando** termina la transacción, **entonces** quedan en `medallas_perfil` con `obtenida_en`, el `Premio` trae sus ids en `medallas_nuevas`, y una medalla ya ganada **nunca se repite ni se pierde**.
- [x] **Dado** un perfil con progreso de antes de este lote, **cuando** abro la ruta o Logros, **entonces** `revisarMedallas` le da **sin celebración** las que ya cumple por su historial (decisión 2).
- [x] **Dado** que guardar falla, **cuando** veo el resultado, **entonces** no se anuncia ninguna medalla.

### Historia 2: la pestaña Logros

> Como estudiante, quiero ver todas las medallas y cómo conseguir las que me faltan.

- [x] **Dado** que estoy en la ruta o en Perfil, **cuando** toco **Logros** (abajo o en el menú lateral), **entonces** veo «N de 8 medallas» y las 8, en el orden de la tabla; la pestaña activa queda marcada (`aria-current`).
- [x] **Dado** una medalla ganada, **cuando** la veo, **entonces** tiene su color, su nombre y «Ganada el D mmm» en fecha local; una no ganada está en gris con su condición y «Aún no», con contraste AA en los dos temas.
- [x] **Dado** un lector de pantalla, **cuando** recorre la lista, **entonces** cada medalla se lee como «Racha de 3 días, ganada el 2 de enero» o «Leí sin ayuda, aún no: termina una lectura sin el punto rojo»; los iconos son decorativos.
- [x] **Dado** 320 px, 390 px, tableta y escritorio, **cuando** abro Logros, **entonces** no hay scroll horizontal y las tarjetas no se desbordan.
- [x] **Dado** «Rápido y claro», **cuando** leo su condición, **entonces** la velocidad aparece junto con la comprensión (nunca sola).

## 4. Contratos de datos

El esquema no cambia: `medallas_perfil` (clave `perfil_id` + `medalla_id`, con `obtenida_en`) existe desde la versión 1 y ya está en el respaldo.

```ts
// src/contenido/medallas.ts (catálogo fijo)
export type MedallaId =
  | "primera-lectura" | "rapido-y-claro" | "racha-3" | "racha-7"
  | "lei-sin-ayuda" | "comprension-perfecta" | "unidad-completada" | "mejora-20";
export type Medalla = { id: MedallaId; icono: string; nombre: string; condicion: string };
export const MEDALLAS: readonly Medalla[]; // en el orden de la tabla

// src/curso/medallas.ts
export const PPM_RAPIDO = 300;
export const MEJORA_PCT = 20;
export type DatosMedallas = {
  sesiones: Sesion[];
  progreso: ProgresoLeccion[];
  racha_maxima: number;
  puntoDePartida: Sesion | null;
};
export function medallasGanadas(d: DatosMedallas, curso: Curso): MedallaId[];

// RepositorioProgreso suma:
obtenerMedallas(perfilId: string): Promise<Resultado<{ medalla_id: MedallaId; obtenida_en: string }[]>>;
revisarMedallas(perfilId: string): Promise<Resultado<MedallaId[]>>; // da las que falten, sin celebrar
// Premio suma: medallas_nuevas: MedallaId[]
```

## 5. Fuera de alcance

- La animación y el sonido al ganar (Bolt 027).
- Medallas de los juegos de unidades posteriores («Sin marcha atrás», «Ojo de águila»…): llegan con esos juegos.
- Compartir medallas fuera de la app.

## 6. Decisiones pendientes para Edson

1. **«Leí sin ayuda».** Hoy las únicas lecturas sin punto rojo son los tests, que miden y no premian. Propuesta: **los tests no cuentan**, así que la medalla queda en gris («termina una lectura sin el punto rojo») hasta que lleguen las lecciones sin guía. *(Recomendado.)* Alternativa: que cuente el test de lectura, y todos la ganan el primer día.
2. **Medallas por el historial.** Propuesta: quien ya tiene progreso recibe **sin celebración** las medallas que ya cumple («Unidad completada», «Primera lectura»…) al abrir la ruta. *(Recomendado.)* Alternativa: solo se ganan con actividades nuevas.

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `medallasGanadas`: cada medalla en su límite y debajo; no fiable y automático; sin punto de partida; unidad con una lección pendiente | unitaria | H1 |
| Medallas en la transacción; sin repetir; `revisarMedallas` idempotente; modo temporal; falla sin cambios | unitaria (repositorio) | H1 |
| Pestaña Logros (navegación, `aria-current`, ganada y no ganada, fechas locales, nombres accesibles) | E2E | H2 |
| «Nueva medalla» tras 5/5; perfil sembrado con la Unidad 0 ve «Unidad completada» sin celebración; 320 px, tableta y escritorio; tema oscuro con contraste | E2E | H1, H2 |

## 9. Cómo probarlo (en el checkpoint 2 del lote)

1. Entra con tu perfil (ya terminaste la Unidad 0 y la 1): en **Logros** ya tienes «Primera lectura» y «Unidad completada», sin celebración.
2. Haz una lectura y saca 5 de 5: el resultado dice «🏅 Nueva medalla: Comprensión perfecta» y aparece a color en Logros con la fecha de hoy.
3. Mira una medalla en gris: dice cómo conseguirla.

---

## Resultado *(se completa al cerrar)*

- **Verificación rápida (`npm run check:rapido`):** en verde. Al cerrar el lote, `npm run check` en verde (655 E2E y 2781 unitarias, 2027-01-01).
- **Hallazgos del revisor:** un bloqueante, corregido: «Mejora del 20 %» tomaba como base el test más reciente de cualquier tipo; con el test final de la Unidad 8 habría usado una base equivocada para siempre (una medalla no se pierde). Ahora una sola función elige el punto de partida (el test inicial) para `obtenerPuntoDePartida` y para las medallas. Sugerencias aplicadas: el punto de partida debe ser fiable; el nombre, la condición y el estado de cada medalla quedan a la vista de los lectores de pantalla (algunos ignoran el `aria-label` de un elemento no interactivo; conviene probarlo con un lector real en el checkpoint 2); [plan-tecnico.md](../plan-tecnico.md), 6.6, aclara que las medallas del historial llevan la fecha del día en que se dan. Queda anotado: `revisarMedallas` relee las sesiones en cada visita a la ruta (sin impacto con pocos usuarios).
- **Commit en la rama del lote:** `edafd9c` en `lote/C-gamificacion` (fusionada con squash en `main`, PR #17)
- **Aprobación de Edson (lote):** 2027-01-01 (checkpoint 2: «se siente como un juego»)
- **PR del lote:** [#17](https://github.com/edson-alvarez-orellana/turboletras/pull/17)
