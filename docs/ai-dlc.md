# AI-DLC: cómo se desarrolla este proyecto con IA

> Estado: **v1.1** (2026-12-08). Edson confirmó los puntos de la sección 11 y las propuestas de la sección 4; el umbral de la nota mínima se fijó el 2026-12-31 (D-43). Define el proceso de trabajo con Claude Code: intención, Unidades de trabajo, Bolts, agentes, skills y arnés de validación. Parte del *blueprint* AI-DLC aportado por Edson, **conciliado con las decisiones ya cerradas** del proyecto (ver sección 11).
> Las decisiones de producto y arquitectura siguen en [decisiones.md](decisiones.md) y [plan-tecnico.md](plan-tecnico.md). Este documento no las cambia: define **cómo** se construye lo ya decidido.
> Las marcas **[Decidido]** y **[Propuesta]** indican si Edson ya lo confirmó.

---

## 1. Qué es AI-DLC aquí

AI-DLC (*AI-Driven Development Lifecycle*) es un ciclo de desarrollo en el que la IA propone y construye y el humano **decide y valida** en puntos fijos. Para este proyecto significa:

- Se trabaja en **Bolts**: iteraciones cortas (horas o un día) con 1 o 2 historias pequeñas.
- Cada Bolt tiene **plan aprobado antes de programar** y **cierre validado por Edson**.
- Hay **roles** claros (planificar, construir, probar, revisar) y un **arnés automático** que comprueba la calidad con un solo comando.
- Todo queda **documentado en el repositorio**: la documentación es la fuente de verdad.

El AI-DLC original distingue tres momentos: *Inception* (definir la intención y dividir en unidades), *Construction* (Bolts) y *Operations* (despliegue y operación). Aquí: la sección 4 cubre Inception, la 6 Construction, y Operations se reduce al despliegue estático al sitio `dev` y al piloto (ver [plan-tecnico.md](plan-tecnico.md), sección 4.4).

---

## 2. Vocabulario y niveles de planificación

El proyecto ya tenía "Unidades" (del curso) y "Fases" (de la hoja de ruta). Para evitar confusiones, los niveles se llaman así:

| Término | Qué es | Ejemplo | Dónde vive |
|---|---|---|---|
| **Unidad del curso** | Tema pedagógico del curso (0 a 8) | "Unidad 3: Campo visual" | [curso.md](curso.md) |
| **Fase** | Etapa de la hoja de ruta (0 a 10) | "Fase 5: Motor del lector" | [roadmap.md](roadmap.md) |
| **Unidad de trabajo (UT)** | Pieza de software desacoplada que se construye (término *Unit* de AI-DLC) | "UT-2: Motor del lector" | Sección 5 de este documento |
| **Historia** | Comportamiento visible para el usuario, con criterios de aceptación | "Como lector quiero ver el punto bajo el grupo actual…" | `docs/bolts/` |
| **Bolt** | Iteración corta que entrega 1 o 2 historias | "Bolt 07: punto rojo con auto-scroll" | `docs/bolts/` |
| **Intent** | Declaración del problema y de la propuesta de valor | Sección 3 | Este documento |

Regla: **una Fase se divide en UT, una UT en Bolts, un Bolt en 1 o 2 historias.** "Unidad" a secas siempre significa unidad del curso.

---

## 3. Intent del proyecto

**Problema.** Quien quiere leer con más eficiencia (más rápido sin perder comprensión) no tiene una forma gratuita, honesta y entretenida de entrenarse. Las ofertas existentes prometen velocidades exageradas y no miden la comprensión.

**Propuesta de valor.** Un curso web, instalable, en formato de juego, de sesiones de 3 a 5 minutos, que entrena hábitos de lectura con una guía visual (el punto rojo), mide velocidad **y** comprensión juntas (PPM efectiva) y guarda todo en el dispositivo del usuario, sin cuentas, sin costo y sin recoger datos personales.

**Restricciones globales** (resumen; el detalle está en [CLAUDE.md](../CLAUDE.md) y [plan-tecnico.md](plan-tecnico.md)):
- El usuario entra por un **enlace** a la PWA; no hay registro, contraseñas ni autenticación de terceros.
- Persistencia **100 % local** (IndexedDB con Dexie), esquema versionado, con exportar e importar respaldo en JSON. Sin backend ni base de datos remota.
- **Simplicidad:** sin servidores, sin ORMs, sin contenedores y sin dependencias que no estén en la lista aprobada (sección 8.2).
- Idioma: interfaz y documentación en **español latinoamericano (el usado en Sudamérica, con Bolivia como referencia)**, tuteando y sin peninsularismos; **código en español sin tildes ni eñes** [Decidido] (ver sección 11, punto 3).

**Dentro del MVP:** perfil local, lector con punto rojo y cronómetro, lecciones con mini test de comprensión, resultados con PPM y PPM efectiva, XP, racha con día de gracia, medallas básicas, respaldo en archivo, unidades 0 a 3 del curso.
**Fuera del MVP:** ranking global, pagos, sincronización en la nube, cuentas, recogida de datos de estudio, unidades 4 a 8, app nativa.

---

## 4. Checklist de definición previa (12 puntos)

Debe estar completo antes de programar cada parte. Estado actual:

| # | Punto | Estado | Dónde / qué falta |
|---|---|---|---|
| A1 | Intent principal | **Hecho** | Sección 3 |
| A2 | Alcance del MVP (dentro y fuera) | **Hecho** | Sección 3; D-06 en [decisiones.md](decisiones.md) |
| A3 | Comportamiento del enlace de entrada | **Hecho** (confirmado) | Ver 4.1 |
| B1 | Entidades del dominio y contratos | **Parcial** | Modelo en [plan-tecnico.md](plan-tecnico.md), sección 5; faltan los contratos TypeScript, que escribe `@Planner` en el primer Bolt de UT-3 |
| B2 | Persistencia local, versión de esquema, migración, corrupción, exportar e importar | **Hecho** (confirmado) | IndexedDB, versiones, migraciones, respaldo (5.4) y modo de recuperación (ver 4.2). Se implementa en UT-3 |
| B3 | Reglas de negocio clave | **Hecho** | PPM, XP, racha y día de gracia ([plan-tecnico.md](plan-tecnico.md), sección 6), la regla de lección completada (4.3) y su nota mínima (D-43) |
| C1 | Unidades de trabajo desacopladas | **Propuesta** | Sección 5 |
| C2 | Historias con criterios de aceptación | **Pendiente** | Se escriben por Bolt en `docs/bolts/` |
| C3 | Bolts cortos | **Pendiente** | Se planifican por UT al empezarla |
| D1 | Stack y ADR | **Hecho** | [decisiones.md](decisiones.md) |
| D2 | Checkpoints de validación humana | **Definido** | Sección 6.2 |
| D3 | Pruebas y despliegue estático | **Hecho** | [plan-tecnico.md](plan-tecnico.md), secciones 4.4 y 10 |

### 4.1 Enlace de entrada [Decidido]

| Situación | Comportamiento |
|---|---|
| Primera visita, sin perfil | Bienvenida → crear perfil (apodo y avatar) → Unidad 0 |
| Visita con perfil único | Entra directo a la ruta del curso |
| Visita con varios perfiles | Pantalla "¿Quién eres?" |
| Enlace con parámetros (`?leccion=…`) | **Fuera del MVP.** Los parámetros se ignoran. El enlace es solo la dirección de la app |
| Instalada como PWA | Igual que arriba; abre en la última pantalla útil |

Motivo: el curso es lineal y se desbloquea lección a lección, así que un enlace profundo a una lección arbitraria solo tendría sentido para lecturas libres, que no están en el MVP.

### 4.2 Datos no disponibles o corruptos [Decidido]

- **IndexedDB no disponible** (por ejemplo, navegación privada en algunos navegadores): la app avisa con un mensaje claro y permite usarla **sin guardar** (modo temporal), ofreciendo exportar el respaldo antes de salir.
- **Base corrupta o con versión desconocida:** la app **no borra nada automáticamente**; muestra una pantalla de recuperación con tres acciones: reintentar, importar un respaldo, o reiniciar los datos (con confirmación explícita).
- **Cuota llena:** aviso y sugerencia de exportar y borrar perfiles que no se usan.
- Todo acceso pasa por `RepositorioProgreso`, que **nunca lanza errores sin controlar** hacia las pantallas.

### 4.3 Lección completada [Decidido; umbral fijado en D-43]

Una lección se marca **completada** cuando el usuario terminó el ejercicio de lectura, respondió el mini test **y alcanzó la nota mínima de comprensión**. Si no la alcanza, **debe repetir la lección** con otro texto de la misma unidad antes de desbloquear la siguiente.

- **Valor de la nota mínima (D-43):** **3 de 5 (60 %)** y con una **lectura fiable**; está en una sola constante configurable (`NOTA_MINIMA_PCT`), para cambiarlo sin tocar la lógica. Las lecciones sin preguntas sobre un texto (hábitos, meta, «Encuentra tu renglón», «Dedo y lápiz») no tienen nota mínima.
- **Repetir no es un castigo:** no resta XP ni hay vidas ni corazones; cada intento usa un texto distinto para no memorizar las respuestas.
- **Intentos (D-43):** sin límite y siempre con otro texto; desde el **segundo fallo** aparece una ayuda («Lee un poco más despacio…»). Un texto más fácil queda para cuando haya contenido graduado.
- Esto es distinto del 80 % que se exige al cerrar una unidad para **avanzar de fase de guía** (ver [producto.md](producto.md), sección 3).
## 5. Unidades de trabajo (UT)

Se alinean con las fases de la hoja de ruta ([roadmap.md](roadmap.md)); el orden de las fases no sigue el número de la UT (los perfiles, UT-3, van antes del motor, UT-2). Cada UT se puede construir y probar sin las siguientes.

| UT | Contenido | Fase | Equivale en el blueprint a |
|---|---|---|---|
| **UT-0 Diseño** | Identidad (nombre, colores, mascota) y maqueta navegable responsive; sin código de producción | 1 y 2 | (nueva) |
| **UT-1 Base y arnés** | Proyecto Vite, PWA, arnés (`npm run check`), CI, despliegue a `dev`, agentes y skills del proyecto, fuentes locales, sistema de diseño y página de entrada | 3 | (nueva: el blueprint no la contempla) |
| **UT-2 Motor del lector** | Agrupación, punto rojo, cronómetro, modos manual y automático, PPM y PPM efectiva | 5 | (nueva: el blueprint no la contempla) |
| **UT-3 Perfiles, datos y respaldo** | Dexie, repositorio, perfiles, persistencia, exportar e importar, modo degradado | 4 | Unit 1 |
| **UT-4 Curso y comprensión** | Estructura de lecciones, ejercicios, mini test, resultados; unidades 0 y 1 | 6 | Unit 2 |
| **UT-5 Progreso y gamificación** | XP, racha, meta diaria, medallas, mapa del curso, mascota | 7 | Unit 3 |
| **UT-6 Unidades 2 y 3** | Retroceso bloqueado y grupos de 3 y 4 palabras | 8 | Unit 2 (ampliación) |
| **UT-7 Pulido y piloto** | Accesibilidad, privacidad, pruebas en dispositivos, piloto | 9 | (nueva) |

**Pista paralela de contenido:** la escritura de capítulos y preguntas avanza junto a las UT 4 y 6, con su propia validación (skills `escribir-capitulo` y `validar-contenido`, sección 8).

---

## 6. Flujo por lote y por Bolt

**[Decidido, D-42, 2026-12-31]** Los Bolts se agrupan en **lotes** (por lo general, uno por fase o media fase). Cada Bolt sigue siendo pequeño, con su plan, sus pruebas y su revisión, pero **Edson aprueba y prueba por lote**, y **solo un lote completo se fusiona a `main` y se publica**. Así hay un checkpoint 1, un checkpoint 2, un PR y una publicación por lote en lugar de por Bolt. Los lotes previstos están en [roadmap.md](roadmap.md), sección 5.

### 6.1 Pasos

| # | Paso | Responsable | Salida |
|---|---|---|---|
| 1 | **Plan del lote** | `@Planner` + Edson | Un archivo `docs/bolts/NNN-nombre.md` por cada Bolt del lote, con historias, contratos de datos y criterios de aceptación |
| 2 | **Checkpoint humano 1 (por lote)** | Edson | "Aprobado" o cambios, para todos los planes del lote a la vez. Sin aprobación no se toca código de producción |
| 3 | **Por cada Bolt, en orden:** pruebas, implementación y verificación | `@QA` + `@Builder` | `@QA` escribe las pruebas de los criterios **antes**, también las de navegador, pero no las corre; `@Builder` implementa en la **rama del lote**; queda en verde `npm run check:rapido` |
| 4 | **Por cada Bolt:** auditoría y commit | `@Reviewer` + `@Builder` | Hallazgos en bloqueantes y sugerencias; sin bloqueantes, **un commit por Bolt** en la rama del lote (el Bolt queda `Terminado`) |
| 5 | **Cierre técnico del lote** | `@QA` + arnés + `@Reviewer` | **Recién aquí corren las pruebas de navegador (Playwright)**: `npm run check` completo en verde una vez sobre todo el lote. Si algo falla, se corrige en la rama con un commit que diga a qué Bolt pertenece. Al final, una revisión del conjunto (puerta del lote) |
| 6 | **Checkpoint humano 2 (por lote)** | Edson | Prueba el lote completo en `localhost` con una lista de pasos ordenada por Bolt y autoriza el cierre |
| 7 | **Publicación** | Edson + CI | Un PR del lote a `main`; con el CI en verde se fusiona y se despliega a `dev`. Los Bolts pasan a `Cerrado` |

**Pruebas por etapa [Decidido, D-42, ajustada el 2026-12-31 a pedido de Edson]:** en cada Bolt solo corre `npm run check:rapido` (tipos, formato, pruebas unitarias y contenido, alrededor de un minuto). Las pruebas de navegador se escriben en cada Bolt, pero **solo se ejecutan al cerrar el lote, antes de publicar**. Así se avanza sin esperas. El costo es que un error que solo ve el navegador aparece al final del lote y no en su Bolt.

Variante [Decidido, D-31]: `@QA` escribe las pruebas de los criterios de aceptación **antes** de que `@Builder` implemente, de modo que el Builder trabaja contra pruebas que fallan.

Si en el checkpoint 2 Edson encuentra un problema, se corrige en la misma rama con un commit que diga a qué Bolt pertenece, y se vuelve a correr la puerta del lote. Si durante el lote aparece algo que cambia el alcance aprobado, se detiene y se le pregunta a Edson antes de seguir.

### 6.2 Checkpoints en lenguaje de Edson

Edson no programa y no quiere trabajo manual, así que los checkpoints se presentan **sin jerga y en una sola pantalla**:

- **Checkpoint 1 (plan del lote).** Claude entrega: (a) qué se va a construir en el lote y en cada Bolt, en dos o tres frases; (b) cómo se verá funcionando; (c) los criterios de aceptación en frases comprobables (en los archivos de cada Bolt); (d) **todas las decisiones** que hay que tomar en el lote, juntas; (e) los contratos de datos, plegados al final por si quiere verlos. Edson responde *aprobado* o indica cambios.
- **Checkpoint 2 (cierre del lote).** Claude entrega: (a) qué se hizo, Bolt por Bolt; (b) **pasos concretos para probarlo**, ordenados por Bolt (qué abrir, qué tocar, qué debe ocurrir); (c) el resultado del arnés en una tabla; (d) hallazgos del revisor. Edson responde *cerrar* o describe el problema.

El modelo de datos solo se vuelve a aprobar si el lote lo cambia.

### 6.3 Tamaño del Bolt y del lote

- **Bolt:** una o dos historias pequeñas; se puede terminar en horas o un día. Si necesita más de dos historias o toca más de una UT, se divide.
- **Lote:** de 3 a 7 Bolts que juntos dejan algo que Edson puede probar de punta a punta. Si un lote crece más, se parte.
- **No se funde nada a `main` que rompa el arnés**, y nunca un lote a medias: `main` y el sitio `dev` solo cambian con un lote completo y aprobado.
- **Un lote que cambia el esquema de datos** lleva sus pruebas de migración como cualquier Bolt (sección 10): los datos de los usuarios viven en el sitio publicado.

### 6.4 Registro

- `docs/bolts/README.md`: índice de lotes y Bolts con su estado.
- `docs/bolts/_plantilla.md`: plantilla del plan.
- Un archivo por Bolt: `NNN-nombre.md` (NNN correlativo), con el lote al que pertenece. Al terminar el Bolt se completa su resultado y se anota su commit; al publicar el lote se enlaza el PR.
- Rama: una por lote, `lote/<letra>-<nombre>` (por ejemplo, `lote/A-unidad-0`).

### 6.5 Definición de terminado

**Bolt terminado** (dentro del lote):
- Criterios de aceptación cumplidos y comprobados por pruebas.
- `npm run check:rapido` en verde (las pruebas de navegador se escriben, pero corren al cerrar el lote).
- Sin dependencias nuevas sin aprobación.
- Documentación actualizada si cambia una decisión, el modelo de datos o el comportamiento descrito en `docs/`.
- Revisor sin hallazgos bloqueantes; un commit en la rama del lote.

**Lote cerrado:**
- Todos sus Bolts terminados.
- `npm run check` completo en verde sobre el lote, en local y en el CI del PR.
- Aprobación de Edson (checkpoint 2) y fusión a `main`.

---

## 7. Agentes

El proyecto define cuatro roles. En Claude Code, un rol puede ejecutarse como **modo de la sesión principal** o como **subagente** (archivo en `.claude/agents/`). La elección depende de si necesita conversar con Edson y de si debe ser independiente.

| Rol | Objetivo | Dónde corre | Herramientas | Puede escribir en |
|---|---|---|---|---|
| **`@Planner`** | Traducir el Intent en UT, Bolts, historias, contratos y criterios de aceptación | **Sesión principal** (debe hacer preguntas a Edson; un subagente no puede) | Lectura, búsqueda, escritura de documentos | `docs/` |
| **`@Builder`** | Implementar el Bolt aprobado | **Sesión principal** | Todas | `src/`, `public/`, `scripts/`, configuración |
| **`@QA`** | Convertir los criterios en pruebas y buscar casos borde | **Subagente** `qa` | Lectura, escritura de pruebas, ejecutar el arnés | Solo archivos de prueba (`**/*.test.ts`, `e2e/`) |
| **`@Reviewer`** | Auditar el diff una vez el arnés está en verde | **Subagente** `reviewer`, de solo lectura | Lectura, búsqueda, `git diff`, ejecutar el arnés | Nada |

### 7.1 Reglas por rol

**`@Planner`**
- **No escribe código de implementación ni componentes de interfaz.** Sí puede escribir **contratos** (tipos e interfaces TypeScript, sin lógica) como bloques de código dentro del plan del Bolt; el Builder los lleva a `src/`.
- Antes de cerrar un plan, hace preguntas si hay ambigüedad en reglas de negocio (zonas horarias, día de gracia, enlaces).
- Exige la aprobación explícita de Edson antes de pasar a `@Builder`.

**`@Builder`**
- No modifica criterios de aceptación ni el alcance del Bolt.
- No añade dependencias ni servicios sin aprobación (lista de la sección 8.2).
- Todo acceso a IndexedDB pasa por `RepositorioProgreso`, tipado y tolerante a fallos.
- La lógica de XP, racha, desbloqueos y medallas va en **funciones puras** con reloj inyectado.

**`@QA`**
- Cobertura obligatoria en cada Bolt que corresponda:
  - primera visita sin perfil;
  - recarga con perfil existente;
  - varios perfiles en el mismo dispositivo;
  - cambio de día, de semana y de mes para la racha, y fecha que retrocede;
  - datos corruptos o versión desconocida en IndexedDB;
  - IndexedDB no disponible;
  - exportar → importar (ida y vuelta), archivo dañado, archivo de versión futura;
  - uso sin conexión tras la primera carga;
  - lector: posición del punto (grupos pares e impares, último grupo de 1 palabra), PPM y modo automático.
- **Nunca altera código de producción** para que una prueba pase: documenta el fallo y lo devuelve a `@Builder`.

**`@Reviewer`**
- Evalúa solo: (1) cumplimiento del Intent y de los criterios, (2) manejo seguro del estado local y casos borde del navegador, (3) simplicidad y legibilidad; además, **que nada salga del dispositivo** (privacidad).
- Clasifica en **Bloqueantes** (bugs, pérdida de datos locales, fuga de alcance, dato personal enviado fuera) y **Sugerencias**. Omite lo cosmético que cubre el linter.

### 7.2 Qué se hace cumplir de verdad

Las reglas escritas no se cumplen solas:

- **Subagentes:** se les limitan las herramientas en su definición (`reviewer` sin escritura; `qa` solo con permiso para archivos de prueba). Es la única restricción **técnica**.
- **Roles en la sesión principal** (`@Planner`, `@Builder`): se cumplen por convención y por los checkpoints; Claude declara el rol en uso al empezar cada paso.
- **Permisos y hooks** en `.claude/settings.json` pueden reforzar reglas concretas (por ejemplo, impedir escribir fuera de `docs/` mientras se planifica). **Evaluado en el Bolt 008 (2026-12-21): no se añaden hooks por ahora.** El arnés ya corre en CI y en cada cierre de Bolt, y un hook que ejecute `check:rapido` en cada parada resulta lento y ruidoso en las sesiones de planificación. Se reabre si se «olvida» correr el arnés (alternativa: un hook que solo corra cuando cambió `src/`).

Archivos a crear en UT-1: `.claude/agents/qa.md`, `.claude/agents/reviewer.md`, y las instrucciones de los modos `@Planner` y `@Builder` (en las skills o en `CLAUDE.md`).

---

## 8. Skills

Una skill es un procedimiento reutilizable que Claude carga cuando corresponde. Viven en `.claude/skills/<nombre>/SKILL.md`. Nombres en minúsculas con guiones.

| Skill | Cuándo se usa | Qué hace |
|---|---|---|
| **`intencion-a-bolts`** (del blueprint: `intent-to-bolts`) | Al empezar una UT o una nueva épica | Verifica el checklist de la sección 4, redacta o actualiza el Intent y genera el mapa de UT y Bolts numerados con historias y criterios |
| **`esquema-datos-local`** (del blueprint: `local-storage-schema`; renombrada porque aquí se usa IndexedDB) | Siempre que se cree o cambie una entidad persistente | Genera el esquema de Dexie con versión, validación (zod), serialización segura, **migración desde versiones previas**, recuperación ante corrupción y las funciones de exportar e importar respaldo ([plan-tecnico.md](plan-tecnico.md), sección 5.4) |
| **`motor-de-racha`** (del blueprint: `streak-engine`) | Al implementar o probar la racha | Cálculo determinista con fechas locales `AAAA-MM-DD`, **reloj inyectado** (`ahora: Date`), **día de gracia semanal** y **ignorar fechas que retroceden**, con pruebas de cambio de día, semana y mes |
| **`puerta-del-bolt`** (del blueprint: `bolt-gate-check`) | Al terminar una tarea de `@Builder` o `@QA` | Ejecuta `npm run check` y resume el resultado en una tabla de aprobación del Bolt |
| **`escribir-capitulo`** [Propuesta, propia del proyecto] | Al escribir un capítulo o un texto de test | Plantilla y reglas: 300 a 600 palabras, español neutro, género, personajes de continuidad, 3 o más preguntas de tipos distintos con distractores plausibles, sin promesas exageradas |
| **`validar-contenido`** [Propuesta, propia del proyecto] | Tras añadir o cambiar textos | Ejecuta el script de contenido: longitud, número de palabras, preguntas por texto, índice de legibilidad (Fernández-Huerta o INFLESZ) y equivalencia de los textos de test (±3 % de palabras, dificultad casi idéntica) |

### 8.1 Cuándo usar skill, agente o arnés

- **Arnés (script):** comprobaciones deterministas que siempre dan el mismo resultado (`npm run check`).
- **Skill:** procedimiento que Claude sigue con criterio (generar un esquema, planificar).
- **Agente:** tarea con **contexto propio e independencia** (revisar sin sesgo, probar sin tocar producción).

### 8.2 Dependencias aprobadas

El Builder solo puede usar las del stack decidido: `react`, `react-dom`, `react-router`, `zustand`, `dexie` (y `dexie-react-hooks`), `zod`, `vite-plugin-pwa` y las de desarrollo (`vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`, `@types/node`, `vitest`, `@playwright/test`, `fake-indexeddb`, `@biomejs/biome`). Las tres `@types/*` y `@vitejs/plugin-react` se aprobaron en el Bolt 006 (2026-12-18). `fake-indexeddb` pasa además a dependencia de la app en el Bolt 013 (2026-12-29), cargada solo en el modo temporal sin guardar. Cualquier otra requiere aprobación en el checkpoint 1. **Dexie no es un ORM**: es una capa fina sobre IndexedDB, y se acepta como excepción explícita al principio "sin ORMs".

---

## 9. Arnés de validación (harness)

Garantiza calidad sin revisión manual repetitiva. Se configura en UT-1.

### 9.1 Componentes

| Componente | Herramienta | Qué verifica |
|---|---|---|
| Tipos | `tsc --noEmit` | Integridad de modelos, perfil, lecciones y estado |
| Linter y formato | **Biome** (`biome check`) [Decidido; sustituye a ESLint + Prettier] | Consistencia y errores comunes, con una sola herramienta |
| Pruebas unitarias | **Vitest** (+ `fake-indexeddb`) | Lógica pura: agrupación y posición del punto, PPM, racha, XP, desbloqueos, evaluación de respuestas, migraciones, respaldo |
| Contenido | Script `scripts/validar-contenido` | Longitud, palabras, preguntas y equivalencia de los textos de test |
| Compilación | `vite build` | Que la app se construye para el sitio estático |
| Pruebas E2E | **Playwright** | Navegador limpio: primera visita, crear perfil, completar una lección, recargar y comprobar que progreso y racha persisten; sin conexión; exportar e importar |

### 9.2 Scripts de `package.json`

```json
{
  "scripts": {
    "typecheck": "tsc --noEmit",
    "lint": "biome check .",
    "test:unit": "vitest run",
    "test:contenido": "node scripts/validar-contenido.mjs",
    "build": "vite build",
    "test:e2e": "playwright test",
    "check:rapido": "npm run typecheck && npm run lint && npm run test:unit && npm run test:contenido",
    "check": "npm run check:rapido && npm run build && npm run test:e2e"
  }
}
```

- **`npm run check`** es el comando único de aceptación, como en el blueprint, e incluye E2E y compilación.
- **`npm run check:rapido`** es el bucle diario del Builder: sin E2E ni compilación, para no esperar minutos en cada cambio. Antes de cerrar un lote siempre se corre `check` completo.
- Los nombres de los scripts siguen la convención habitual de npm (en inglés).

### 9.3 Dónde corre

- **En local:** el Builder corre `check:rapido` mientras trabaja en cada Bolt, y `check` completo (con las pruebas de navegador) una sola vez al final del lote, antes del checkpoint 2.
- **En CI (GitHub Actions):** cada Pull Request ejecuta `npm run check` y `npm audit`; **sin verde no hay fusión** (el repositorio es público, así que GitHub puede imponerlo con la protección de la rama `main`).
- **Hooks de Claude Code:** evaluados y descartados por ahora (Bolt 008, ver sección 7).

### 9.4 Instalación en Windows

Playwright descarga navegadores (cientos de MB) la primera vez. Lo hace `npx playwright install` y lo ejecuto yo; Edson solo necesita Node.js.

---

## 10. Entorno y despliegue

[Decidido] **Hay un único sitio, llamado `dev`**; no hay staging ni producción separados. El detalle técnico está en [plan-tecnico.md](plan-tecnico.md), sección 4.4. Para AI-DLC significa:

- **Cerrar un lote = fusionar a `main` = desplegar a `dev`** (D-42; antes era por Bolt). Por eso el checkpoint 2 del lote es la última barrera antes de que lo vea cualquier usuario del piloto.
- El arnés completo (`npm run check`) en CI es obligatorio para fusionar.
- Los Bolts que cambian el esquema de datos exigen pruebas de migración con archivos de cada versión publicada, porque **los datos reales de los usuarios viven en este mismo sitio**.

---

## 11. Conciliación con el blueprint pegado

Se revisó el texto *Blueprint AI-DLC* contra las decisiones cerradas del proyecto. **Inconsistencias y cómo se resolvieron:**

| # | Gravedad | Inconsistencia | Resolución | Estado |
|---|---|---|---|---|
| 1 | Alta | El blueprint describe **otra app**: lecciones tipo Duolingo con `?deck=` y `?lesson=`, ejercicios genéricos y `Hearts`. Este proyecto es un **curso de lectura** (unidades 0 a 8, lector con punto rojo, PPM) sin mazos ni corazones. | Se adoptan el proceso y los roles, no el dominio. Se descartan `deck`, `Hearts` y la penalización al fallar (sección 4.3) | Resuelto |
| 2 | Alta | Las "Units" del blueprint **omiten el núcleo del producto**: el motor del lector, el cronómetro y las reglas de PPM. Tampoco contemplan la base del proyecto, ni el contenido, ni el piloto | Se redefinen las UT (sección 5), con UT-1 y UT-2 nuevas y una pista paralela de contenido | Resuelto |
| 3 | Alta | **Idioma del código.** El blueprint pide código en inglés "o consistente"; el proyecto ya documenta identificadores en español (`perfiles`, `sesiones`, `calcularXP`, `RepositorioProgreso`, carpetas `motor`, `servicios`) | Se mantiene español **sin tildes ni eñes** en identificadores. Excepciones: convenciones de librerías (`useX`), scripts npm y archivos de configuración | **Confirmado** (2026-12-08) |
| 4 | Media | **Colisión de términos:** "Unit" del blueprint choca con las "Unidades" del curso, y hay tres niveles (Fases, UT, Bolts) | Vocabulario fijo en la sección 2: "Unidad" es del curso; "UT" es de trabajo | Resuelto |
| 5 | Media | El blueprint dice `localStorage` o IndexedDB y una skill llamada `local-storage-schema`. El proyecto decidió **IndexedDB con Dexie** | Skill renombrada a `esquema-datos-local`; criterio unificado en IndexedDB | Resuelto |
| 6 | Media | **Linter:** el blueprint propone Biome o ESLint; el plan decía ESLint + Prettier | Se propone **Biome** (una sola herramienta, menos dependencias, coherente con la simplicidad). Cambia una fila `[Propuesta]` del plan | **Confirmado** (2026-12-08) |
| 7 | Media | El blueprint dice que `@Planner` **no escribe código** pero debe producir **contratos TypeScript**, que son código | Los contratos se escriben solo como bloques en el plan del Bolt, sin lógica; el Builder los lleva a `src/` | Resuelto |
| 8 | Media | `@Planner` debe **hacer preguntas** y pedir aprobación, pero un subagente de Claude Code **no puede conversar con Edson** | `@Planner` y `@Builder` corren en la sesión principal; solo `@QA` y `@Reviewer` son subagentes (sección 7) | Resuelto |
| 9 | Media | "Adopta uno de estos roles" implica que son modos de una sola sesión, pero el pedido es "trabajar con agentes". La separación de roles **no se hace cumplir** si todo corre en la misma sesión | Se distingue qué roles son subagentes con herramientas limitadas (único control técnico) y cuáles son convención (sección 7.2) | Resuelto, con la limitación declarada |
| 10 | Media | **Dos checkpoints humanos por Bolt**, con Bolts de horas, cargan mucho a un propietario que no quiere trabajo manual, y el checkpoint 1 pide aprobar "interfaces" y "modelo de datos" | Checkpoints en lenguaje claro, una pantalla, con pasos concretos para probar (sección 6.2); el modelo de datos solo se reaprueba si cambia | Resuelto; **confirmado** (2026-12-08) |
| 11 | Media | `npm run check` incluye E2E con navegadores: lento para el bucle diario. Además faltan en el arnés cosas del plan: **validación de contenido**, **compilación**, `npm audit`, pruebas **sin conexión** y de **respaldo** | Se añaden `check:rapido`, `test:contenido`, `build` y `npm audit` en CI (sección 9) | Resuelto |
| 12 | Media | **Entorno único `dev`:** en la documentación original no había staging, pero cada fusión llegará a los usuarios del piloto. Además **IndexedDB pertenece al origen (la URL)**: si luego se cambia el nombre del sitio, los usuarios **pierden sus datos** salvo que importen su respaldo | Se documenta en [plan-tecnico.md](plan-tecnico.md), 4.4. **Hay que fijar el nombre definitivo (P-01) antes de invitar al piloto** | **Necesita tu decisión (P-01)** |
| 13 | Baja | La lista de cobertura de `@QA` incluye "acceso mediante link con parámetros" y "datos corruptos en `localStorage`", y omite lo propio de este proyecto (lector, respaldo, sin conexión, racha con día de gracia) | Lista de `@QA` reescrita (sección 7.1) | Resuelto |
| 14 | Baja | `skill:streak-engine` no contempla el **día de gracia semanal** ni las **fechas que retroceden**, ya decididos | Añadidos a `motor-de-racha` | Resuelto |
| 15 | Baja | El blueprint ignora la fase *Operations* del AI-DLC original | Se reduce a despliegue estático a `dev` y piloto (sección 10) | Resuelto |
| 16 | Baja | El bloque de `package.json` pegado **no está cerrado** (faltan las llaves finales) | Corregido en la sección 9.2 | Resuelto |
| 17 | Baja | El blueprint restringe "ORMs"; Dexie podría leerse como uno | Excepción explícita en la sección 8.2 | Resuelto |
| 18 | Baja | En el flujo, `@QA` escribe pruebas **después** del Builder, lo que invita a ajustar las pruebas al código | QA escribe las pruebas primero (sección 6.1) | **Confirmado** (2026-12-08) |

---

## 12. Qué se crea y cuándo

| Qué | Cuándo | Responsable |
|---|---|---|
| `docs/ai-dlc.md`, `docs/bolts/` | Ya creados | Claude |
| Actualización de `CLAUDE.md` con las reglas de AI-DLC | Ya hecha | Claude |
| Proyecto Vite, `package.json` con los scripts, Biome, Vitest, Playwright, CI | UT-1 (fase 3) | Claude |
| `.claude/agents/qa.md` y `.claude/agents/reviewer.md` | UT-1 | Claude |
| `.claude/skills/`: `puerta-del-bolt` e `intencion-a-bolts` | UT-1, Bolt 006 (hecho) | Claude |
| `.claude/skills/`: `esquema-datos-local` | Antes del primer Bolt de la fase 4 (UT-3): creada en el Bolt 009 | Claude |
| `.claude/skills/`: `escribir-capitulo` y `validar-contenido` | Al empezar la fase 6 (UT-4) | Claude |
| `.claude/skills/`: `motor-de-racha` | Antes de la fase 7 (UT-5) | Claude |
| Primer Bolt planificado con `@Planner` | Al terminar UT-1 | Claude plan, Edson aprueba |
