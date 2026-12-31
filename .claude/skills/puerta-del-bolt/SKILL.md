---
name: puerta-del-bolt
description: Al terminar un Bolt de un lote, corre solo la verificación rápida (npm run check:rapido); al cerrar el lote, el arnés completo con las pruebas de navegador (npm run check). Resume el resultado en una tabla de aprobación. Úsala al terminar cada Bolt y antes de presentar el checkpoint 2 del lote a Edson.
---

# Puerta del Bolt

Sirve para decidir con hechos si un Bolt está terminado dentro de su lote, o si un lote completo puede presentarse a Edson (checkpoint 2). Ver D-42 y `docs/ai-dlc.md`, sección 6.

## Pasos

1. Confirma en qué Bolt estás (`docs/bolts/README.md`) y abre su plan.
2. **Al terminar un Bolt:** ejecuta solo `npm run check:rapido`. **No corras las pruebas de navegador** (D-42, ajustada el 2026-12-31): se ejecutan todas al cerrar el lote. Si pasa, haz su commit en la rama del lote.
   **Al cerrar el lote:** ejecuta `npm run check` completo. Es el comando único de aceptación e incluye tipos, formato, pruebas, contenido, compilación y navegador. No lo reemplaces por `check:rapido`.
3. Si falla, **no sigas**: indica qué paso falló y devuelve el trabajo a `@Builder` (o a `@QA` si la prueba está mal).
4. Revisa que no haya dependencias nuevas sin aprobar (`package.json` frente a la lista aprobada en `docs/ai-dlc.md`, sección 8.2).
5. Revisa que cada criterio `- [ ]` del plan esté cubierto por una prueba y márcalo `- [x]` solo si lo está.

## Salida: tabla de aprobación

Presenta exactamente esta tabla, en español y sin jerga:

| Paso | Resultado | Observación |
|---|---|---|
| Tipos (`typecheck`) | ✅ / ❌ | |
| Formato y reglas (`lint`) | ✅ / ❌ | |
| Pruebas unitarias | ✅ / ❌ | cuántas |
| Contenido | ✅ / ❌ | |
| Compilación (`build`) | ✅ / ❌ | |
| Pruebas de navegador (`e2e`) | ✅ / ❌ / — (solo al cerrar el lote) | cuántas |
| Dependencias nuevas | ✅ ninguna / ⚠ lista | |
| Criterios del plan | cuántos de cuántos | |

Termina diciendo si el Bolt queda **terminado** en el lote, o si el lote **puede** o **no puede** presentarse a Edson.
