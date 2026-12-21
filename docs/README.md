# Documentación de Lectura Veloz

Fuente única de verdad del proyecto. Si algo cambia, se actualiza aquí.

## Índice

| Documento | Contenido | Cuándo consultarlo |
|---|---|---|
| [producto.md](producto.md) | Qué es la app, decisiones de diseño, progresión de la guía, gamificación | Antes de proponer una funcionalidad |
| [curso.md](curso.md) | Las 9 unidades, formato de lección, reglas de los tests | Al diseñar lecciones |
| [contenido.md](contenido.md) | Textos, géneros, capítulo de ejemplo con preguntas, pendientes | Al escribir contenido |
| [motor-lector.md](motor-lector.md) | Especificación del lector: cronómetro, punto rojo, modos, limitaciones del prototipo | Al programar el lector |
| [juegos-y-ejercicios.md](juegos-y-ejercicios.md) | Catálogo de juegos por unidad: mecánica, técnica que entrena, qué mide, evidencia y qué entra en el MVP | Al diseñar o planificar una lección |
| [metodo-ilvem.md](metodo-ilvem.md) | Ficha del método ILVEM: calidad de la fuente, resumen, evaluación contra nuestra teoría, qué se adopta y qué no | Al incorporar técnicas de otras metodologías |
| [libros-de-referencia.md](libros-de-referencia.md) | Evaluación de los libros de referencia (los archivos no se guardan en el proyecto), juegos nuevos propuestos (J-L.x) y estado de revisión | Al incorporar técnicas de libros |
| [roadmap.md](roadmap.md) | Hoja de ruta por fases (0 a 10), cada una con su entregable visible | Al planificar o decidir qué sigue |
| [diseno-ui.md](diseno-ui.md) | Dirección UI/UX: identidad, paletas, mascota, pantallas, responsive y tono | Al diseñar o construir cualquier pantalla |
| [plan-tecnico.md](plan-tecnico.md) | Stack, arquitectura local-first, modelo de datos, reglas de negocio, seguridad, pruebas, hoja de ruta, riesgos | Al programar cualquier parte |
| [ai-dlc.md](ai-dlc.md) | Proceso AI-DLC: Intent, Unidades de trabajo, Bolts, checkpoints, agentes, skills, arnés de validación y conciliación del blueprint | Al planificar o cerrar cualquier Bolt |
| [bolts/](bolts/README.md) | Plan y resultado de cada Bolt, con plantilla | Al empezar o cerrar un Bolt |
| [decisiones.md](decisiones.md) | Decisiones tomadas con pros y contras, decisiones que dejaron de aplicar, pendientes menores y estado | Al empezar una sesión de trabajo |
| [teoria-lectura-veloz.md](teoria-lectura-veloz.md) | Fundamento científico y pedagógico, glosario, fuentes | Al escribir lecciones o mensajes |
| [guias/arquitectura.html](guias/arquitectura.html) | **Guía interactiva** (se abre en el navegador): mapa de la arquitectura, un día de lectura paso a paso, tecnologías, privacidad, publicación y fases | Para entender cómo funcionará la app sin leer el plan técnico |
| [guias/proceso-ai-dlc.html](guias/proceso-ai-dlc.html) | **Guía interactiva**: el Bolt, los roles (agentes), las skills, el arnés con simulador y la guardia de privacidad en vivo | Para entender cómo se trabaja y cómo se valida |
| [guias/ci-cd.html](guias/ci-cd.html) | **Guía interactiva** explicada desde cero: qué es CI/CD, el recorrido de un cambio hasta la app publicada, simulador de la revisión automática, los archivos que lo controlan y qué hacer si algo sale en rojo | Para entender cómo se publica la app, aunque nunca hayas trabajado con esto |
| [referencia/prototipo-lector.md](referencia/prototipo-lector.md) | Código original del prototipo del lector | Al migrar la lógica a `src/motor/` |
| [referencia/plan-b-nube.md](referencia/plan-b-nube.md) | Diseño con Supabase y datos verificados de planes gratuitos, **no vigente** | Solo si se decide añadir nube |

## Convenciones

- **Idioma:** español, en la app, los textos y la documentación.
- **Nombres de archivo:** minúsculas con guiones (`plan-tecnico.md`).
- **Decisiones:** una decisión nueva se registra en [decisiones.md](decisiones.md) con fecha y motivo.
- **Estados:** `[Decidido]` y `[Propuesta]` en los documentos técnicos indican si Edson ya lo confirmó.
- **Datos y cifras científicas:** verificar la fuente antes de mostrarlas en la app (ver [teoria-lectura-veloz.md](teoria-lectura-veloz.md)).
- **Un tema, un documento:** no duplicar contenido entre documentos; enlazar.
