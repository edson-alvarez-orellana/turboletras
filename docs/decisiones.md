# Registro de decisiones

Fuente única del estado de las decisiones del proyecto. Para cada decisión: lo que se eligió, las alternativas con sus pros y contras, y el motivo.

Última revisión: 2026-12-07.

> **Cambio de rumbo (D-21):** el proyecto es de investigación sin fines de lucro y con pocos usuarios, y debe costar cero sin depender de ningún plan. Se descartaron las cuentas con correo y Supabase en favor de **datos locales en el dispositivo**. Eso dejó sin efecto varias decisiones previas (sección 3). El diseño con nube se conserva como plan B en [referencia/plan-b-nube.md](referencia/plan-b-nube.md).

---

## 1. Decisiones vigentes

| # | Tema | Decisión | Fecha |
|---|---|---|---|
| D-00 | Plataforma | PWA mobile-first, un solo código web; Capacitor después si hay tracción | Diseño inicial |
| D-00 | Estilo y público | Amigable, tipo Duolingo, gamificado; desde 10 años y jóvenes | Diseño inicial |
| D-00 | Géneros | Misterio, Aventura, Ciencia ficción suave y Mezclar (por defecto) | Diseño inicial |
| D-00 | Guía | Solo punto rojo, sin subrayado | Diseño inicial |
| D-00 | Tests | Texto fijo equivalente, sin guía | Diseño inicial |
| D-00 | Forma de trabajo | Claude genera archivos y código; Edson solo hace lo que únicamente él puede (cuentas, aprobar despliegues) | Diseño inicial |
| D-01 | Framework | **React + Vite + TypeScript**, con npm | 2026-12-07 |
| D-02 | Estilos | **CSS con variables + CSS Modules** | 2026-12-07 |
| D-03 | Estado | **Zustand** para la interfaz y **Dexie** para los datos (se descarta TanStack Query: no hay servidor) | 2026-12-07 |
| D-06 | Alcance de la primera versión | **Unidades 0 a 3**, piloto cerrado de 10 a 20 personas | 2026-12-07 |
| D-07 | Offline | **Todo funciona sin conexión**: el contenido va dentro de la app | 2026-12-07 |
| D-08 | Lógica de negocio | **Funciones puras en el cliente** (XP, racha, desbloqueos, medallas), con pruebas | 2026-12-07 |
| D-09 | Contenido | **Todo dentro de la app** (archivos versionados), cargado por unidad | 2026-12-07 |
| D-10 | Mascota | **Zorro curioso con lupa**, dibujado en SVG (4 expresiones). Nombre por elegir | 2026-12-07 |
| D-11 | Punto rojo | **Fuera en tests y reto final; opcional en práctica libre** con botón de ayuda | 2026-12-07 |
| D-12 | Racha | **1 día de gracia por semana** | 2026-12-07 |
| D-13 | Idioma de los textos | **Español neutro**, sin regionalismos marcados; precisado por D-29: léxico latinoamericano sudamericano con tuteo | 2026-12-07 |
| D-14 | Hosting | **Cloudflare Pages** (URL `*.pages.dev`) | 2026-12-07 |
| D-20 | App nativa | Después, con Capacitor, solo si hay tracción | 2026-12-07 |
| D-21 | **Datos y cuentas** | **Datos locales (IndexedDB), sin servidor, sin correo, sin planes** | 2026-12-07 |
| D-22 | Respaldo | **Respaldo en archivo: exportar e importar el progreso** (JSON versionado y validado, sin servidor). Reemplaza la decisión inicial de "sin respaldo". Detalle en [plan-tecnico.md](plan-tecnico.md), sección 5.4 | 2026-12-07 |
| D-23 | Perfiles | **Varios perfiles por dispositivo**: apodo y avatar, sin contraseña ni correo | 2026-12-07 |
| D-24 | Datos de estudio | **No se recogen**: es solo uso personal | 2026-12-07 |
| D-25 | Analítica y errores | **Sin herramientas de terceros** (consecuencia de D-21) | 2026-12-07 |
| D-26 | Fuentes tipográficas | **Alojadas en la propia app** (Nunito y Literata, licencia libre) | 2026-12-07 |
| D-27 | Entornos | **Un único sitio, llamado `dev`**; sin staging ni producción separados. Cada fusión a `main` se despliega a `dev`. Detalle y consecuencias en [plan-tecnico.md](plan-tecnico.md), sección 4.4 | 2026-12-08 |
| D-28 | Método de desarrollo | **AI-DLC**: Bolts cortos, dos checkpoints humanos, roles `@Planner`, `@Builder`, `@QA` y `@Reviewer`, skills del proyecto y arnés `npm run check`. Detalle en [ai-dlc.md](ai-dlc.md) | 2026-12-08 |
| D-29 | Idioma | **Español latinoamericano (el de Sudamérica, con Bolivia como referencia)** en la interfaz, los textos y la documentación: tuteo y sin peninsularismos (nada de "vosotros", "ordenador", etc.). **Código en español sin tildes ni eñes**, salvo convenciones de librerías (`useX`), scripts npm y archivos de configuración | 2026-12-08 |
| D-30 | Linter y formato | **Biome** (una sola herramienta) en lugar de ESLint + Prettier | 2026-12-08 |
| D-31 | Checkpoints y pruebas | **Dos checkpoints humanos por Bolt** y **QA escribe las pruebas antes de que se implemente** el Bolt. **Ajustada por D-42:** los checkpoints pasan a ser por lote; QA sigue escribiendo las pruebas antes de cada Bolt | 2026-12-08 (ajustada 2026-12-31) |
| D-32 | Enlace de entrada y recuperación | El enlace **no usa parámetros** (cualquier `?leccion=…` se ignora en el MVP). Si IndexedDB no está disponible o está corrupto, hay un **modo de recuperación que no borra nada automáticamente** ([ai-dlc.md](ai-dlc.md), 4.1 y 4.2) | 2026-12-08 |
| D-33 | Lección completada | Requiere terminar la lectura, responder el mini test **y alcanzar una nota mínima**; si no, **se repite** con otro texto. El valor del umbral: 3 de 5 (D-43) | 2026-12-08 |
| D-34 | Catálogo de juegos del MVP | **21 juegos** para las unidades 0 a 3: los 18 de [juegos-y-ejercicios.md](juegos-y-ejercicios.md) más J-L.1 (Mitad de la palabra), J-L.2 (Palabras con huecos) y J-L.9 (Cuento en columna), de los libros de referencia. J-L.3, J-L.5, J-L.6 y J-L.7 van a versiones posteriores; J-L.4, J-L.8 y J-L.10 quedan fuera por ahora. Si el MVP pesa demasiado, J-L.1, J-L.2 y J-L.9 pasan a la versión siguiente. **Reabierta el 2026-12-17 a pedido de Edson:** J-L.2 sube al MVP (antes era versión posterior, Unidad 6); se ubica en la **Unidad 3** junto a J-L.1 (ambos son "imágenes de palabras") y reutiliza la capacidad de tapar partes del texto de J-L.1. El uso del contexto de la Unidad 6 (J-6.1) sigue en su lugar | 2026-12-11 (ajustada 2026-12-17) |
| D-35 | Hoja de ruta con diseño primero | Se añaden las fases 1 (identidad y guía de estilo) y 2 (maqueta navegable responsive) **antes** de programar; la base del proyecto pasa a la fase 3 con la página de entrada visible; los perfiles (fase 4) van antes del motor del lector (fase 5). Detalle en [roadmap.md](roadmap.md) y dirección visual en [diseno-ui.md](diseno-ui.md) | 2026-12-11 |
| D-36 | Nombre de trabajo de la app | **TurboLetras**, de forma **provisional** (P-01 sigue abierto hasta comprobar que no exista otra marca igual y confirmar que "Turbo" no promete velocidad extrema; el lema compensa: "Lee mejor, jugando") | 2026-12-11 |
| D-37 | Identidad visual (fase 1) | **Paleta C (Violeta con turquesa)**, mascota zorro con lupa llamada **Safy**, lema **"Lee mejor, jugando."**, nombre de trabajo TurboLetras (provisional, D-36). Aprobado por Edson al cerrar el Bolt 001. Detalle en [diseno-ui.md](diseno-ui.md) | 2026-12-12 |
| D-38 | Pantallas y flujo (fase 2) | **Maqueta navegable de 27 pantallas aprobada** (Bolts 002 a 005): entrada y perfiles, punto de partida, ruta, lección, lector, resultados, logros, perfil, ajustes, respaldo, privacidad y borrar perfil. Detalle en [diseno-ui.md](diseno-ui.md) 5.8 y en cada Bolt. **P-09 sigue abierta** hasta que Edson confirme el lector antes de la fase 5 | 2026-12-18 |
| D-39 | Despliegue y publicación (Bolt 008) | **Repositorio público en GitHub** (cuenta personal, historial sin el correo del trabajo). **CI en GitHub Actions** con solo acciones oficiales `actions/*`, sin secretos. **Cloudflare Pages compila y publica con su integración nativa con GitHub** (sin tokens guardados) en un único sitio: **Cloudflare Workers con archivos estáticos** (el panel de Cloudflare ya no ofrece Pages como opción principal), proyecto `turboletras`, con `wrangler.jsonc` en el repositorio, `preview_urls` desactivado y comando de despliegue `npx wrangler deploy`. La dirección es **`https://turboletras.lee-mejor.workers.dev`** (subdominio de la cuenta `lee-mejor`, neutro y sin datos personales; no `*.pages.dev`). Cabeceras de seguridad en `public/_headers` (CSP restrictiva, `noindex` durante el piloto). PWA con `vite-plugin-pwa` 1.1.0 en modo «preguntar» (la persona decide cuándo actualizar). Hooks de Claude Code descartados por ahora. El nombre del sitio puede cambiar sin pérdida de datos **solo hasta la fase 4**; después, cambiar la URL implica que los usuarios importen su respaldo | 2026-12-21 |
| D-40 | Agrupación, punto y renglones del lector (P-09) | **Confirmada la propuesta de [motor-lector.md](motor-lector.md), secciones 2.1 a 2.5:** grupos por peso visual con tope de 18, 22 y 26 caracteres (saltos 2, 3 y 4), palabras funcionales unidas a la siguiente, palabras largas solas, fronteras duras de oración y diálogo; **punto en el centro visual del grupo**; **composición fija de renglones** hecha por la app (32 caracteres con letra normal, 40 con pequeña, 26 con grande), igual en todos los dispositivos, que solo escalan la letra; tiempo del modo automático repartido por peso y pausas. Los valores numéricos son iniciales y se calibran con el piloto. La fase 5 se divide en tres Bolts (014 agrupación y renglones, 015 punto y modo manual, 016 modo automático y resultados) | 2026-12-29 |
| D-41 | Palabra de contenido suelta en la agrupación (ajusta D-40) | Al probar el Bolt 014, Edson vio con salto 2 grupos como `idea | en la cabeza` y `hora | en que`, y pidió `idea en | la cabeza` y `hora en que`. **Nueva regla 8 de [motor-lector.md](motor-lector.md), sección 2.2, con prioridad sobre la regla 4:** una palabra de contenido que queda sola se lleva las funcionales del grupo siguiente, hasta el peso N. Le deja al menos una a la palabra que viene después (salvo que la funcional cierre en coma) y no se lleva conjunciones ni relativos. Con los saltos 3 y 4 el texto de Mateo no cambia. Cambia el ejemplo de referencia | 2026-12-29 |
| D-42 | Trabajo por lotes (ajusta D-27, D-28 y D-31) | A pedido de Edson, para ahorrar tiempo: los Bolts se agrupan en **lotes** (por lo general, uno por fase; la fase 6 en dos). Edson aprueba todos los planes del lote juntos (checkpoint 1), cada Bolt se implementa, se prueba y se revisa y queda en un commit en la rama del lote, el arnés completo corre una vez al final y Edson prueba el lote completo en local (checkpoint 2). **Solo un lote completo se fusiona a `main` y se publica en `dev`.** Lotes previstos hasta el piloto: A (fase 6, Unidad 0), B (fase 6, Unidad 1), C (fase 7), D (fase 8) y E (fase 9). **Ajuste del mismo día, también a pedido de Edson:** en cada Bolt solo corre la verificación rápida (`check:rapido`); las pruebas de navegador se escriben en cada Bolt, pero se ejecutan una sola vez, al cerrar el lote y antes de publicar. Detalle en [ai-dlc.md](ai-dlc.md), sección 6, y [roadmap.md](roadmap.md), sección 5 | 2026-12-31 |
| D-43 | Nota mínima y repetición de lecciones (P-08; lote B) | Una lección de lectura se completa con **3 de 5 (60 %)** de comprensión **y una lectura fiable** (constante `NOTA_MINIMA_PCT`). Si no se llega, se repite **sin límite** y siempre con otro texto (rotación por intento); desde el **segundo fallo** se muestra una ayuda («Lee un poco más despacio…»). Si el orden de los textos cambia (otro género en «Mi meta»), el intento siguiente tampoco repite el texto recién fallado (checkpoint 2 del lote B). Nunca se salta una lección y una completada no vuelve atrás. Las lecciones sin preguntas sobre un texto (hábitos, meta, «Encuentra tu renglón», «Dedo y lápiz») no tienen nota mínima. El 80 % queda para el repaso de la unidad (más adelante). Detalle: [bolts/020-luciernaga-y-nota-minima.md](bolts/020-luciernaga-y-nota-minima.md) | 2026-12-31 |
| D-44 | Esquema versión 2 y respaldo versión 2 (lote C) | Para guardar los resultados de «Encuentra tu renglón» y «Dedo y lápiz» (y contar sus minutos en la meta diaria) se agrega la tabla `resultados_juego`: la base pasa a la **versión 2** (solo agrega la tabla, sin transformar datos) y el archivo de respaldo a `version_formato: 2`. Los respaldos **versión 1 se siguen importando**. Exige prueba de migración con una base v1 real, porque hay un único entorno con datos de usuarios. Detalle: [bolts/024-meta-diaria-y-juegos.md](bolts/024-meta-diaria-y-juegos.md) | 2027-01-01 |

---

## 2. Análisis de las decisiones vigentes

### D-21 Datos y cuentas (la decisión que cambió el plan)

| Opción | Pros | Contras |
|---|---|---|
| **Datos locales en el dispositivo (elegida)** | Gratis para siempre; sin dependencia de planes ni pausas; sin cuentas, correo, dominio ni SMTP; **no se recogen datos de menores**; funciona sin conexión | El progreso no viaja entre dispositivos; si se borra el navegador sin respaldo, se pierde |
| Perfil anónimo en Supabase | Datos en la nube sin correo | Depende del plan gratuito y su pausa por inactividad; si se pierde el dispositivo, se pierde el acceso |
| Backend propio gratis (Cloudflare Workers + D1) | Nube a costo cero a esta escala | También es un plan que puede cambiar; hay que programar y mantener un backend |
| Cuentas por email con Supabase (diseño original) | Progreso en cualquier dispositivo | Exige dominio, SMTP y plan de Supabase; datos de menores; contradice "gratis siempre" |

**Motivo:** el proyecto es de investigación sin fines de lucro, con pocos usuarios; el usuario quiere abrir la app desde su dispositivo y solo crear un perfil.
**Consecuencia:** arquitectura local-first con repositorio como interfaz, para poder añadir nube después sin reescribir las pantallas.

### D-22 Respaldo

La primera decisión fue "sin respaldo"; el mismo día se cambió por **respaldo en archivo**, porque perder el progreso por borrar el navegador o cambiar de equipo era el mayor costo de la arquitectura local.

| Opción | Pros | Contras |
|---|---|---|
| **Exportar e importar archivo JSON (elegida)** | Respaldo y cambio de dispositivo **sin servidor ni costo**; el usuario decide dónde guardarlo; el formato es legible y versionable | Depende de que el usuario lo haga (se mitiga con recordatorio) |
| Sin respaldo (decisión inicial) | Lo más simple; menos pantallas | Se pierde el progreso al borrar datos del navegador o cambiar de equipo |
| Código de texto copiable en vez de archivo | Se pega en un mensaje | El historial completo es demasiado largo para un código; frágil |
| Sincronización en la nube | Automática | Exige servidor y plan; descartada por D-21 |

**Decisiones de diseño del respaldo**
- **Alcance:** un perfil o todos los de un dispositivo. Incluye perfil, configuración, progreso, sesiones, respuestas y medallas.
- **Formato:** JSON con `version_formato` y `version_esquema`, y una huella SHA-256 que detecta archivos dañados o cortados. Sin cifrado: no contiene información sensible.
- **Importar:** se valida todo (tamaño, estructura, huella, versión) **antes de escribir**, se muestra un resumen, y se aplica en una sola transacción.
- **Si el perfil ya existe:** *reemplazar* (con advertencia si el archivo es más antiguo que el progreso local), *guardar como copia* u *omitir*.
- **No se fusionan progresos** de dos dispositivos (conflictos de XP, racha y sesiones difíciles de explicar a un niño). Queda como mejora futura.
- **Recordatorio** discreto cuando no hay respaldo o es antiguo, desactivable en Ajustes.
- **Entrega:** hoja de compartir del sistema cuando exista y descarga directa como alternativa; hay que probar ambas en iOS instalada y sin instalar.

**Mitigaciones que se mantienen:** aviso al crear el perfil, almacenamiento persistente (`navigator.storage.persist()`) y recomendar instalar la PWA, porque Safari en iOS puede borrar los datos de sitios no instalados tras un tiempo sin uso.
### D-23 Perfiles

| Opción | Pros | Contras |
|---|---|---|
| **Varios perfiles por dispositivo (elegida)** | Sirve para tablets compartidas (hermanos, aula); cada uno con su progreso y racha | Sin contraseña, cualquiera puede abrir cualquier perfil |
| Un solo perfil por dispositivo | Más simple | No sirve para equipos compartidos |

### D-24 Datos de estudio

| Opción | Pros | Contras |
|---|---|---|
| **No recoger datos (elegida)** | Sin servidor ni consentimientos; privacidad total | No hay datos para investigar |
| El participante exporta y envía su archivo | Sin servidor, con consentimiento claro | Depende de que cada uno lo envíe |
| Envío automático anónimo | Datos sin esfuerzo | Requiere servidor y un consentimiento serio con menores |

### D-01 Framework

| Opción | Pros | Contras |
|---|---|---|
| **React + Vite + TS (elegida)** | Ecosistema enorme; Capacitor y PWA sin fricción | Algo más pesado que las alternativas |
| Preact + Vite | Muy ligero (~3 KB), misma API | Algunas librerías de React necesitan compatibilidad |
| Svelte | Código compacto y rápido | Ecosistema menor |
| HTML/JS puro | Sin compilación; ya hay prototipo | Inmanejable con rutas, perfiles y lecciones; sin tipos |
| Next.js | SSR y SEO | Innecesario; complica el despliegue estático y Capacitor |

### D-02 Estilos

| Opción | Pros | Contras |
|---|---|---|
| **CSS variables + CSS Modules (elegida)** | Sin dependencias; estilo propio tipo juego; reutiliza el tema del prototipo | Más CSS a mano |
| Tailwind | Maquetación rápida | Requiere configuración y reescribir el tema |
| Librería de componentes (MUI, Chakra) | Componentes listos | Aspecto genérico y peso alto |

### D-03 Estado y datos

| Opción | Pros | Contras |
|---|---|---|
| **Zustand + Dexie (elegida)** | Mínimo para el estado del lector; Dexie da consultas reactivas sobre IndexedDB | Dos librerías pequeñas |
| TanStack Query + Zustand (elección previa) | Caché de servidor | Sin servidor no aporta nada |
| Redux Toolkit | Muy estándar | Demasiado código |
| Solo React Context | Sin dependencias | Re-renderizados innecesarios en el lector |

### D-06 Alcance de la primera versión

| Opción | Pros | Contras |
|---|---|---|
| **Unidades 0 a 3 (elegida)** | Cubre el núcleo (lector, regresiones, campo visual); ~20 textos; se prueba pronto con usuarios reales | Aún sin comprensión activa, vocabulario ni reto final |
| Unidades 0 y 1 | Muy rápido | El curso se ve incompleto |
| Las 9 unidades | Producto entero | Meses de contenido sin retroalimentación |

### D-07 y D-09 Offline y contenido

Con datos locales y contenido dentro de la app, **todo funciona sin conexión** tras la primera carga. El contenido se carga por unidad para no inflar la descarga inicial. Las respuestas correctas viajan en el código, lo que es aceptable porque no hay ranking ni nada que proteger.

### D-08 Lógica de negocio

Funciones puras en TypeScript (`calcularXP`, `actualizarRacha`, `desbloquearSiguiente`, `evaluarMedallas`), probadas con Vitest. Alternativas descartadas: funciones SQL y Edge Functions (exigen servidor).

### D-10 Mascota

| Opción | Pros | Contras |
|---|---|---|
| **Zorro con lupa (elegida)** | Curiosidad y astucia, encaja con el misterio; original | Hay que dibujarlo (lo genero yo en SVG) |
| Búho | Asociado a la lectura | Demasiado parecido a Duolingo |
| Robot pequeño | Neutral, encaja con ciencia ficción | Menos cálido para los de 10 años |
| Sin mascota | Menos trabajo | Pierde calidez |

Nombre elegido: **Safy** (2026-12-12, D-37).

### D-11 Retirar el punto rojo

| Opción | Pros | Contras |
|---|---|---|
| **Fuera en tests y reto; opcional en práctica (elegida)** | Tests válidos; sin dependencia de la guía | Algunos querrán conservarlo |
| Mantenerlo siempre | Más cómodo | Tests contaminados; no se transfiere al papel |
| Retirarlo del todo al final | Objetivo claro | Quita una ayuda válida |

### D-12 Día de gracia

| Opción | Pros | Contras |
|---|---|---|
| **1 por semana (elegida)** | Menos abandono por una falta | Lógica algo más compleja |
| Sin gracia | Más simple | Una falta rompe la racha |
| Reparable con XP | Da uso al XP | Complica la economía |

### D-13 Idioma de los textos

| Opción | Pros | Contras |
|---|---|---|
| **Español neutro (elegida)** | Llega a todo el público; la dificultad es igual para todos | Menos color local |
| Español de Bolivia | Más natural para el público boliviano | Excluye o desconcierta a otros países |
| Neutro con toques locales | Cercanía | Exige más cuidado al escribir |

### D-14 Hosting

| Opción | Pros | Contras |
|---|---|---|
| **Cloudflare Pages (elegida)** | Gratis, **ancho de banda ilimitado**, 500 compilaciones al mes ([límites](https://developers.cloudflare.com/pages/platform/limits)) | Cloudflare orienta Pages hacia Workers; el panel puede cambiar |
| Netlify | Buena experiencia de despliegue | Los límites gratuitos han cambiado |
| Vercel | Excelente con Next.js | Plan gratuito para uso no comercial; sin ventaja para un sitio estático |

Como el sitio es estático, **migrar a GitHub Pages u otro hosting toma minutos**: no hay dependencia real de ningún plan. **Ojo:** migrar de hosting cambia la URL, y con ella el origen de IndexedDB; los usuarios tendrían que importar su respaldo (ver D-27 y P-01).

### D-27 Un único entorno (`dev`)

| Opción | Pros | Contras |
|---|---|---|
| **Un solo sitio `dev` (elegida)** | Simple de mantener; costo cero; sin configuración duplicada; adecuado para un piloto pequeño | Cada fusión llega a los usuarios; no hay dónde fallar sin consecuencias; los datos reales viven en el mismo sitio que se está desarrollando |
| `dev` y `prod` | Se puede probar antes de publicar | Doble despliegue y doble URL: los datos de IndexedDB no se comparten entre sitios |
| Vistas previas por Pull Request | Probar en celular real antes de fusionar, sin mantener otro entorno | Cloudflare las crea automáticamente; se desactivaron para respetar "un solo sitio", pero pueden activarse en un Bolt concreto |

**Mitigaciones:** arnés completo en CI, checkpoint 2 humano, reversión rápida, pruebas de migración antes de tocar el esquema y fijar el nombre definitivo antes del piloto.

### D-28 Método de desarrollo (AI-DLC)

| Opción | Pros | Contras |
|---|---|---|
| **AI-DLC con Bolts, roles y arnés (elegida)** | Cambios pequeños y verificables; la documentación y las pruebas se mantienen al día; Edson valida en puntos claros | Más disciplina y más pasos de aprobación que "pedir y programar" |
| Desarrollo libre con IA | Más rápido al inicio | Se acumula deuda y cambios sin pruebas ni documentación |

El texto del blueprint que aportó Edson se conciliará con las decisiones del proyecto; las inconsistencias y su resolución están en [ai-dlc.md](ai-dlc.md), sección 11.

---

## 3. Decisiones que dejaron de aplicar por D-21

| # | Tema | Qué se había propuesto | Estado |
|---|---|---|---|
| D-04 | Entornos de Supabase (dev y prod) | 2 proyectos y Supabase CLI | Sin efecto: no hay Supabase. Los entornos se rigen ahora por D-27 (un único sitio `dev`) |
| D-05 | Acceso por email | OTP de 6 dígitos | Sin efecto: no hay cuentas |
| D-15 | Dominio propio | Comprar un `.com` | Sin efecto: no hay SMTP; se usa `*.pages.dev`. Un dominio propio es opcional y futuro |
| D-16 | SMTP | Resend | Sin efecto |
| D-17 | Plan de Supabase y pausa | Gratis con tarea semanal | Sin efecto |
| D-19 | Edad y consentimiento | Piloto cerrado, revisión legal por país | **Muy reducida**: al no recogerse datos, el riesgo baja mucho. Se mantiene un aviso de privacidad breve. Si algún día se añade nube, se vuelve a analizar (ver [referencia/plan-b-nube.md](referencia/plan-b-nube.md)) |

El análisis completo de esas opciones se conserva en [referencia/plan-b-nube.md](referencia/plan-b-nube.md).

---

## 4. Pendientes menores (no bloquean el código)

| # | Tema | Cuándo | Quién |
|---|---|---|---|
| P-01 | Nombre definitivo de la app (el actual, "Lectura Veloz", es de trabajo y choca con la idea de no prometer velocidad extrema). Alternativas: *Lectura Ágil*, *Lee Mejor*, *Lupa*, *Ritmo*. Afecta al nombre de la PWA y a la URL `*.pages.dev`. **Con un único sitio `dev`, cambiar la URL después hace que los usuarios pierdan sus datos visibles** (IndexedDB es por origen); hay que fijarlo **antes de invitar al piloto** | **Fase 1** (identidad), antes de la maqueta | Edson |
| P-06 | ~~Confirmar los puntos del blueprint~~ **Resuelto el 2026-12-08** (D-29 a D-31) | — | — |
| P-07 | ~~Enlace de entrada, lección completada y modo de recuperación~~ **Resuelto el 2026-12-08** (D-32 y D-33) | — | — |
| P-09 | ~~Cómo se agrupan las palabras y dónde va el punto~~ **Resuelto el 2026-12-29** (D-40) | — | — |
| P-10 | **Qué técnicas del método ILVEM y qué juegos entran.** Propuesta: [juegos-y-ejercicios.md](juegos-y-ejercicios.md) (18 juegos para el MVP de las unidades 0 a 3, incluida la **Pirámide** aportada por Edson; el resto, en versiones posteriores). **Decidido (D-34): el catálogo del MVP y la ubicación de los juegos de los libros.** Falta confirmar: (2) **confirmado por Edson el 2026-12-31 (lote A, Bolt 019)**: se **reduce la vocalización visible** (labios, murmullo) pero **no se intenta eliminar la voz interna** (se lleva a voz por frases), y que **no se usa la idea de hemisferios derecho e izquierdo** ni la promesa de triplicar la velocidad; (3) el nuevo tipo de pregunta `critica`; (4) **se sigue con el resumen** como fuente (decidido el 2026-12-11) y Edson aportará ejemplos de ejercicios, que se anotan en [metodo-ilvem.md](metodo-ilvem.md), sección 7; (5) que ILVEM se cite solo en la documentación, sin usar el nombre en la app; y (6) **decidido**: ubicación de los 10 juegos de los libros ([libros-de-referencia.md](libros-de-referencia.md)); del libro de Campayo solo se revisan los ejemplos que aportó Edson (el PDF es un escaneo y no se lee completo). Como referencia para P-08, el primer libro da por válida una lectura con 3 de 5 aciertos (umbral bajo). La fuente es un resumen de segunda mano, con el libro y su estructura **sin verificar** ([metodo-ilvem.md](metodo-ilvem.md)) | Antes de la fase 6 (UT-4, curso y comprensión) | Edson |
| P-08 | ~~Nota mínima de comprensión~~ **Resuelto el 2026-12-31** (D-43) | — | — |
| P-02 | ~~Nombre de la mascota~~ **Resuelto el 2026-12-12:** **Safy** (D-37) | — | — |
| P-03 | Redacción del aviso de privacidad breve | Antes del piloto | Claude propone, Edson aprueba |
| P-04 | Revisión de los textos y preguntas escritos por Claude. **Unidad 0 aprobada el 2026-12-31** (checkpoint 2 del lote A): el texto del test inicial con sus preguntas y las 9 preguntas de hábitos quedan como están en [contenido.md](contenido.md), secciones 4 y 5. **Unidad 1 aprobada el 2027-01-01** (checkpoint 2 del lote B): los 3 textos de práctica y los 3 capítulos 1 ([contenido.md](contenido.md), secciones 6 y 7). Sigue abierto para los textos de las unidades siguientes | Durante la fase 6 | Edson |
| P-05 | ¿Hace falta **fusionar** progresos de dos dispositivos, además de reemplazar o guardar copia? Decidir según el piloto | Después del piloto | Edson |

---

## 5. Lo que Edson debe hacer para empezar el código

1. **Instalar Node.js LTS** en el equipo (yo te guío).
2. **Crear una cuenta de GitHub** (repositorio y despliegue automático).
3. **Crear una cuenta de Cloudflare** (hosting gratuito) para el sitio `dev`; puede esperar hasta el primer despliegue.
4. **Aprobar** los planes de cada lote de Bolts (checkpoint 1) y su cierre (checkpoint 2).

No hace falta crear cuentas de Supabase, correo, dominio ni servicios de pago.

---

## 6. Estado actual del proyecto

- **Hecho:** mapa del curso y decisiones de diseño; ejemplo de capítulo con preguntas; prototipo del lector (código en [referencia/prototipo-lector.md](referencia/prototipo-lector.md)); documentación técnica y teórica; **todas las decisiones de arquitectura cerradas**.
- **Aún no existe:** proyecto de frontend, perfiles y datos locales, lecciones, gamificación, textos de Aventura y Ciencia ficción.

La hoja de ruta por fases con criterios de "hecho" está en [plan-tecnico.md](plan-tecnico.md), sección 11.
