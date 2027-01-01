# Bolts

Registro de las iteraciones cortas del proyecto. El proceso completo está en [../ai-dlc.md](../ai-dlc.md).

## Cómo se usa

Desde el Bolt 017 se trabaja **por lotes** (D-42, [../ai-dlc.md](../ai-dlc.md), sección 6):

1. `@Planner` crea un `NNN-nombre.md` por cada Bolt del lote, a partir de [_plantilla.md](_plantilla.md).
2. Edson aprueba todos los planes del lote juntos (**checkpoint 1**).
3. Por cada Bolt, en orden: `@QA` escribe las pruebas, `@Builder` implementa, queda en verde `check:rapido` (las pruebas de navegador se escriben pero no se corren), `@Reviewer` audita y se hace un commit en la rama del lote. El Bolt queda `Terminado`.
4. Al final del lote corre `npm run check` completo, **con las pruebas de navegador por primera vez**, y Edson prueba todo en local (**checkpoint 2**).
5. Un PR del lote a `main` lo publica; sus Bolts pasan a `Cerrado`.

## Lotes

| Lote | Fase | Bolts | Rama | Estado |
|---|---|---|---|---|
| A | 6, Unidad 0 (punto de partida) | [017](017-ruta-y-progreso.md), [018](018-test-de-lectura.md), [019](019-habitos-y-meta.md) | `lote/A-unidad-0` | Cerrado y publicado (2026-12-31, PR #13) |
| B | 6, Unidad 1 (guía visual) | [020](020-luciernaga-y-nota-minima.md), [021](021-renglon-y-papel.md), [022](022-capitulo-guiado.md) | `lote/B-unidad-1` | Cerrado y publicado (2027-01-01, PR #15) |
| C | 7, gamificación | [023](023-xp-y-racha.md), [024](024-meta-diaria-y-juegos.md), [025](025-medallas-y-logros.md), [026](026-perfil-y-ajustes.md), [027](027-safy-celebraciones-y-sonidos.md) | `lote/C-gamificacion` | Aprobado por Edson (checkpoint 2, 2027-01-01); falta publicar |
| D | 8 (unidades 2 y 3) | por planificar | | |
| E | 9 (pulido y piloto) | por planificar | | |

## Estados

`Planificado` → `Aprobado` → `En construcción` → `Terminado` (commit en la rama del lote) → `Cerrado` (lote publicado), o `Descartado`.

## Índice

| # | Bolt | UT | Historias | Estado |
|---|---|---|---|---|
| [001](001-identidad.md) | Identidad y guía de estilo (tablero HTML) | UT-0 | 1 | Cerrado (2026-12-12) |
| [002](002-maqueta-entrada-y-perfiles.md) | Maqueta de entrada y perfiles (1 de 3 de la fase 2) | UT-0 | 3 | Cerrado (2026-12-17) |
| [003](003-maqueta-ruta-y-leccion.md) | Maqueta de ruta y lección (2 de la fase 2) | UT-0 | 3 | Cerrado (2026-12-17) |
| [004](004-maqueta-lector-y-resultados.md) | Maqueta del lector y los resultados (fase 2) | UT-0 | 2 | Cerrado (2026-12-17) |
| [005](005-maqueta-perfil-logros-ajustes.md) | Maqueta de perfil, logros, ajustes y respaldo, con la revisión final (fase 2) | UT-0 | 3 | Cerrado (2026-12-18) |
| [006](006-base-del-proyecto-y-arnes.md) | Base del proyecto (Vite + React + TypeScript) y arnés de validación (fase 3) | UT-1 | 3 | Cerrado (2026-12-18) |
| [007](007-sistema-de-diseno-y-entrada.md) | Sistema de diseño en código, Bienvenida y Crear perfil (fase 3) | UT-1 | 2 | Cerrado (2026-12-21) |
| [008](008-pwa-github-ci-despliegue.md) | PWA, GitHub, CI y despliegue al sitio `dev` (fase 3) | UT-1 | 4 | Cerrado (2026-12-21) |
| [009](009-perfiles-guardados.md) | Perfiles guardados en el dispositivo: base local, crear, conservar, elegir y borrar perfil (fase 4) | UT-3 | 3 | Cerrado (2026-12-21) |
| [010](010-exportar-respaldo.md) | Exportar respaldo: archivo versionado con huella, guardar de un perfil o de todos, y ofrecerlo antes de borrar (fase 4) | UT-3 | 2 | Cerrado (2026-12-21) |
| [011](011-importar-respaldo.md) | Importar respaldo: revisar el archivo, ver el resumen y reemplazar, copiar u omitir cada perfil (fase 4) | UT-3 | 2 | Cerrado (2026-12-22) |
| [012](012-recuperacion.md) | Recuperación cuando los datos no se pueden abrir (reintentar, recuperar desde un respaldo, empezar de cero) y aviso de espacio lleno (fase 4) | UT-3 | 2 | Cerrado (2026-12-22) |
| [013](013-modo-temporal.md) | Modo temporal sin guardar cuando el navegador no deja guardar: aviso, franja fija, respaldo e importación en memoria, aviso al salir (fase 4) | UT-3 | 2 | Cerrado (2026-12-29) |
| [014](014-motor-agrupacion.md) | Motor del lector, parte 1: agrupación por peso, renglones fijos iguales en todo aparato y letra Literata, en la pantalla «Lector de prueba» (fase 5) | UT-2 | 2 | Cerrado (2026-12-29) |
| [015](015-punto-y-manual.md) | Motor del lector, parte 2: punto rojo, avance manual, desplazamiento automático y cronómetro con pausa, en «Lector de prueba» (fase 5) | UT-2 | 2 | Cerrado (2026-12-29) |
| [016](016-automatico-y-resultados.md) | Motor del lector, parte 3: modo automático con ritmo por peso, preguntas de comprensión y resultados con PPM efectiva, en «Lector de prueba» (fase 5) | UT-2 | 2 | Cerrado (2026-12-29) |
| [017](017-ruta-y-progreso.md) | Lote A: ruta del curso con la Unidad 0 y progreso guardado; «Tu perfil» pasa a la pestaña Perfil (fase 6) | UT-4 | 2 | Cerrado (2026-12-31) |
| [018](018-test-de-lectura.md) | Lote A: test de lectura del punto de partida sin guía (J-0.1), con resultados y la primera lectura guardada (fase 6) | UT-4 | 2 | Cerrado (2026-12-31) |
| [019](019-habitos-y-meta.md) | Lote A: Detective de hábitos (J-0.2) y Mi meta (J-0.3) (fase 6) | UT-4 | 2 | Cerrado (2026-12-31) |
| [020](020-luciernaga-y-nota-minima.md) | Lote B: Luciérnaga (J-1.1), la nota mínima (P-08) y un solo lector para test, prueba y lecciones (fase 6) | UT-4 | 3 | Cerrado (2027-01-01) |
| [021](021-renglon-y-papel.md) | Lote B: Encuentra tu renglón (J-1.2) y Dedo y lápiz (J-1.3) (fase 6) | UT-4 | 2 | Cerrado (2027-01-01) |
| [022](022-capitulo-guiado.md) | Lote B: Capítulo guiado (J-1.4), capítulos 1 de los tres géneros y cierre de la Unidad 1 (fase 6) | UT-4 | 2 | Cerrado (2027-01-01) |
| [023](023-xp-y-racha.md) | Lote C: XP y racha con día de gracia (fase 7) | UT-5 | 3 | Terminado (lote C) |
| [024](024-meta-diaria-y-juegos.md) | Lote C: meta diaria y resultados de los juegos (esquema v2) (fase 7) | UT-5 | 3 | Terminado (lote C) |
| [025](025-medallas-y-logros.md) | Lote C: las 8 medallas y la pestaña Logros (fase 7) | UT-5 | 2 | Terminado (lote C) |
| [026](026-perfil-y-ajustes.md) | Lote C: perfil con evolución y Ajustes (fase 7) | UT-5 | 2 | Terminado (lote C) |
| [027](027-safy-celebraciones-y-sonidos.md) | Lote C: Safy animada, celebraciones y sonidos opcionales (fase 7) | UT-5 | 2 | Terminado (lote C) |
