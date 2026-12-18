# Lectura Veloz

App web (PWA) con forma de curso gamificado, al estilo Duolingo, para mejorar la **velocidad y la comprensión lectora** con técnicas de lectura eficiente basadas en evidencia. Mobile-first, en español, para público desde 10 años y jóvenes.

> Principio rector: la velocidad nunca se mide sin la comprensión. Se habla de **leer más eficientemente**, no de "leer un libro en 20 minutos".

Proyecto de investigación sin fines de lucro. **Cuesta cero y no depende de ningún plan:** es un sitio estático y los datos del usuario viven en su propio dispositivo (sin cuentas, sin correo, sin servidor). El progreso se puede exportar a un archivo e importar para recuperarlo o cambiar de dispositivo.

## Estado

**Fases de diseño terminadas (identidad y maqueta de 27 pantallas aprobadas); todavía no hay código de aplicación.** Las decisiones de arquitectura están cerradas. Sigue la fase 3: proyecto base.

| Hecho | Siguiente |
|---|---|
| Diseño del curso (9 unidades) | Proyecto base (Vite + React + TS + PWA) |
| Fundamento teórico | Motor del lector con pruebas |
| Arquitectura y modelo de datos locales | Perfiles y datos locales |
| Todas las decisiones cerradas | Unidades 0 y 1 |
| Prototipo del lector conservado como referencia | Gamificación, unidades 2 y 3, piloto |

Detalle y alcance de la primera versión (unidades 0 a 3): [docs/decisiones.md](docs/decisiones.md) y [docs/plan-tecnico.md](docs/plan-tecnico.md).

## Documentación

Empieza por el índice: **[docs/README.md](docs/README.md)**.

| Quiero saber... | Documento |
|---|---|
| Qué es la app y qué se decidió | [docs/producto.md](docs/producto.md) |
| Cómo es el curso | [docs/curso.md](docs/curso.md) |
| Qué textos y preguntas hay | [docs/contenido.md](docs/contenido.md) |
| Cómo debe funcionar el lector | [docs/motor-lector.md](docs/motor-lector.md) |
| Stack, arquitectura, datos y hoja de ruta | [docs/plan-tecnico.md](docs/plan-tecnico.md) |
| Qué está decidido y por qué | [docs/decisiones.md](docs/decisiones.md) |
| Cómo se desarrolla (AI-DLC, agentes, skills, arnés) | [docs/ai-dlc.md](docs/ai-dlc.md) |
| La teoría de lectura veloz | [docs/teoria-lectura-veloz.md](docs/teoria-lectura-veloz.md) |

## Stack

TypeScript · React + Vite · CSS Modules · Zustand · Dexie (IndexedDB) · PWA (vite-plugin-pwa) · Cloudflare Pages · Vitest + Playwright.

## Privacidad

No se recoge ningún dato personal. El apodo y el progreso se guardan solo en el dispositivo del usuario y no se envían a ningún servidor. Sin analítica ni recursos de terceros.
