# Bolt 006: Base del proyecto y arnés de validación

- **UT:** UT-1 (Base y arnés)
- **Fase:** 3 (base del proyecto y página de entrada), primer Bolt
- **Estado:** Cerrado
- **Rama:** `bolt/006-base-y-arnes`
- **Fecha de plan:** 2026-12-18
- **Cierre:** 2026-12-18

## 0. Cómo se reparte la fase 3

La fase 3 del [roadmap](../roadmap.md) trae demasiadas cosas para un solo Bolt (proyecto, arnés, agentes, sistema de diseño, pantallas, PWA, GitHub, CI y despliegue). Propongo **dividirla en tres Bolts** (decisión 1), igual que se hizo con la maqueta:

| Bolt | Contenido | Qué ves al terminar | Qué haces tú |
|---|---|---|---|
| **006 (este)** | Proyecto Vite + React + TypeScript, **arnés** (`npm run check`), agentes y skills del proyecto, guardia de privacidad | Una página mínima que abre en tu computador y un `npm run check` en verde | Nada (Node y git ya están instalados) |
| 007 | **Sistema de diseño en código** (colores, botones, tarjetas, Safy, fuentes locales, tema claro y oscuro) y las pantallas **Bienvenida** y **Crear perfil** (sin guardar nada) | Las dos primeras pantallas de la maqueta, ya en código | Abrirlas en el celular y en la computadora |
| 008 | **PWA** instalable, **GitHub**, **CI** y despliegue al sitio **`dev`** en Cloudflare Pages | **El link real**, que abre en tu celular | Crear la cuenta de GitHub y el proyecto en Cloudflare Pages (te guío paso a paso) |

Así las cuentas externas se piden solo cuando hacen falta (Bolt 008) y cada prueba tuya es corta.

## 1. Qué se construye

La **base técnica** del proyecto, sin ninguna pantalla real todavía:

- El proyecto **Vite + React + TypeScript** en la raíz del repositorio, con la estructura de carpetas de [plan-tecnico.md](../plan-tecnico.md) 4.3 (solo las carpetas que se usan hoy).
- El **arnés**: los scripts `check:rapido` y `check` de [ai-dlc.md](../ai-dlc.md) 9.2, con **Biome**, **Vitest**, el script de contenido (vacío por ahora) y **Playwright**.
- La **guardia de privacidad**: una prueba permanente que falla si algún archivo de la app pide algo a un sitio externo (fuentes, scripts, analítica, imágenes). Es la regla no negociable del proyecto convertida en prueba.
- Los **agentes y skills** del proyecto (`.claude/`) y la actualización de `CLAUDE.md`.
- `git init` local, `.gitignore` y la rama del Bolt.

## 2. Cómo se verá funcionando

- `npm run dev` abre en `http://localhost:5173` una página sencilla: «**TurboLetras**», el lema «Lee mejor, jugando.» y el aviso «En construcción». No usa los colores ni a Safy todavía (eso es el Bolt 007).
- `npm run check` termina en verde y muestra, una por una: tipos, formato, pruebas, contenido, compilación y prueba de navegador.
- Si alguien añade una fuente de Google o un `<script src="https://…">`, `npm run check` falla con un mensaje claro.

## 3. Historias y criterios de aceptación

### Historia 1: Proyecto base con arnés en verde

> Como desarrollador del proyecto, quiero una base React + TypeScript con un solo comando de validación, para poder cerrar cada Bolt con seguridad.

**Criterios de aceptación**

- [x] **Dado** una carpeta limpia con Node 22, **cuando** se ejecuta `npm install`, **entonces** termina sin errores y sin vulnerabilidades altas ni críticas en `npm audit`.
- [x] **Dado** el proyecto instalado, **cuando** se ejecuta `npm run dev` y se abre la dirección que muestra, **entonces** se ve «TurboLetras», el lema «Lee mejor, jugando.» y «En construcción», con `lang="es"` en la página.
- [x] **Dado** el código, **cuando** se ejecuta `npm run typecheck`, **entonces** TypeScript (modo estricto, con `noUncheckedIndexedAccess`) no reporta errores.
- [x] **Dado** el código, **cuando** se ejecuta `npm run lint`, **entonces** Biome no reporta errores de formato ni de reglas. Biome **no** revisa `docs/` (la maqueta no es código de producción).
- [x] **Dado** las pruebas escritas por `@QA`, **cuando** se ejecuta `npm run test:unit`, **entonces** todas pasan.
- [x] **Dado** el script de contenido, **cuando** se ejecuta `npm run test:contenido`, **entonces** termina bien e informa «Sin contenido todavía» (aún no hay textos que validar).
- [x] **Dado** el proyecto, **cuando** se ejecuta `npm run build`, **entonces** se genera `dist/` con una página estática que no necesita servidor.
- [x] **Dado** `dist/` servido con `npm run preview`, **cuando** corre la prueba de navegador, **entonces** la página carga en un navegador limpio, muestra el título y **no hace ninguna petición fuera de su propio origen**.
- [x] **Dado** el código, **cuando** se ejecuta `npm run check`, **entonces** corre en orden `check:rapido`, `build` y `test:e2e` y termina en verde. `check:rapido` no ejecuta compilación ni navegador.
- [x] **Dado** que se rompe a propósito una regla (un error de tipos, una prueba que falla o un recurso externo), **cuando** se ejecuta `npm run check`, **entonces** termina en rojo y dice qué paso falló. *(Se comprueba una vez a mano y se anota en el Resultado.)*

### Historia 2: Guardia de privacidad

> Como dueño del proyecto, quiero que el arnés impida que la app pida recursos a terceros, para cumplir la regla de que nada sale del dispositivo.

**Criterios de aceptación**

- [x] **Dado** `index.html`, `src/`, `public/` y la configuración de la app, **cuando** corre la prueba de privacidad, **entonces** pasa solo si ningún archivo contiene un enlace `http://` o `https://` a un recurso cargable (`src`, `href` de hojas de estilo o fuentes, `@import`, `url()`, `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `import()` remoto). Los enlaces dentro de comentarios y los espacios de nombres XML (`http://www.w3.org/2000/svg`) se permiten.
- [x] **Dado** un archivo de prueba que **sí** incluye un recurso externo, **cuando** corre la prueba de privacidad, **entonces** falla y nombra el archivo y la línea. *(Prueba de la propia prueba, con datos de ejemplo en memoria.)*
- [x] **Dado** la página compilada, **cuando** la prueba de navegador la abre, **entonces** registra todas las peticiones y falla si alguna no es del mismo origen o un `data:`.
- [x] **Dado** `package.json`, **cuando** corre la prueba de privacidad, **entonces** falla si aparece una dependencia de analítica, registro de errores de terceros o anuncios (lista corta de nombres conocidos).

### Historia 3: Agentes y skills del proyecto

> Como desarrollador del proyecto, quiero que los roles y los procedimientos queden escritos dentro del proyecto, para que cualquier sesión de Claude los use igual.

**Criterios de aceptación**

- [x] **Dado** `.claude/agents/qa.md`, **cuando** se lee, **entonces** define el subagente `qa`: escribe solo archivos de prueba (`**/*.test.ts`, `**/*.test.tsx`, `e2e/`), puede ejecutar el arnés y **nunca** toca código de producción para que una prueba pase.
- [x] **Dado** `.claude/agents/reviewer.md`, **cuando** se lee, **entonces** define el subagente `reviewer`: solo lectura y ejecución del arnés; devuelve **bloqueantes** y **sugerencias** por separado.
- [x] **Dado** `.claude/skills/puerta-del-bolt/SKILL.md`, **cuando** se invoca al terminar un Bolt, **entonces** ejecuta `npm run check` y resume el resultado en una tabla de aprobación (paso, resultado, observación).
- [x] **Dado** `.claude/skills/intencion-a-bolts/SKILL.md`, **cuando** se invoca al empezar una unidad de trabajo, **entonces** verifica el checklist de [ai-dlc.md](../ai-dlc.md) 4 y propone los Bolts con historias y criterios, usando la plantilla de `docs/bolts/_plantilla.md`.
- [x] **Dado** `CLAUDE.md`, **cuando** se lee, **entonces** incluye las instrucciones de los modos `@Planner` y `@Builder` (qué pueden escribir y qué no) y los comandos del arnés, sin duplicar lo que ya está en `docs/`.
- [x] **Dado** que las otras skills (`esquema-datos-local`, `motor-de-racha`, `escribir-capitulo`, `validar-contenido`) se necesitan más adelante, **cuando** termina este Bolt, **entonces** **no** se crean todavía; quedan anotadas en [ai-dlc.md](../ai-dlc.md) con el Bolt en que se crearán.

## 4. Contratos de datos

Sin cambios. Todavía no hay datos de usuario ni esquema. (El esquema de Dexie y el formato de respaldo llegan en la fase 4.)

## 5. Fuera de alcance

- Sistema de diseño, colores, fuentes locales, Safy, tema claro y oscuro y las pantallas de Bienvenida y Crear perfil → **Bolt 007**.
- PWA (manifest, service worker, instalación), GitHub, CI, cabeceras de seguridad y despliegue a Cloudflare Pages → **Bolt 008**.
- Dexie, zod, React Router y Zustand: **no se instalan** hasta que un Bolt los use (dependencias mínimas).
- Cualquier lógica del lector, del curso o de la gamificación.
- Pruebas de componentes con Testing Library (no está en las dependencias aprobadas).
- Hooks de Claude Code que ejecuten el arnés solos: se evalúan en el Bolt 008.

## 6. Decisiones pendientes para Edson

1. **Dividir la fase 3 en los Bolts 006, 007 y 008** como en la sección 0. La alternativa es un solo Bolt grande (más lento de revisar) o dos.
2. **Tres dependencias que no están en la lista aprobada** de [ai-dlc.md](../ai-dlc.md) 8.2 y que React + Vite necesitan: `@vitejs/plugin-react` (el conector de React para Vite), `@types/react` y `@types/react-dom` (los tipos de TypeScript de React). Son de desarrollo y no entran en la app que se descarga. ¿Las apruebas?
3. **Navegador de las pruebas.** Playwright descarga su propio Chromium la primera vez (unos 150 a 200 MB en tu disco, una sola vez). Es lo mismo que usará CI, así que da los mismos resultados. La alternativa es usar el Edge que ya tienes, con riesgo de diferencias con CI. Propongo el Chromium de Playwright.
4. **Git.** Voy a iniciar el repositorio **local** y trabajar en la rama `bolt/006-base-y-arnes`. Propongo hacer **un commit por Bolt cuando tú apruebes el cierre** (con el mensaje y la atribución habituales), y subir a GitHub recién en el Bolt 008. No hago ningún commit sin que me lo indiques en cada cierre.
5. **Hooks.** Propongo **no** configurar todavía hooks que ejecuten `check:rapido` automáticamente al terminar una tarea; lo evaluamos en el Bolt 008 con CI funcionando.

## 7. Dependencias nuevas

Para aprobar en este checkpoint (todas de la lista de [plan-tecnico.md](../plan-tecnico.md) 3, salvo las marcadas):

| Paquete | Tipo | Para qué |
|---|---|---|
| `react`, `react-dom` | Aplicación | La interfaz |
| `vite` | Desarrollo | Servidor y compilación |
| `@vitejs/plugin-react` ⚠ | Desarrollo | Conector de React para Vite (decisión 2) |
| `typescript` | Desarrollo | Tipos |
| `@types/react`, `@types/react-dom` ⚠ | Desarrollo | Tipos de React (decisión 2) |
| `vitest` | Desarrollo | Pruebas unitarias |
| `@playwright/test` | Desarrollo | Pruebas de navegador |
| `@biomejs/biome` | Desarrollo | Linter y formato |

No se instalan en este Bolt: `react-router`, `zustand`, `dexie`, `dexie-react-hooks`, `zod`, `fake-indexeddb`, `vite-plugin-pwa`.

## 8. Plan de pruebas

`@QA` escribe estas pruebas **antes** de que `@Builder` implemente (D-31).

| Criterio | Tipo | Cubre |
|---|---|---|
| La página muestra «TurboLetras», el lema y «En construcción», con `lang="es"` | E2E (Playwright, sobre `dist/`) | Historia 1 |
| La página carga sin hacer peticiones fuera de su origen | E2E | Historias 1 y 2 |
| Ningún archivo de la app contiene recursos externos | Unitaria (Vitest, lee los archivos) | Historia 2 |
| La prueba de privacidad detecta un recurso externo en datos de ejemplo (`<link href="https://…">`, `@import url(https://…)`, `fetch("https://…")`) y **no** se queja del espacio de nombres SVG ni de comentarios | Unitaria | Historia 2 |
| `package.json` no incluye dependencias de analítica o registro de errores de terceros | Unitaria | Historia 2 |
| El script de contenido termina bien sin contenido | Unitaria (ejecuta el script) | Historia 1 |
| Existen los archivos de agentes y skills con los campos obligatorios (nombre, descripción, herramientas) | Unitaria (lee los archivos) | Historia 3 |
| `npm run check` falla en rojo ante un error provocado y dice qué paso falló | Manual, una vez (se anota en el Resultado) | Historia 1 |

Casos borde: `index.html` sin `lang` (debe fallar la prueba); un `https://` dentro de un comentario o de un texto visible (no cuenta); mayúsculas o espacios en `HREF = "HTTPS://…"` (sí cuenta).

## 9. Cómo probarlo (para el checkpoint 2)

Yo ejecuto los comandos y te muestro el resultado. Tú solo:

1. Abres `http://localhost:5173` en el navegador del computador y compruebas que ves «TurboLetras», el lema y «En construcción».
2. Revisas la tabla de aprobación que te muestro al final de `npm run check` (todo en verde).
3. Me dices si estás de acuerdo con la estructura de carpetas y con los textos de `CLAUDE.md` y de los agentes.
4. Apruebas el cierre, o me dices qué cambiar.

---

## Resultado *(se completa al cerrar)*

- **Plan aprobado por Edson (checkpoint 1):** 2026-12-18, con las cinco propuestas (dividir la fase 3 en los Bolts 006 a 008; aprobadas `@vitejs/plugin-react`, `@types/react` y `@types/react-dom`; Chromium de Playwright; git local con un commit por Bolt al cerrar; sin hooks por ahora).
- **Orden seguido:** `@QA` escribió primero las pruebas (49 unitarias y 3 de navegador); después `@Builder` implementó hasta que pasaron.
- **Arnés (`npm run check`, 2026-12-18): en verde.**

  | Paso | Resultado | Observación |
  |---|---|---|
  | Tipos (`typecheck`) | ✅ | TypeScript 7.1.2, modo estricto con `noUncheckedIndexedAccess` |
  | Formato y reglas (`lint`) | ✅ | Biome 2.6.11; no revisa `docs/` |
  | Pruebas unitarias | ✅ | 49 de 49 (privacidad, proyecto, contenido) |
  | Contenido | ✅ | «Sin contenido todavía» |
  | Compilación (`build`) | ✅ | `dist/` de 144 kB (46 kB comprimido) |
  | Pruebas de navegador (`e2e`) | ✅ | 3 de 3, en Chromium, sobre `dist/` |
  | `npm audit` | ✅ | 0 vulnerabilidades |
  | Dependencias nuevas | ✅ | Solo las aprobadas; `@types/node` se aprobó al cerrar |
  | Criterios del plan | ✅ | 20 de 20 |
- **Prueba de rojo provocado (a mano, una vez):** con un error de tipos, `npm run check` se detuvo en `typecheck` («Type 'string' is not assignable to type 'number'»); con una hoja de estilo de Google en `index.html`, falló la guardia de privacidad nombrando `index.html:7`; con el lema cambiado, el paso `test:e2e` falló («element(s) not found»). Los tres cambios se revirtieron y `check` volvió a verde.
- **Hallazgos de la auditoría (`@Reviewer`, hecha en la sesión principal porque los archivos de agentes recién se crearon):**
  - **Bloqueantes:** ninguno.
  - **Sugerencias:**
    1. **Resuelto al cerrar:** Edson aprobó `@types/node` (versión 22, solo desarrollo). Se instaló, se borró `scripts/tipos-node.d.ts` y `npm run check` volvió a verde. Antes de aprobarlo, las pruebas y scripts (que usan `node:fs`, `node:path` y `node:child_process`) tenían unos tipos mínimos escritos a mano para no instalar una dependencia sin permiso.
    2. **Fallo intermitente de Vitest, ya visto dos veces:** la primera ejecución tras crear el proyecto y la primera tras instalar `@types/node` fallaron con «Cannot read properties of undefined (reading 'config')»; la segunda ejecución y todas las siguientes pasan (más de quince, incluidos tres `check` completos). Borrar la caché de Vite no lo reproduce. **Regla práctica: si `npm run check` falla así justo después de instalar paquetes, se vuelve a correr una vez.** Si aparece sin instalar nada, se investiga en el Bolt 008 (CI).
    3. `qa` tiene `Edit` y `Write`, y el límite «solo archivos de prueba» se cumple por convención y revisión (Claude Code no limita por ruta). Un hook que lo haga cumplir se evalúa en el Bolt 008.
    4. TypeScript se instaló en su versión 7 (la más nueva); está fijada por `package-lock.json`.
- **Instalado en tu disco:** Chromium de Playwright, en `%LOCALAPPDATA%\ms-playwright` (se puede borrar cuando quieras; `npx playwright install chromium` lo vuelve a bajar).
- **Aprobación de Edson (checkpoint 2):** 2026-12-18 ("apruebo el bolt 6, aprueba types/node").
- **Commit o PR:** commit local en la rama `bolt/006-base-y-arnes` (el repositorio es local hasta el Bolt 008).
