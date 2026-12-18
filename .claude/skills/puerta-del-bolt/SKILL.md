---
name: puerta-del-bolt
description: Ejecuta el arnés completo (npm run check) al terminar una tarea de @Builder o @QA y resume el resultado en una tabla de aprobación del Bolt. Úsala antes de presentar el checkpoint 2 a Edson.
---

# Puerta del Bolt

Sirve para decidir con hechos si un Bolt puede presentarse a Edson (checkpoint 2).

## Pasos

1. Confirma en qué Bolt estás (`docs/bolts/README.md`) y abre su plan.
2. Ejecuta `npm run check`. Es el comando único de aceptación e incluye tipos, formato, pruebas, contenido, compilación y navegador. No lo reemplaces por `check:rapido`.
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
| Pruebas de navegador (`e2e`) | ✅ / ❌ | cuántas |
| Dependencias nuevas | ✅ ninguna / ⚠ lista | |
| Criterios del plan | cuántos de cuántos | |

Termina diciendo si el Bolt **puede** o **no puede** presentarse a Edson.
