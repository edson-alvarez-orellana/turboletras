# Lectura Veloz: instrucciones para Claude Code

App web (PWA) tipo Duolingo para mejorar la velocidad y la comprensión lectora. La documentación completa está en `docs/`; **empieza por [docs/README.md](docs/README.md)** y lee [docs/decisiones.md](docs/decisiones.md) antes de trabajar.

## Reglas de trabajo

- **Idioma:** el dueño es Edson y habla español. La app, los textos, la documentación y las respuestas van en español.
- **Edson no quiere crear nada manualmente.** Tú generas los archivos y el código, y le indicas paso a paso solo lo que solo él puede hacer (crear cuentas, aprobar despliegues).
- **Las decisiones de arquitectura están cerradas** (ver [docs/decisiones.md](docs/decisiones.md)). No propongas cambiarlas sin un motivo concreto; si hay que reabrir una, díselo a Edson antes.
- **Si una decisión cambia, actualiza `docs/`** en el mismo trabajo. La documentación es la fuente de verdad, no este archivo.

## Arquitectura en una línea

PWA estática en **React + Vite + TypeScript**, con datos **locales en el dispositivo** (IndexedDB con Dexie), **sin servidor ni cuentas**; varios perfiles por dispositivo (apodo y avatar). El progreso se puede **exportar a un archivo JSON versionado e importar** para recuperarlo o cambiar de dispositivo (ver `docs/plan-tecnico.md`, sección 5.4). El archivo importado es una entrada no confiable: se valida antes de escribir. Hosting en Cloudflare Pages. Debe costar **cero y no depender de ningún plan**: es un proyecto de investigación sin fines de lucro con pocos usuarios.

## Método de trabajo: AI-DLC (detalle en [docs/ai-dlc.md](docs/ai-dlc.md))

- Se trabaja en **Bolts** (1 o 2 historias pequeñas), cada uno con plan en `docs/bolts/NNN-nombre.md`, agrupados en **lotes** (D-42; lotes en `docs/roadmap.md`, sección 5).
- **Checkpoint 1 (por lote):** los planes del lote se presentan a Edson en lenguaje claro y **no se toca código de producción sin su aprobación**. Cada Bolt se implementa, se prueba, se revisa y queda en un commit en la rama del lote. **Checkpoint 2 (por lote):** Edson prueba el lote completo en local y autoriza el cierre. Cerrar un lote = fusionar a `main` = desplegar al único sitio `dev`; nunca se publica un lote a medias.
- Declara el rol en uso: **`@Planner`** (planifica, no escribe implementación; sus preguntas van a Edson), **`@Builder`** (implementa lo aprobado, sin cambiar alcance ni añadir dependencias), **`@QA`** (pruebas; nunca toca producción para que pasen) y **`@Reviewer`** (solo lectura; bloqueantes frente a sugerencias).
- Un Bolt se da por terminado con `npm run check:rapido` en verde. **Las pruebas de navegador (Playwright) se escriben en cada Bolt, pero solo se ejecutan al cerrar el lote**, con `npm run check` completo, antes de publicar.
- **Un único entorno (`dev`)**: no hay staging. Los datos de los usuarios viven en ese sitio; un cambio de esquema exige pruebas de migración y cambiar la URL del sitio hace perder datos visibles (IndexedDB es por origen).
- Vocabulario: "Unidad" es del curso; "UT" (unidad de trabajo) es de desarrollo.
- **Idioma:** español latinoamericano (Sudamérica, referencia Bolivia), tuteando y sin peninsularismos. Código en español sin tildes ni eñes, salvo convenciones de librerías (`useX`), scripts npm y archivos de configuración.
- `@QA` escribe las pruebas de los criterios **antes** de que `@Builder` implemente.
- Una lección solo se completa con una **nota mínima de comprensión**; si no se alcanza, se repite con otro texto. El umbral es una constante configurable: 3 de 5 con lectura fiable (D-43).
- El enlace de entrada **no usa parámetros**; si IndexedDB falla, hay un modo de recuperación que **nunca borra datos automáticamente**.

## Modos de trabajo y comandos

- **`@Planner`** (sesión principal): escribe en `docs/` y puede incluir **contratos** (tipos sin lógica) en el plan del Bolt. No escribe código de implementación ni componentes. Hace preguntas a Edson cuando hay ambigüedad y espera su aprobación explícita. Skill: `intencion-a-bolts`.
- **`@Builder`** (sesión principal): escribe en `src/`, `public/`, `scripts/` y la configuración, solo lo aprobado en el plan. No cambia criterios ni alcance y no añade dependencias fuera de la lista aprobada (`docs/ai-dlc.md`, sección 8.2).
- **`@QA`** (subagente `qa`, `.claude/agents/qa.md`): escribe solo pruebas y nunca toca producción para que pasen.
- **`@Reviewer`** (subagente `reviewer`, `.claude/agents/reviewer.md`): solo lectura; separa bloqueantes de sugerencias.
- Al terminar un Bolt y al cerrar un lote, usa la skill `puerta-del-bolt`.

| Comando | Para qué |
|---|---|
| `npm run dev` | Servidor local (`http://localhost:5173`) |
| `npm run check:rapido` | Bucle diario: tipos, formato, pruebas unitarias y contenido |
| `npm run check` | Aceptación del Bolt: lo anterior más compilación y pruebas de navegador |
| `npm run preview` | Sirve la versión compilada (`dist/`) |

La **guardia de privacidad** (`src/tests/privacidad.test.ts`) falla si un archivo de la app pide algo a un sitio externo.

## Principios del producto

- Se habla de **lectura más eficiente**, nunca de "leer un libro en 20 minutos".
- **La velocidad nunca se muestra sin la comprensión.** Métrica principal: PPM efectiva = PPM × % de comprensión.
- Tests de PPM sin guía, con textos fijos equivalentes. En modo automático el PPM no es una medición.
- Guía del lector: solo el punto rojo; cambiar una sola variable a la vez; fuera en tests y reto final.

## Privacidad y seguridad (no negociable)

- **No se recoge ningún dato personal y nada sale del dispositivo.** Sin analítica, sin registro de errores de terceros, sin fuentes ni scripts externos.
- No introducir servidores, claves secretas ni llamadas a APIs externas sin reabrir la decisión D-21.
- La lógica de XP, racha, desbloqueos y medallas son **funciones puras** con pruebas; la app accede a los datos solo mediante la interfaz `RepositorioProgreso`.
- Dependencias mínimas; `npm audit` en CI.

## Dónde está cada cosa

| Tema | Documento |
|---|---|
| Producto y decisiones de diseño | [docs/producto.md](docs/producto.md) |
| Unidades y lecciones | [docs/curso.md](docs/curso.md) |
| Textos, géneros y preguntas | [docs/contenido.md](docs/contenido.md) |
| Juegos y ejercicios por unidad | [docs/juegos-y-ejercicios.md](docs/juegos-y-ejercicios.md) |
| Método ILVEM (fuente de inspiración, evaluada) | [docs/metodo-ilvem.md](docs/metodo-ilvem.md) |
| Roadmap por fases | [docs/roadmap.md](docs/roadmap.md) |
| Diseño UI/UX | [docs/diseno-ui.md](docs/diseno-ui.md) |
| Libros de referencia (evaluados; los archivos no se guardan aquí) | [docs/libros-de-referencia.md](docs/libros-de-referencia.md) |
| Especificación del lector | [docs/motor-lector.md](docs/motor-lector.md) |
| Stack, arquitectura, datos, hoja de ruta | [docs/plan-tecnico.md](docs/plan-tecnico.md) |
| Decisiones, alternativas y pendientes | [docs/decisiones.md](docs/decisiones.md) |
| Proceso AI-DLC, agentes, skills y arnés | [docs/ai-dlc.md](docs/ai-dlc.md) |
| Plan y resultado de cada Bolt | [docs/bolts/](docs/bolts/README.md) |
| Teoría de lectura veloz | [docs/teoria-lectura-veloz.md](docs/teoria-lectura-veloz.md) |
| Código del prototipo original | [docs/referencia/prototipo-lector.md](docs/referencia/prototipo-lector.md) |
| Plan B con nube (no vigente) | [docs/referencia/plan-b-nube.md](docs/referencia/plan-b-nube.md) |
