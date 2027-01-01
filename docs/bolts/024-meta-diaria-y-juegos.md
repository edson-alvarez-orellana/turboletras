# Bolt 024: Meta diaria y resultados de los juegos

- **UT:** UT-5 (Progreso y gamificación)
- **Fase:** 7 (Gamificación)
- **Lote:** C, gamificación (rama `lote/C-gamificacion`), segundo Bolt de cinco
- **Estado:** Cerrado (lote C publicado el 2027-01-01, PR #17)
- **Fecha de plan:** 2027-01-01
- **Cierre:** 2027-01-01

## 1. Qué se construye

La **meta diaria** que elegiste en «Mi meta» (5, 10, 15 o 20 minutos) empieza a contarse, con **+10 XP** el día que la cumples. Para contar también los minutos de «Encuentra tu renglón» y «Dedo y lápiz», que hoy no guardan nada, se guarda su resultado en una **tabla nueva, `resultados_juego`** (anticipada en [juegos-y-ejercicios.md](../juegos-y-ejercicios.md), sección 4). Es el **primer cambio de esquema** desde que hay datos reales: versión 2 de la base y versión 2 del archivo de respaldo, con pruebas de migración.

## 2. Cómo se verá funcionando

- En la ruta, junto a la racha y la XP: **🎯 3/5 min de hoy**; en escritorio, «Meta de hoy: 3 de 5 minutos» con una barra.
- Al terminar la actividad que completa la meta: **«🎯 ¡Cumpliste tu meta de hoy! +10 XP»** en el resultado. Solo una vez por día, aunque sigas leyendo.
- «Dedo y lápiz» y «Encuentra tu renglón» siguen igual por fuera, pero su resultado queda guardado (líneas, aciertos y minutos) y sale en el respaldo.
- Un respaldo viejo (versión 1) se sigue pudiendo importar.

## 3. Historias y criterios de aceptación

### Historia 1: la meta del día

> Como estudiante, quiero ver cuántos minutos llevo hoy frente a mi meta, para saber cuándo ya cumplí.

- [x] **Dado** la función pura `minutosDelDia(actividades, hoy)`, **cuando** recibe lecturas y resultados de juego, **entonces** suma solo los del **día local** `hoy` (tiempo activo de lectura, sin pausas, más la duración de los juegos) y redondea hacia abajo a minutos enteros (decisión 1).
- [x] **Dado** la función pura `metaCumplidaAhora(antes, despues, meta, yaCumplidaHoy)`, **cuando** los minutos cruzan la meta por primera vez en el día, **entonces** devuelve verdadero; si ya se había cumplido hoy (aunque después se cambie la meta), falso.
- [x] **Dado** que una actividad guardada cumple la meta, **cuando** termina la transacción, **entonces** se suman **10 XP**, `meta_cumplida_dia` queda con la fecha de hoy y el `Premio` trae `meta_cumplida_ahora: true`, todo en la misma transacción.
- [x] **Dado** la ruta, **cuando** la abro, **entonces** veo «🎯 N/M min de hoy», con texto para lectores de pantalla («3 de 5 minutos de tu meta de hoy»); al día siguiente vuelve a 0.
- [x] **Dado** una lectura **no aprobada**, **cuando** se guarda, **entonces** sus minutos **sí** cuentan para la meta (leíste de verdad) y puede cumplirla; la XP de la meta se gana igual.

### Historia 2: guardar los resultados de los juegos

> Como estudiante, quiero que mis juegos queden guardados, para que cuenten en mi meta y en mi respaldo.

- [x] **Dado** que termino «Dedo y lápiz», **cuando** escribo mis líneas y confirmo, **entonces** se guarda un `ResultadoJuego` con `juego: "dedo_y_lapiz"`, `puntaje` = líneas, `duracion_ms` = 120 000, y la lección se completa en la misma transacción (con su XP y racha del Bolt 023).
- [x] **Dado** que termino «Encuentra tu renglón», **cuando** paso la última ronda, **entonces** se guarda un `ResultadoJuego` con `puntaje` = aciertos, `total` = 8 y la duración desde la primera ronda hasta el final.
- [x] **Dado** que el guardado falla, **cuando** veo el final del juego, **entonces** aparece el mismo aviso de error de hoy y no se anuncia meta ni XP.
- [x] **Dado** el modo temporal, **cuando** juego, **entonces** el resultado se guarda en la memoria y nada en el dispositivo.

### Historia 3: la versión 2 de la base y del respaldo

- [x] **Dado** una base **versión 1** con perfiles, lecturas y progreso, **cuando** abro la app nueva, **entonces** Dexie la sube a la **versión 2** agregando `resultados_juego` vacía y **no se pierde ni cambia ningún dato** (prueba de migración con una base v1 real).
- [x] **Dado** una base de una versión **más nueva** que 2, **cuando** abro la app, **entonces** sigue saliendo la pantalla de recuperación (`version_desconocida`), sin borrar nada.
- [x] **Dado** que exporto un respaldo, **cuando** lo leo, **entonces** es `version_formato: 2` e incluye `resultados_juego` de cada perfil, y su huella de integridad los cubre.
- [x] **Dado** un respaldo **versión 1**, **cuando** lo importo, **entonces** se acepta (sin resultados de juego) y el perfil queda igual que antes; uno con `version_formato` desconocida se rechaza con el mensaje claro de hoy.
- [x] **Dado** un respaldo v2 con un `resultados_juego` mal formado (puntaje negativo, juego desconocido, perfil ajeno), **cuando** lo analizo, **entonces** se rechaza **sin escribir nada** (el archivo es una entrada no confiable).
- [x] **Dado** que borro un perfil o lo importo como copia, **cuando** termina, **entonces** sus `resultados_juego` se borran o se copian con ids nuevos, como las demás tablas.

## 4. Contratos de datos

**Esquema versión 2** (solo agrega una tabla; no transforma datos):

```ts
// src/datos/esquema.ts: this.version(2).stores({ ...v1, resultados_juego: "id, perfil_id" })

// src/datos/contratos.ts
export type JuegoGuardado = "encuentra_renglon" | "dedo_y_lapiz";
export type ResultadoJuego = {
  id: string;
  perfil_id: string;
  leccion_id: string;
  juego: JuegoGuardado;
  puntaje: number; // aciertos o líneas, entero ≥ 0
  total: number | null; // 8 rondas en «Encuentra tu renglón»; null en «Dedo y lápiz»
  duracion_ms: number;
  creado_en: string; // ISO
};
// Perfil suma: meta_cumplida_dia: string | null  (AAAA-MM-DD; null por defecto al leer perfiles viejos)
// Premio suma: meta: { minutos_hoy: number; meta_min: number; cumplida_ahora: boolean }

// RepositorioProgreso suma:
guardarJuego(
  perfilId: string,
  resultado: Omit<ResultadoJuego, "id" | "perfil_id">,
): Promise<Resultado<Premio>>; // reemplaza a completarLeccion en esos dos juegos
obtenerHoy(perfilId: string): Promise<Resultado<{ minutos_hoy: number; meta_min: number }>>;

// src/curso/meta.ts
export const XP_META = 10;
export function minutosDelDia(
  actividades: { creado_en: string; duracion_ms: number }[],
  hoy: string,
): number;
export function metaCumplidaAhora(antes: number, despues: number, meta: number, yaCumplidaHoy: boolean): boolean;

// src/respaldo/formato.ts: VERSION_FORMATO = 2; se aceptan 1 y 2 al importar.
```

## 5. Fuera de alcance

- Mostrar la evolución de los juegos (líneas de «Dedo y lápiz» a lo largo del tiempo): se decide con más juegos en el lote D.
- Recordatorios o notificaciones de la meta (no hay servidor ni permisos).
- La tabla `repasos` (unidades posteriores).

## 6. Decisiones pendientes para Edson

1. **Qué minutos cuentan.** Propuesta: solo el **tiempo leyendo y jugando** (el tiempo activo, sin pausas), no la explicación ni las preguntas: es el tiempo de práctica real. *(Recomendado.)* Con la meta de 5 minutos son unas 4 o 5 lecciones. Alternativa: contar el tiempo de la lección entera, que exige medirlo aparte.
2. **Cambio de esquema a la versión 2.** Es necesario para guardar los juegos; se prueba la migración con una base v1 y los respaldos v1 siguen entrando. Se registraría como **D-44**. *(Recomendado.)*

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `minutosDelDia` (día local, medianoche, redondeo, vacío) y `metaCumplidaAhora` (cruce, ya cumplida, meta cambiada) | unitaria | H1 |
| XP de la meta en la transacción, una vez por día; lectura fallida cuenta | unitaria (repositorio) | H1 |
| `guardarJuego` (dos juegos, lección completada, falla sin cambios, modo temporal) | unitaria (repositorio) | H2 |
| Migración v1 → v2 con datos reales; versión desconocida sigue en recuperación | unitaria | H3 |
| Respaldo v2 (exportar, huella, importar v1 y v2, rechazos, copia y borrado) | unitaria | H3 |
| Ruta con 🎯; meta cumplida con reloj fijado; juegos guardados; importar un respaldo v1 en el navegador; 320 px | E2E | H1, H2, H3 |

Casos borde: actividad justo antes y después de medianoche, meta cambiada después de cumplirla, duración 0 (hábitos y «Mi meta» no suman minutos), base v1 abierta en otra pestaña durante la subida de versión (Dexie avisa: la pestaña vieja se cierra con el aviso actual).

## 9. Cómo probarlo (en el checkpoint 2 del lote)

1. Antes de instalar el lote, exporta un respaldo con la versión publicada (v1).
2. Abre la versión nueva: tu progreso sigue igual. Arriba ves 🎯 0/5.
3. Haz «Dedo y lápiz» y «Encuentra tu renglón»: los minutos suben.
4. Lee hasta pasar los 5 minutos: «¡Cumpliste tu meta de hoy! +10 XP». Lee otra vez: ya no se repite.
5. Importa el respaldo v1 del paso 1 como copia: entra sin problemas.

---

## Resultado *(se completa al cerrar)*

- **Verificación rápida (`npm run check:rapido`):** en verde. Al cerrar el lote, `npm run check` en verde (655 E2E y 2781 unitarias, 2027-01-01).
- **Versiones del esquema:** 1 (publicada hasta el lote B, diciembre de 2026) y **2** (este Bolt, enero de 2027), que solo agrega `resultados_juego`. Archivo de respaldo: formato 1 y **2**; el 1 se sigue importando. **Excepción a la skill `esquema-datos-local`:** la versión 2 no tiene `upgrade` que rellene `meta_cumplida_dia` en las filas viejas; el valor por defecto (`null`) se pone al leer, como dice el contrato, para que la subida no toque ninguna fila.
- **Hallazgos del revisor:** dos bloqueantes, corregidos: (1) una lectura no aprobada que cumplía la meta decía a la vez «No sumaste XP» y «+10 XP»; ahora solo se anuncia la meta; (2) «Encuentra tu renglón» contaba las pausas y el tiempo en segundo plano como minutos de la meta; ahora guarda el tiempo activo de la partida (como «Dedo y lápiz»). Sugerencias aplicadas: tope de un día para `duracion_ms` en el respaldo; [juegos-y-ejercicios.md](../juegos-y-ejercicios.md) al día. Para el lote D: con «No llevé la cuenta» se guarda 0 líneas, que no se distingue de «escribí 0» (importa para mostrar la evolución); leer solo las actividades del día cuando haya muchas; el 🎯 no cambia solo si la ruta queda abierta a medianoche.
- **Commit en la rama del lote:** `bc50a34` en `lote/C-gamificacion` (fusionada con squash en `main`, PR #17)
- **Aprobación de Edson (lote):** 2027-01-01 (checkpoint 2: «se siente como un juego»)
- **PR del lote:** [#17](https://github.com/edson-alvarez-orellana/turboletras/pull/17)
