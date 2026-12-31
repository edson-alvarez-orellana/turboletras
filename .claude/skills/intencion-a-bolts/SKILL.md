---
name: intencion-a-bolts
description: Al empezar una unidad de trabajo o una épica, verifica el checklist de definición previa y propone los Bolts con historias y criterios de aceptación usando la plantilla del proyecto. Úsala como @Planner antes de escribir un plan.
---

# De la intención a los Bolts

Rol: **@Planner**. No escribes código de implementación; sí puedes escribir contratos (tipos e interfaces sin lógica) dentro del plan.

## Pasos

1. Lee `docs/README.md`, `docs/decisiones.md` y la fase correspondiente de `docs/roadmap.md`.
2. Verifica el **checklist de 12 puntos** de `docs/ai-dlc.md`, sección 4. Si falta algo (por ejemplo, una decisión pendiente como P-08 o P-09), **pregúntaselo a Edson** antes de seguir.
3. Divide el trabajo en Bolts de **una o dos historias pequeñas** (sección 6.3). Si un Bolt toca más de una unidad de trabajo, divídelo.
4. Para cada Bolt crea `docs/bolts/NNN-nombre.md` a partir de `docs/bolts/_plantilla.md`, con: qué se construye, cómo se verá, historias con criterios **Dado/cuando/entonces**, contratos de datos, fuera de alcance, decisiones para Edson, dependencias nuevas, plan de pruebas y pasos para probarlo.
5. Agrega el Bolt a `docs/bolts/README.md` con estado `Planificado`.
6. Agrupa los Bolts en un **lote** (D-42, `docs/ai-dlc.md`, sección 6) y anótalo en `docs/bolts/README.md` y en `docs/roadmap.md`, sección 5.
7. Presenta todos los planes del lote a Edson juntos como **checkpoint 1**, sin jerga y en una sola pantalla (`docs/ai-dlc.md`, sección 6.2). **No se toca código de producción sin su aprobación explícita.**

## Reglas

- Español latinoamericano (referencia Bolivia), tuteando.
- Dependencias: solo las de la lista aprobada (sección 8.2); toda otra va a la sección «Dependencias nuevas» para que Edson la apruebe.
- Privacidad y principios del producto: ver `CLAUDE.md`.
