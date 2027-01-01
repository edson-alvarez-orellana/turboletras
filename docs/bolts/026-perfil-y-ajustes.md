# Bolt 026: Perfil con evolución y Ajustes

- **UT:** UT-5 (Progreso y gamificación)
- **Fase:** 7 (Gamificación)
- **Lote:** C, gamificación (rama `lote/C-gamificacion`), cuarto Bolt de cinco
- **Estado:** Cerrado (lote C publicado el 2027-01-01, PR #17)
- **Fecha de plan:** 2027-01-01
- **Cierre:** 2027-01-01

## 1. Qué se construye

La pestaña **Perfil** completa, como en la maqueta aprobada (Bolt 005): racha, racha máxima, XP, la meta de hoy y **tu evolución** en barras de **PPM efectiva** con la comprensión de cada lectura. Y la pantalla **⚙ Ajustes**, que reúne en un solo lugar el tema, el tamaño de letra, el género, la meta diaria, el recordatorio de respaldo, la privacidad, el respaldo y borrar el perfil. El **tema claro u oscuro** elegido empieza a aplicarse (hoy la app solo sigue al sistema).

## 2. Cómo se verá funcionando

- **Perfil:** tu avatar y apodo; tres cifras: **🔥 7 días de racha · 🏆 12 racha máxima · ⭐ 240 XP**; «Meta de hoy: 3 de 5 minutos» con su barra; **«Tu evolución»** con tus últimas 8 lecturas fiables (la primera puede ser tu punto de partida, marcada así). Sobre cada barra, la PPM efectiva; debajo, la comprensión («80 %»). Un desplegable «Ver los datos en una tabla» con fecha, comprensión y PPM efectiva. Sin lecturas: «Aún no hay lecturas. Empieza con tu próxima lección y aquí verás cómo avanzas.»
- Botones: **⚙ Ajustes**, **Probar el lector**, **Respaldo** y **Cambiar de perfil** (los de hoy siguen).
- **Ajustes** (con «← Perfil» arriba): *Apariencia* (Tema: Automático / Claro / Oscuro; Tamaño de letra), *Lectura* (Género; Meta diaria), *Respaldo* (recordatorio sí o no; ir a Respaldo), *Privacidad* («Todo se guarda solo en este dispositivo. No se envía nada a ningún lado.») y, al final, **Borrar este perfil** (el borrado en dos pasos que ya existe).
- Cada cambio se guarda al tocarlo y se ve al instante, con un aviso breve «Guardado».

## 3. Historias y criterios de aceptación

### Historia 1: ver mi evolución

> Como estudiante, quiero ver cómo mejora mi lectura, para saber que el esfuerzo sirve.

- [x] **Dado** la función pura `puntosDeEvolucion(sesiones, n)`, **cuando** recibe las lecturas de un perfil, **entonces** devuelve las **últimas n (8)** **fiables y no automáticas**, en orden de fecha, cada una con fecha local, PPM efectiva redondeada y comprensión, marcando la del punto de partida.
- [x] **Dado** que abro Perfil, **cuando** tengo lecturas, **entonces** veo una barra por lectura con la altura proporcional a la PPM efectiva y su comprensión debajo; la velocidad **nunca** aparece sin la comprensión (no se muestra la PPM bruta).
- [x] **Dado** un lector de pantalla, **cuando** llega al gráfico, **entonces** lo anuncia («Gráfico de barras con tus últimas 8 lecturas… Los datos están en la tabla») y la tabla tiene encabezados de columna.
- [x] **Dado** un perfil sin lecturas fiables, **cuando** abro Perfil, **entonces** veo el mensaje amable, sin «NaN», ceros raros ni un gráfico vacío.
- [x] **Dado** Perfil, **cuando** lo miro, **entonces** la racha (visible, Bolt 023), la racha máxima, la XP y la meta de hoy coinciden con las de la ruta.

### Historia 2: ajustar la app a mi gusto

> Como estudiante, quiero cambiar el tema, la letra y mi meta en un solo lugar.

- [x] **Dado** que estoy en Perfil, **cuando** toco **⚙ Ajustes**, **entonces** abro `/ajustes`; «← Perfil» vuelve; sin perfil activo, `/ajustes` lleva a la entrada.
- [x] **Dado** el tema, **cuando** elijo **Oscuro** o **Claro**, **entonces** toda la app cambia al instante y se mantiene al recargar y al cambiar de perfil a otro con su propio tema; **Automático** sigue al sistema (como hoy). El tema es de cada perfil.
- [x] **Dado** que cambio tamaño de letra, género o meta diaria en Ajustes, **cuando** abro «Mi meta» o una lección, **entonces** veo el mismo valor (Ajustes y «Mi meta» guardan los mismos campos).
- [x] **Dado** el recordatorio de respaldo, **cuando** lo apago, **entonces** el aviso de respaldo de la ruta deja de aparecer; al encenderlo vuelve según la regla de los 14 días.
- [x] **Dado** que un guardado falla, **cuando** toco un ajuste, **entonces** el control vuelve a su valor anterior y aparece «No se pudo guardar. Intenta de nuevo.».
- [x] **Dado** 320 px, tableta y escritorio en los dos temas, **cuando** abro Ajustes, **entonces** los grupos de botones no se desbordan, todos los controles miden 44 px o más y se usan con teclado.

## 4. Contratos de datos

Sin cambios en el esquema: `tema`, `tamano_letra`, `genero_preferido`, `meta_diaria_min` y `recordatorio_respaldo` ya existen en el perfil.

```ts
// src/curso/evolucion.ts
export const LECTURAS_EN_EVOLUCION = 8;
export type PuntoEvolucion = {
  sesion_id: string;
  dia: string; // AAAA-MM-DD local
  ppm_efectiva: number; // redondeada
  comprension_pct: number;
  es_punto_de_partida: boolean;
};
export function puntosDeEvolucion(sesiones: Sesion[], n?: number): PuntoEvolucion[];

// RepositorioProgreso suma (solo lectura):
obtenerLecturas(perfilId: string): Promise<Resultado<Sesion[]>>;

// src/app/tema.ts
export function aplicarTema(tema: "auto" | "claro" | "oscuro"): void; // pone data-tema en <html>
```

## 5. Fuera de alcance

- El interruptor de **sonidos** (llega con los sonidos en el Bolt 027).
- El aviso de privacidad formal (P-03, fase 9): aquí solo la frase corta.
- Evolución de los juegos y comparaciones por semana.
- Editar el apodo o el avatar.

## 6. Decisiones pendientes para Edson

1. **Qué lecturas entran en la evolución.** Propuesta: las últimas **8 fiables y no automáticas**, incluidos el punto de partida y las prácticas, como en la maqueta. *(Recomendado.)* Alternativa: solo las de lecciones aprobadas.
2. **«Mi meta» y Ajustes.** Propuesta: «Mi meta» sigue siendo la lección de la Unidad 0 y Ajustes permite cambiar lo mismo después, sin repetir la lección. *(Recomendado.)*

## 7. Dependencias nuevas

Ninguna. El gráfico se dibuja con HTML y CSS, sin librería.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `puntosDeEvolucion` (orden, n, no fiables y automáticas fuera, punto de partida, redondeo, vacío) | unitaria | H1 |
| `aplicarTema` y el tema por perfil | unitaria | H2 |
| Perfil con datos sembrados: barras, comprensión debajo, tabla, mensaje vacío, cifras iguales a la ruta | E2E | H1 |
| Ajustes: navegación, tema al instante y tras recargar, letra y meta compartidas con «Mi meta», recordatorio, falla al guardar | E2E | H2 |
| 320 px, tableta y escritorio; tema claro y oscuro con contraste AA; teclado | E2E | H1, H2 |

## 9. Cómo probarlo (en el checkpoint 2 del lote)

1. Abre **Perfil**: mira tu racha, tu XP y tus últimas lecturas en barras, con la comprensión debajo.
2. Toca **⚙ Ajustes** y elige **Oscuro**: toda la app cambia. Recarga: sigue oscura.
3. Cambia la meta a 10 minutos: la ruta muestra «/10».
4. Apaga el recordatorio de respaldo.

---

## Resultado *(se completa al cerrar)*

- **Arnés:** `npm run check` del lote en verde (655 E2E y 2781 unitarias, 2027-01-01); al terminar el Bolt, `npm run check:rapido` en verde (2716 pruebas unitarias). Las E2E (`e2e/perfil-y-ajustes.spec.ts` y los ajustes a `borrar-perfil`, `ruta`, `perfiles-diseno` y `medallas-y-logros`) se corren al cerrar el lote.
- **Qué se hizo además del plan:**
  - **El aviso de respaldo de la ruta** no existía y el criterio 4 de la historia 2 lo supone. Se construyó con la regla de `plan-tecnico.md` 5.4, en la función pura `debeRecordarRespaldo` (`src/respaldo/recordatorio.ts`, con sus pruebas). «Más tarde» lo esconde hasta la próxima vez que se abre la app.
  - **«Borrar este perfil»** pasó de Perfil al final de Ajustes, como en la maqueta.
  - **`puntoDePartida`** se movió a `src/curso/evolucion.ts`: lo comparten `obtenerPuntoDePartida`, las medallas y la evolución.
- **Hallazgos del revisor:** sin bloqueantes. Sugerencias aplicadas:
  - botones de los grupos más angostos a menos de 360 px, para que «Automático» quepa a 320 px;
  - al fallar un guardado, el control vuelve al último valor guardado (antes podía quedar mal con dos toques seguidos);
  - marca ⚑ del punto de partida en el gráfico;
  - «No se pudo cargar tu evolución» si leer falla, en vez de «Aún no hay lecturas»;
  - «Guardado» se borra a los 4 segundos;
  - Respaldo y Privacidad en tarjetas separadas;
  - el aviso solo cuenta las sesiones cuando nunca hubo respaldo.
- **Queda anotado:** al recargar con el tema Oscuro (y el sistema en claro), la app se ve un instante en claro hasta que se abre el perfil.
- **Commit en la rama del lote:** `ad591eb` en `lote/C-gamificacion` (fusionada con squash en `main`, PR #17)
- **Aprobación de Edson (lote):** 2027-01-01 (checkpoint 2: «se siente como un juego»)
- **PR del lote:** [#17](https://github.com/edson-alvarez-orellana/turboletras/pull/17)
