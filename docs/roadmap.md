# Roadmap por fases

> Hoja de ruta del proyecto, **progresiva**: cada fase termina en un entregable que Edson puede ver o probar. Estado: **v2, propuesta** (2026-12-11). Sustituye a la tabla de la sección 11 de [plan-tecnico.md](plan-tecnico.md). Cada fase se divide en Bolts con sus dos checkpoints ([ai-dlc.md](ai-dlc.md)).

## 1. Idea central

1. **Primero se decide cómo se ve y se siente** (fases 1 y 2): nombre, colores, mascota y pantallas, con una maqueta navegable que se abre en el celular. No se escribe código de producción hasta que Edson apruebe el diseño.
2. **Después se construye de afuera hacia adentro** (fases 3 a 6): primero el link que abre la página de entrada y la creación de perfiles, luego el lector y el curso.
3. **Al final, lo que hace "juego" y lo que se pule** (fases 7 a 9): gamificación, unidades 2 y 3, accesibilidad y piloto.

## 2. Resumen

| Fase | Nombre | Entregable (lo que Edson ve) | UT |
|---|---|---|---|
| 0 | Decisiones | Documentación y decisiones cerradas | — |
| 1 | **Identidad y guía de estilo** | Tablero de identidad: nombre, colores, tipografía, mascota y botones | UT-0 |
| 2 | **Maqueta navegable responsive** | Maqueta clicable de todas las pantallas, incluida la de crear perfil | UT-0 |
| 3 | **Base del proyecto y página de entrada** | **El link real** abre la bienvenida y la pantalla de crear perfil (solo visual), instalable | UT-1 |
| 4 | **Perfiles, datos y respaldo** | Crear, elegir y borrar perfiles que se conservan; exportar e importar el progreso | UT-3 |
| 5 | **Motor del lector** | El lector real con el punto rojo, con un texto de prueba | UT-2 |
| 6 | **Unidades 0 y 1** | Punto de partida y guía visual completos: ruta, lecciones, mini test y resultados | UT-4 |
| 7 | **Gamificación** | XP, racha, meta diaria, medallas y mascota animada | UT-5 |
| 8 | **Unidades 2 y 3** | Regresiones y campo visual con sus juegos | UT-6 |
| 9 | **Pulido y piloto** | Accesibilidad, privacidad, pruebas en equipos reales y piloto cerrado | UT-7 |
| 10 | **Versiones posteriores** | Unidades 4 a 8 y reto final; opcional: app empaquetada | — |

**Cambios frente a la hoja de ruta anterior:** se añaden las fases 1 y 2 (diseño), la base del proyecto (antes fase 1) pasa a la fase 3 y trae ya la página de entrada visible, y los perfiles (antes fase 3) pasan a la fase 4, **antes** del motor del lector (antes fase 2), para que se pueda crear un usuario cuanto antes.

---

## 3. Detalle por fase

### Fase 1. Identidad y guía de estilo (UT-0)

**Entregable:** una página de muestra (HTML estático) con las **opciones de identidad** a comparar: 2 o 3 propuestas de nombre con logotipo provisional, paleta, tipografía, botones, tarjetas y el zorro en varias poses.

**Estado:** **Hecha** (2026-12-12). Bolt [001](bolts/001-identidad.md) cerrado. Decidido (D-37): paleta C (violeta), zorro **Safy**, lema "Lee mejor, jugando.". Nombre de trabajo: TurboLetras (provisional, D-36). Tablero en `docs/diseno/identidad/index.html`.
**Cómo se prueba:** abre la página en el celular y en la computadora.
**Hecho cuando:** Edson aprueba la identidad y [diseno-ui.md](diseno-ui.md) pasa de `[Propuesta]` a `[Decidido]` en esos puntos.
**Riesgos:** elegir un nombre que ya existe como marca (verificar antes de cerrar); mascota con aspecto de copia de otra app.

### Fase 2. Maqueta navegable responsive (UT-0)

**Entregable:** una maqueta (HTML, CSS y un poco de JavaScript, sin datos reales ni guardado) que se abre en el navegador y recorre todo el flujo:

1. Bienvenida.
2. **Crear perfil** (apodo y avatar) y **elegir perfil**.
3. Punto de partida (simulado).
4. Ruta del curso con nodos.
5. Lección: explicación, un juego de ejemplo y mini test.
6. **Lector** con el punto rojo simulado.
7. Resultados.
8. Perfil, ajustes y respaldo.

Se ve bien en **móvil, tablet y escritorio** ([diseno-ui.md](diseno-ui.md), sección 8). Vive en `docs/diseno/maqueta/` y **no es código de producción**: se descarta o se reutiliza como referencia visual.

**Estado:** **Hecha** (2026-12-18). Maqueta de 27 pantallas aprobada por Edson. Bolt [002](bolts/002-maqueta-entrada-y-perfiles.md) cerrado (2026-12-17: entrada y perfiles); Bolt [003](bolts/003-maqueta-ruta-y-leccion.md) cerrado (2026-12-17: ruta y lección); Bolt [004](bolts/004-maqueta-lector-y-resultados.md) cerrado (2026-12-17: lector y resultados); Bolt [005](bolts/005-maqueta-perfil-logros-ajustes.md) cerrado (2026-12-18: perfil, logros, ajustes y respaldo, con la revisión final). La maqueta vive en `docs/diseno/maqueta/index.html` y es solo referencia visual.

**Qué hace Edson:** recorre la maqueta en su celular, anota qué cambiar y aprueba.
**Hecho cuando:** Edson aprueba el flujo y el aspecto de todas las pantallas. Se actualiza [plan-tecnico.md](plan-tecnico.md), sección 7, si cambia algo.
**Riesgos:** diseñar pantallas que luego no se pueden construir sin servidor; se evita revisándolas con [plan-tecnico.md](plan-tecnico.md).

### Fase 3. Base del proyecto y página de entrada (UT-1)

**Entregable:** **el link real**. Al abrirlo se ve la **bienvenida** y la pantalla de **crear perfil** con el diseño aprobado (todavía sin guardar nada). Se puede instalar en el celular.

Incluye: Vite, React y TypeScript, PWA, fuentes locales, **sistema de diseño en código** (colores, botones, tarjetas, mascota), arnés (`npm run check`), CI, despliegue al sitio `dev` y agentes y skills del proyecto.

**Qué hace Edson:** crear la cuenta de GitHub, instalar Node.js y crear el proyecto en Cloudflare Pages cuando se le indique; abrir el link en su celular.
**Hecho cuando:** el link abre en el celular, se instala y `npm run check` pasa en CI.

**Estado:** **Hecha** (2026-12-21). Bolts [006](bolts/006-base-del-proyecto-y-arnes.md), [007](bolts/007-sistema-de-diseno-y-entrada.md) y [008](bolts/008-pwa-github-ci-despliegue.md) cerrados. Link: `https://turboletras.lee-mejor.workers.dev`. En iPhone, la app instalada debe abrirse una vez con internet antes de usarla sin conexión.

### Fase 4. Perfiles, datos y respaldo (UT-3)

**Entregable:** la pantalla de crear perfil **funciona**: se crea, se elige y se borra un perfil, y se conserva al cerrar y reabrir. Se puede **exportar el progreso a un archivo e importarlo** en otro dispositivo, con el modo de recuperación si la base falla.

**Qué hace Edson:** crea dos perfiles, exporta uno, borra el perfil e importa el archivo.
**Hecho cuando:** exportar y luego importar en un dispositivo limpio recupera todo (ver [plan-tecnico.md](plan-tecnico.md), sección 5.4).

**Estado:** **Construida** (2026-12-29): los cinco Bolts están cerrados. Queda la prueba de la fase en el celular, en el sitio publicado: compartir el respaldo en iPhone y exportar en un dispositivo para importar en otro limpio. Con esa prueba la fase pasa a **Hecha**.

**Bolts previstos** (los demás se planifican al llegar): [009](bolts/009-perfiles-guardados.md) **cerrado el 2026-12-21**, perfiles guardados (base local, crear, conservar, elegir y borrar); [010](bolts/010-exportar-respaldo.md) **cerrado el 2026-12-21**, exportar respaldo (formato versionado, huella, `zod`); [011](bolts/011-importar-respaldo.md) **cerrado el 2026-12-22**, importar respaldo (validar, resumen, reemplazar o guardar copia); [012](bolts/012-recuperacion.md) **cerrado el 2026-12-22**, recuperación (base dañada o de versión más nueva, cuota llena); [013](bolts/013-modo-temporal.md) **cerrado el 2026-12-29**, modo temporal sin guardar (IndexedDB no disponible).

### Fase 5. Motor del lector (UT-2)

**Entregable:** el **lector real** con un texto de prueba: grupos de palabras, punto rojo, modo manual y automático, ajuste de tamaño, cronómetro, PPM y PPM efectiva.

**Antes de empezar:** Edson confirma **P-09** (agrupación y composición de renglones). **Confirmada el 2026-12-29 (D-40).**
**Hecho cuando:** las pruebas pasan, el punto sigue al texto aunque haya scroll y Edson lo prueba en su celular y en una tablet.

**Bolts previstos:** [014](bolts/014-motor-agrupacion.md) agrupación por peso, renglones fijos y Literata (pantalla «Lector de prueba», sin punto), cerrado (2026-12-29); [015](bolts/015-punto-y-manual.md) punto rojo, modo manual, desplazamiento automático y cronómetro con pausa, cerrado (2026-12-29); [016](bolts/016-automatico-y-resultados.md) modo automático, preguntas de comprensión y resultados con PPM efectiva, cerrado (2026-12-29). Falta la prueba en celular y tablet sobre el sitio publicado.

### Fase 6. Unidades 0 y 1 (UT-4)

**Entregable:** el primer ciclo real del curso: **ruta**, punto de partida (J-0.1), hábitos (J-0.2), meta (J-0.3) y guía visual (J-1.1 a J-1.4), con mini test, resultados y nota mínima.

**Antes de empezar:** Edson decide **P-08** (nota mínima) y los puntos pendientes de **P-10**; revisa los textos y preguntas (**P-04**). El lote A (Unidad 0) no necesita P-08: el test y los hábitos no tienen nota mínima. P-08 se decide en el plan del lote B.
**Hecho cuando:** un usuario completa el ciclo sin conexión.

### Fase 7. Gamificación (UT-5)

**Entregable:** XP, racha con día de gracia, meta diaria, medallas, mascota animada, celebraciones y sonidos opcionales; pantalla de perfil con evolución.

**Hecho cuando:** los servicios puros pasan sus pruebas y Edson siente que "se ve como un juego".

### Fase 8. Unidades 2 y 3 (UT-6)

**Entregable:** regresiones (J-2.1 a J-2.3) y campo visual (J-3.1 a J-3.6, J-L.1, J-L.2 y J-L.9), con los textos validados por el script de contenido.

### Fase 9. Pulido y piloto (UT-7)

**Entregable:** accesibilidad completa, aviso de privacidad (**P-03**), pruebas en Android, iOS y tablet, y piloto cerrado en Bolivia.
**Hecho cuando:** se cumple la lista de verificación del piloto ([plan-tecnico.md](plan-tecnico.md), sección 14). **P-01** debe estar cerrado desde la fase 1.

### Fase 10. Versiones posteriores

Unidades 4 a 8 y reto final, más los juegos diferidos (J-L.3, J-L.5, J-L.6 y J-L.7). Opcional: Capacitor o nube, según los resultados del piloto.

---

## 4. Mapa de decisiones pendientes por fase

| Pendiente | Se decide en | Antes de |
|---|---|---|
| P-01 Nombre de la app | Provisional: TurboLetras. Se cierra antes del piloto (falta verificar marca) | Fase 9 |
| ~~P-02 Mascota, paleta y lema~~ | **Decididos en la fase 1** (D-37) | — |
| Pantallas y flujo | **Fase 2** | Fase 3 |
| P-09 Agrupación, punto y renglones | Antes de la fase 5 | Fase 5 |
| ~~P-08 Nota mínima de comprensión~~ (resuelto, D-43) | Plan del lote B | Fase 6 |
| P-10 (restos) y P-04 | Antes y durante la fase 6 | Fase 6 |
| P-03 Aviso de privacidad | Fase 9 | Piloto |
| P-05 ¿Fusionar progresos? | Después del piloto | Fase 10 |

## 5. Lotes hasta el piloto

Desde la fase 6 los Bolts se agrupan en lotes (D-42, [ai-dlc.md](ai-dlc.md), sección 6). Los números de Bolts son estimados y se fijan al planificar cada lote.

| Lote | Fase | Qué incluye | Bolts | Al terminar, Edson revisa |
|---|---|---|---|---|
| **A** | 6, Unidad 0 | Ruta del curso con progreso guardado, test de lectura sin guía (J-0.1), hábitos (J-0.2) y meta (J-0.3) | 3: [017](bolts/017-ruta-y-progreso.md), [018](bolts/018-test-de-lectura.md), [019](bolts/019-habitos-y-meta.md) | Que se empieza el curso y se mide el punto de partida; además, la prueba de la fase 5 en celular y tablet |
| **B** | 6, Unidad 1 | Juegos de la guía visual (J-1.1 a J-1.4), mini test, nota mínima (P-08) y capítulos 1 de los tres géneros | 3: [020](bolts/020-luciernaga-y-nota-minima.md), [021](bolts/021-renglon-y-papel.md), [022](bolts/022-capitulo-guiado.md) | Que se completa la Unidad 1 sin conexión |
| **C** | 7 | XP, racha, meta diaria, medallas, mascota animada y perfil con evolución | 5: [023](bolts/023-xp-y-racha.md), [024](bolts/024-meta-diaria-y-juegos.md), [025](bolts/025-medallas-y-logros.md), [026](bolts/026-perfil-y-ajustes.md), [027](bolts/027-safy-celebraciones-y-sonidos.md) | Que "se ve como un juego" |
| **D** | 8 | Unidades 2 y 3 con sus juegos | 6 a 7 | Los juegos nuevos |
| **E** | 9 | Accesibilidad, privacidad, pruebas en equipos reales y piloto | unos 3 | La lista del piloto |

## 6. Reglas de las fases

- **Una fase = un entregable visible.** Si no se puede ver o probar, la fase está mal cortada.
- **Dentro de cada fase se trabaja con Bolts agrupados en lotes** (D-42): Edson aprueba los planes de un lote juntos y prueba el lote completo; solo un lote completo se publica.
- **Las fases 1 y 2 no tocan código de producción:** sus entregables son documentos y maquetas.
- **Cada fase actualiza la documentación** que cambie.
- **Un cambio de orden de fases se registra** en [decisiones.md](decisiones.md).
