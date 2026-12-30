# Bolts

Registro de las iteraciones cortas del proyecto. El proceso completo está en [../ai-dlc.md](../ai-dlc.md).

## Cómo se usa

1. `@Planner` crea `NNN-nombre.md` a partir de [_plantilla.md](_plantilla.md).
2. Edson aprueba el plan (**checkpoint 1**).
3. `@Builder` implementa; `@QA` prueba; el arnés (`npm run check`) debe quedar en verde; `@Reviewer` audita.
4. Edson prueba y cierra (**checkpoint 2**); el archivo se completa con el resultado.

## Estados

`Planificado` → `Aprobado` → `En construcción` → `En revisión` → `Cerrado` (o `Descartado`).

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
