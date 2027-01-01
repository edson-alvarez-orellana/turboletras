# Lectura Veloz: Plan técnico y de arquitectura

> Estado: **v2** (2026-12-07). Arquitectura **local-first, sin servidor**: los datos viven en el dispositivo del usuario. Reemplaza al borrador v1, que usaba Supabase (ver el plan B en [referencia/plan-b-nube.md](referencia/plan-b-nube.md)).
> Complementa a [producto.md](producto.md), [curso.md](curso.md), [motor-lector.md](motor-lector.md), [teoria-lectura-veloz.md](teoria-lectura-veloz.md) y [ai-dlc.md](ai-dlc.md) (proceso de desarrollo con agentes, skills y arnés). El registro de decisiones está en [decisiones.md](decisiones.md).

---

## 1. Resumen ejecutivo

App web instalable (PWA), mobile-first, con forma de curso gamificado, para mejorar la **velocidad y la comprensión lectora**. El usuario crea un **perfil en su propio dispositivo** (apodo y avatar, sin correo ni contraseña), lee cuentos originales con ayuda de un **punto rojo** guía, responde preguntas de comprensión y ve su progreso (PPM, PPM efectivas, XP, racha, medallas).

Es un proyecto de **investigación sin fines de lucro, con pocos usuarios**: debe costar **cero y no depender de ningún plan de pago ni de un servicio que pueda pausarse**. Por eso no hay servidor ni base de datos en la nube.

Principio rector: **medir siempre velocidad y comprensión juntas**. Una métrica sin la otra no se muestra como logro.

---

## 2. Objetivos y no-objetivos

**Objetivos**
- Sesiones cortas (3 a 5 min), progreso visible, hábito diario.
- Medición fiable: tests inicial y final con textos equivalentes y sin guía.
- Costo cero y sin dependencia de planes: sitio estático y datos locales.
- Sin recoger datos personales: nada sale del dispositivo.
- **Respaldo en archivo:** el usuario puede exportar su progreso a un archivo y volver a importarlo para recuperarlo o pasarlo a otro dispositivo, sin servidor.
- Un solo código web que luego pueda empaquetarse como app Android e iOS (Capacitor).

**No-objetivos (por ahora)**
- Cuentas con correo, contraseña o inicio de sesión en la nube.
- Sincronización **automática** entre dispositivos y respaldo en la nube (el cambio de dispositivo se hace con el archivo de respaldo).
- Recoger resultados de los usuarios para estudio (decisión: solo uso personal).
- Ranking público, chat o comunidad.
- Pagos, suscripciones y panel de administración.
- Prometer lectura "extrema" o cifras milagrosas.

---

## 3. Stack tecnológico

| Capa | Tecnología | Estado | Por qué |
|---|---|---|---|
| Lenguaje | **TypeScript** | [Decidido] | Detecta errores en el cálculo de PPM, XP y racha antes de ejecutar. |
| Framework UI | **React 18 + Vite** | [Decidido] | Ecosistema grande; Capacitor y PWA funcionan sin fricción. |
| Rutas | **React Router** | [Propuesta] | Pocas rutas: perfiles, ruta del curso, lección, lector, resultados, ajustes. |
| Estado de interfaz | **Zustand** | [Decidido] | Mínimo; adecuado para el estado del lector, que cambia varias veces por segundo. |
| Almacenamiento local | **IndexedDB mediante Dexie** (`dexie-react-hooks`) | [Propuesta] | Base de datos del navegador, con consultas reactivas. Sustituye a TanStack Query, que ya no hace falta sin servidor. |
| Validación del archivo importado | **zod** | [Propuesta] | Un archivo de respaldo es una entrada no confiable: se valida su estructura antes de tocar la base. |
| Estilos | **CSS con variables + CSS Modules** | [Decidido] | Reutiliza el tema claro y oscuro del prototipo. Sin dependencias. |
| PWA | **vite-plugin-pwa** (Workbox) | [Propuesta] | Instalable y 100 % funcional sin conexión, porque todo el contenido va en la app. |
| Hosting | **Cloudflare Pages** | [Decidido] | Gratis, ancho de banda ilimitado. El sitio es estático: migrable a otro hosting en minutos. |
| Empaquetado móvil | **Capacitor** | [Decidido] (fase posterior, opcional) | Reutiliza el mismo código web. |
| Pruebas | **Vitest** (lógica) + **Playwright** (flujos clave) | [Propuesta] | La lógica del lector y de gamificación debe estar probada. |
| Calidad | **Biome** (linter y formato) + `tsc --noEmit` | [Decidido] | Una sola herramienta en lugar de ESLint + Prettier: menos dependencias. Sustituye a la propuesta anterior. |
| Arnés de validación | Scripts de `package.json`: `check:rapido` y `check` (ver [ai-dlc.md](ai-dlc.md), sección 9) | [Decidido] | Un comando único que decide si un Bolt puede cerrarse. |
| CI/CD | **GitHub Actions** → Cloudflare Pages | [Decidido] | En cada Pull Request corre `npm run check` y `npm audit`; al fusionar a `main` se despliega al sitio `dev`. |
| Gestor de paquetes | **npm** | [Decidido] | Viene con Node.js; un paso menos para Edson. |

**No hay:** Supabase, SMTP, dominio propio, claves secretas ni variables de entorno sensibles. La app se sirve desde una URL `*.pages.dev`.

---

## 4. Arquitectura

### 4.1 Vista general

```
┌──────────────────────────────────────────────────────────────┐
│  Navegador / PWA instalada (celular, tablet, computador)     │
│                                                              │
│  ┌───────────┐   ┌────────────────┐   ┌───────────────────┐  │
│  │ Pantallas │ → │ Motor del      │   │ Servicios puros   │  │
│  │ (React)   │   │ lector (TS)    │   │ (XP, racha,       │  │
│  │           │   │                │   │  medallas, curso) │  │
│  └─────┬─────┘   └────────────────┘   └─────────┬─────────┘  │
│        │                                         │            │
│        └──────────►  Repositorio (interfaz) ◄────┘            │
│                          │                                    │
│                  ┌───────▼────────┐                           │
│                  │ Dexie / IndexedDB│  ← datos del usuario     │
│                  └────────────────┘                           │
│                                                              │
│  Contenido estático (cursos, textos, preguntas) en la app    │
│  Service Worker: caché de todo → funciona sin conexión       │
└──────────────────────────────────────────────────────────────┘
        ▲
        │ solo para descargar la app (HTML, JS, CSS, fuentes)
   Cloudflare Pages (archivos estáticos, gratis)
```

**Nada sale del dispositivo después de descargar la app.** No hay llamadas a APIs, ni analítica, ni fuentes externas.

### 4.2 Decisiones de arquitectura

1. **El motor del lector es TypeScript puro, sin React.** Agrupa palabras, calcula la posición del punto, lleva el tiempo y el avance. Se prueba con Vitest sin navegador. React solo lo dibuja.
2. **Los servicios de gamificación son funciones puras** (`calcularXP`, `actualizarRacha`, `desbloquearSiguiente`, `evaluarMedallas`): reciben el estado y la sesión, y devuelven el nuevo estado. Son 100 % testeables y no dependen del almacenamiento.
3. **Repositorio como interfaz.** La app nunca llama a Dexie directamente: usa una interfaz `RepositorioProgreso` con una implementación local. Si algún día se añade nube o sincronización, se escribe otra implementación sin tocar las pantallas.
4. **Todo el contenido va en la app** (archivos TypeScript/JSON versionados): estructura del curso, textos, preguntas y medallas. Así los textos de test son idénticos para todos y la app funciona sin conexión. Se carga por unidad (lazy) para no inflar la descarga inicial.
5. **Sin confianza que proteger.** Como no hay ranking ni datos compartidos, que el usuario pueda alterar sus propios datos locales no es un riesgo de seguridad. La lógica corre en el cliente.
6. **Varios perfiles por dispositivo**, cada uno con sus datos; sin contraseña (el aislamiento es por conveniencia, no de seguridad).
7. **Persistencia solicitada.** Al primer uso se llama a `navigator.storage.persist()` y se recomienda instalar la PWA, porque los navegadores (sobre todo Safari en iOS) pueden borrar los datos de sitios no instalados tras un tiempo sin uso.
8. **Una sola fuente de verdad para el cálculo de PPM** (`calcularPPM` en `src/motor`).
9. **Fechas por día local.** La racha usa el día calendario del dispositivo; si la fecha retrocede, se ignora ese cambio.
10. **Respaldo en archivo.** Exportar e importar viven en `features/respaldo` y en el repositorio, con un **formato de archivo versionado y validado** (sección 5.4). El archivo se genera y se lee **en el navegador**: no se envía a ningún servidor. Al importar se migra el archivo al esquema actual si viene de una versión anterior.

### 4.3 Estructura de carpetas propuesta

```
lectura-veloz/
├─ README.md
├─ CLAUDE.md               # corto: reglas de trabajo y enlaces a docs/
├─ docs/                   # documentación (ver docs/README.md)
├─ src/
│  ├─ app/                 # rutas, layout, providers
│  ├─ features/
│  │  ├─ perfiles/         # crear, elegir y borrar perfiles
│  │  ├─ respaldo/         # exportar e importar progreso, recordatorio de respaldo
│  │  ├─ curso/            # ruta de unidades, desbloqueos
│  │  ├─ lector/           # pantalla del lector
│  │  ├─ comprension/      # preguntas y resultados
│  │  ├─ gamificacion/     # XP, racha, medallas, mascota
│  │  └─ ajustes/          # tema, tamaño de letra, meta diaria
│  ├─ motor/               # lógica pura del lector (agrupar, punto, tiempo, PPM)
│  ├─ servicios/           # funciones puras de XP, racha, medallas, desbloqueo
│  ├─ datos/               # interfaz del repositorio e implementación con Dexie
│  ├─ contenido/           # unidades, lecciones, textos, preguntas, medallas
│  ├─ estilos/             # variables, temas
│  └─ tests/
├─ public/                 # iconos PWA, manifest, fuentes locales (Nunito, Literata)
├─ scripts/                # validación de contenido (longitud, equivalencia de tests)
├─ e2e/                    # pruebas de extremo a extremo (Playwright)
├─ .claude/
│  ├─ agents/              # subagentes: qa, reviewer
│  └─ skills/              # skills del proyecto (ver docs/ai-dlc.md, sección 8)
└─ .github/workflows/      # CI y despliegue
```

`docs/bolts/` contiene el plan y el resultado de cada Bolt (ver [ai-dlc.md](ai-dlc.md)).

### 4.4 Entorno y despliegue

[Decidido] **Existe un único sitio, llamado `dev`.** No hay staging ni producción separados.

| Aspecto | Decisión |
|---|---|
| Sitio | Un proyecto de **Cloudflare Workers con archivos estáticos** llamado `turboletras`, servido en `https://turboletras.lee-mejor.workers.dev` (D-39; el hosting cambió de Pages a Workers porque el panel de Cloudflare ya no crea Pages por defecto). Configuración en `wrangler.jsonc` |
| Rama de despliegue | `main`. Cada fusión a `main` se despliega automáticamente a `dev` |
| Flujo | Rama por lote de Bolts (D-42) → un commit por Bolt → aprobación de Edson del lote completo (checkpoint 2) → Pull Request → CI (`npm run check` + `npm audit`) en verde → fusión a `main` → despliegue |
| Vistas previas por rama | **Desactivadas** (un solo entorno). Si un Bolt necesita probarse en un celular real antes de fusionar, se activa temporalmente |
| Prueba antes de fusionar | En el navegador del computador con `npm run preview` y emulación de móvil. La prueba en celular real se hace en `dev` después de fusionar |
| Reversión | Revertir la fusión en `main` o volver a un despliegue anterior desde el panel de Cloudflare |
| Variables de entorno | Ninguna sensible. No hay claves ni servicios externos |
| Compilación y publicación | **Integración nativa de Cloudflare con GitHub (Workers Builds)**: compila con `npm run build` y publica con `npx wrangler deploy`. No hay token de Cloudflare guardado en GitHub |
| Revisión automática | `.github/workflows/ci.yml`: `npm ci`, `npm run check`, `npm audit --audit-level=high`; solo acciones oficiales de GitHub, permisos `contents: read`. El repositorio es público para poder exigir el CI en verde con la protección de `main` |
| Cabeceras | `public/_headers`: CSP restrictiva (todo `'self'`), `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` y `noindex` (piloto); `sw.js` y el manifiesto sin caché |

**Consecuencias que hay que tener presentes**

1. **Los datos de los usuarios viven en este mismo sitio.** IndexedDB pertenece al **origen** (la URL completa). Si el sitio cambia de dirección (por ejemplo, al elegir el nombre definitivo de la app), **los usuarios dejan de ver sus datos** y deben recuperarlos importando su respaldo. Por eso hay que **fijar el nombre antes de invitar al piloto** (pendiente P-01 en [decisiones.md](decisiones.md)).
2. **Cada fusión llega al piloto.** No hay un entorno intermedio donde fallar sin consecuencias. La barrera es el arnés en CI más el checkpoint 2 de cada lote ([ai-dlc.md](ai-dlc.md), sección 6).
3. **Los cambios de esquema de datos son el mayor riesgo.** Ningún Bolt que cambie el esquema se fusiona sin pruebas de migración con archivos de cada versión ya publicada.
4. **Actualizaciones de la PWA.** Cuando se publique una versión nueva, la app lo avisa al usuario y se actualiza al recargar, sin dejar versiones viejas en caché.
5. **Si el piloto crece**, se puede añadir un entorno de pruebas separado más adelante; la arquitectura (sitio estático) lo permite sin cambios de código.

---

## 5. Modelo de datos

Almacenamiento: **IndexedDB** con **Dexie**. Convenciones: nombres en español, `snake_case`, ids `uuid` generados en el cliente, fechas en ISO 8601. La base declara una **versión de esquema** y Dexie aplica migraciones al actualizar la app, para no perder datos al cambiar las tablas.

### 5.1 Tablas del usuario (en el dispositivo)

**`perfiles`**
| Campo | Tipo | Notas |
|---|---|---|
| `id` | uuid | clave primaria |
| `apodo` | texto | sin datos personales reales |
| `avatar` | texto | clave de un avatar predefinido |
| `genero_preferido` | enum | `misterio`, `aventura`, `ciencia_ficcion`, `mezclar` (por defecto) |
| `xp_total` | entero | |
| `racha_actual` | entero | |
| `racha_maxima` | entero | |
| `ultima_actividad` | fecha local `AAAA-MM-DD` | último día con una lección completada o una lectura guardada (Bolt 017); la usan los avisos de respaldo |
| `gracia_usada_semana` | texto | semana ISO en que se usó el día de gracia |
| `meta_diaria_min` | entero | por defecto 5 |
| `tamano_letra` | enum | `pequena`, `normal`, `grande`: elige el largo del renglón (40, 32 o 26 caracteres); el dispositivo solo escala la letra (ver [motor-lector.md](motor-lector.md), 2.4) |
| `tema` | enum | `auto`, `claro`, `oscuro` |
| `creado_en` | fecha-hora | |
| `ultimo_respaldo` | fecha-hora | última vez que se exportó este perfil; vacío si nunca |
| `recordatorio_respaldo` | booleano | `true` por defecto; el usuario puede desactivarlo |
| `meta_cumplida_dia` | fecha local `AAAA-MM-DD` | día en que se cumplió la meta diaria, para dar sus 10 XP una sola vez por día (Bolt 024); `null` en perfiles anteriores |
| `sonidos` | booleano | sonidos de la app, generados con Web Audio (sin archivos); `false` por defecto, también al leer perfiles y respaldos anteriores, que no tienen el campo (Bolt 027). No cambia la versión del esquema ni la del formato del respaldo |

**`progreso_leccion`** (clave: `perfil_id` + `leccion_id`)
| Campo | Tipo | Notas |
|---|---|---|
| `perfil_id` | uuid | |
| `leccion_id` | texto | por ejemplo `u3-l2`, definida en el contenido |
| `estado` | enum | `bloqueada`, `en_curso`, `completada` |
| `mejor_comprension` | número | 0 a 100 |
| `intentos` | entero | |
| `completada_en` | fecha-hora | |

**`sesiones`**
| Campo | Tipo | Notas |
|---|---|---|
| `id` | uuid | |
| `perfil_id` | uuid | |
| `texto_id` | texto | id del texto en el contenido |
| `leccion_id` | texto | opcional (lectura libre) |
| `palabras` | entero | |
| `tiempo_ms` | entero | tiempo activo, sin pausas |
| `ppm` | número | palabras ÷ minutos |
| `comprension_pct` | número | |
| `ppm_efectiva` | número | `ppm × comprension_pct / 100` |
| `modo` | enum | `manual`, `automatico`, `libre` (lectura sin guía, como el test: se mide como manual) |
| `tamano_salto` | entero | 2, 3 o 4: capacidad de peso visual elegida (ver [motor-lector.md](motor-lector.md), 2.1) |
| `palabras_por_grupo_media` | número | media **real** de palabras por grupo en esa lectura (puede ser distinta del salto elegido) |
| `con_guia` | booleano | |
| `ppm_configurada` | entero | solo en modo automático; **no cuenta como medición** |
| `es_test` | booleano | `true` en test inicial y final |
| `fiable` | booleano | `false` si la lectura fue demasiado rápida o superficial (ver 6.1) |
| `creado_en` | fecha-hora | |

**`respuestas`**: `id`, `sesion_id`, `pregunta_id`, `opcion_elegida`, `correcta`.

**`medallas_perfil`** (clave: `perfil_id` + `medalla_id`): `obtenida_en`.

**`resultados_juego`** (desde la **versión 2 del esquema**, Bolt 024, D-44; índice `perfil_id`): el resultado de los juegos que no son lecturas con PPM.
| Campo | Tipo | Notas |
|---|---|---|
| `id` | uuid | |
| `perfil_id` | uuid | |
| `leccion_id` | texto | |
| `juego` | enum | `encuentra_renglon`, `dedo_y_lapiz` |
| `puntaje` | entero ≥ 0 | aciertos o líneas |
| `total` | entero o `null` | 8 rondas en «Encuentra tu renglón»; `null` en «Dedo y lápiz» |
| `duracion_ms` | entero | tiempo del juego; cuenta para la meta diaria |
| `creado_en` | fecha-hora | |

**Versiones del esquema:** 1 (hasta el lote B, 2026-12) y **2** (lote C, 2027-01: agrega `resultados_juego`; la subida no transforma filas).

### 5.2 Contenido (estático, dentro de la app)

- **Unidades y lecciones:** estructura del curso en `src/contenido/curso.json` (fuente única, la lee también el validador), con el tipo de cada lección y, en las que leen, la lista de textos en orden de intento (Bolt 020).
- **Textos implementados** (`src/contenido/textos.json`, Bolts 018 a 022): `id`, `titulo`, `uso` (`test`, `practica` o `capitulo`; el validador fija el largo de cada uso), `genero` (solo en capítulos), `es_test`, `parrafos` y 5 `preguntas` de 4 opciones. Los campos de abajo son el diseño completo; se suman cuando hagan falta.
- **Textos:** `id`, `genero`, `capitulo`, `titulo`, `contenido` (con párrafos), `num_palabras` (verificado por script), `unidad`, `es_test`, `grupo_equivalencia`, `indice_dificultad` (ver sección 8).
- **Preguntas:** `id`, `texto_id`, `orden`, `enunciado`, `opciones` (3 o 4), `respuesta_correcta`, `tipo` (`literal`, `inferencia`, `critica`, `vocabulario`, `idea_principal`). Cada lección declara además su **tipo de ejercicio** (juego); ver [juegos-y-ejercicios.md](juegos-y-ejercicios.md), sección 4, que también anticipa las tablas `resultados_juego` y `repasos` (se definen en el Bolt que las necesite y el respaldo debe incluirlas).
- **Medallas:** `id`, `clave`, `nombre`, `descripcion`, y la función que decide si se cumple.

### 5.3 Operaciones del repositorio

| Método | Qué hace |
|---|---|
| `listarPerfiles()` / `crearPerfil()` / `borrarPerfil()` | Gestión de perfiles. Borrar elimina todos sus datos. `tieneProgreso` (si se ofrece un respaldo antes de borrar) cuenta XP, sesiones y, desde el Bolt 017, lecciones completadas. |
| `obtenerEstado(perfilId)` | Perfil, progreso y medallas en una sola consulta. |
| `guardarSesion(perfilId, sesion, respuestas)` | En una sola transacción: guarda la sesión, aplica los servicios (XP, racha, desbloqueo, medallas) y devuelve el resumen para las celebraciones. |
| `leerParaRespaldo(perfilIds)` | Lee, en una transacción de solo lectura, los perfiles indicados con sus cuatro tablas de datos. El armado del archivo (sección 5.4) y la huella de integridad son funciones puras en `src/respaldo/`. |
| `marcarRespaldo(perfilIds, cuando)` | Marca `ultimo_respaldo`. Se llama **solo después** de entregar el archivo (5.4, exportar, paso 4); por eso va separado de la lectura. |
| `analizarRespaldo(texto)` | Lee y valida el archivo **sin escribir nada**; devuelve un informe (perfiles que contiene, conflictos, versión) o un error claro. |
| `importarRespaldo(respaldo, decisiones)` | En una sola transacción aplica la decisión del usuario para cada perfil (reemplazar o guardar como copia). Si algo falla, no cambia nada. |
| `guardarLectura(perfilId, sesion, respuestas, leccion)` / `obtenerPuntoDePartida(perfilId)` / `obtenerUltimaLectura(perfilId, leccionId)` | En una sola transacción guarda una lectura con sus respuestas y, si corresponde, actualiza la lección: `{ id, aprobada: true }` (o solo el id) la completa; `{ id, aprobada: false }` suma un intento y la deja en curso, salvo que ya estuviera completada, que nunca vuelve atrás (Bolt 020, D-43). `obtenerUltimaLectura` da la sesión más reciente de una lección, para no repetir el texto fallado. También devuelve el test del punto de partida guardado (Bolt 018). Desde el lote C devuelve `{ sesion, premio }`: en la misma transacción suma la XP, la racha, la meta del día y las medallas (Bolts 023 a 025). |
| `obtenerLecturas(perfilId)` / `actualizarPreferencias(perfilId, cambios)` | Todas las sesiones del perfil, sin filtrar (la evolución de Perfil las filtra con la función pura `puntosDeEvolucion`; perfil inexistente: lista vacía). `actualizarPreferencias` cambia solo género, minutos por día, tamaño de letra, tema, recordatorio de respaldo y sonidos; un valor fuera de la lista no escribe nada (Bolts 019, 026 y 027). |
| `obtenerMedallas(perfilId)` / `revisarMedallas(perfilId)` | Las medallas ganadas (en el orden del catálogo) y, sin celebrar, las que el historial ya cumple y faltan (Bolt 025). |
| `guardarJuego(perfilId, resultado)` / `obtenerHoy(perfilId)` | En una sola transacción guarda el resultado de un juego y completa su lección, con XP, racha y meta del día (Bolt 024). `obtenerHoy` da los minutos de hoy y la meta. |
| `obtenerProgreso(perfilId)` / `completarLeccion(perfilId, leccionId, datos)` | Lee las filas de `progreso_leccion` del perfil y, en una sola transacción, marca una lección como completada: suma un intento, guarda la mayor comprensión y la fecha de la primera vez (Bolt 017). |
| `reiniciarDatos()` | Borra la base completa y deja una nueva y vacía. Solo desde la pantalla de recuperación y tras una confirmación explícita (D-32). Antes de borrar comprueba que ninguna otra pestaña retenga la base; si alguna lo hace, devuelve `bloqueado` sin borrar nada. |

Al abrir la base, la versión y las tablas se leen primero con la API nativa de IndexedDB. Así una base de una versión más nueva (`version_desconocida`) o con tablas faltantes (`base_danada`) se detecta **antes** de que Dexie la abra, porque Dexie la subiría de versión o completaría las tablas por su cuenta. La app, al arrancar, comprueba una vez la base: en esos dos casos muestra la pantalla de recuperación en cualquier dirección (Bolt 012).

### 5.4 Archivo de respaldo

**Qué es:** un archivo de texto JSON, legible, que contiene el progreso de uno o varios perfiles. Nombre sugerido: `lectura-respaldo-<apodo>-AAAA-MM-DD.json` (o `lectura-respaldo-todos-AAAA-MM-DD.json`).

**Estructura (versión de formato 2, desde el lote C; los archivos de la versión 1 se siguen importando: se migran en memoria con `resultados_juego` vacío):**

```json
{
  "formato": "lectura-respaldo",
  "version_formato": 2,
  "version_esquema": 2,
  "exportado_en": "2026-12-07T15:30:00.000Z",
  "app": "0.1.0",
  "perfiles": [
    {
      "perfil": { "...campos de la tabla perfiles..." },
      "progreso_leccion": [ { "...": "..." } ],
      "sesiones": [ { "...": "..." } ],
      "respuestas": [ { "...": "..." } ],
      "medallas_perfil": [ { "...": "..." } ],
      "resultados_juego": [ { "...": "..." } ]
    }
  ],
  "integridad": { "algoritmo": "SHA-256", "huella": "…" }
}
```

**Reglas del formato**
- **Lote A (2026-12-31):** el formato acepta `null` en `mejor_comprension` y en `ppm`, `ppm_efectiva`, `tamano_salto` y `palabras_por_grupo_media` de una sesión, porque una lección sin preguntas no tiene comprensión y una lectura sin guía no tiene grupos. La versión de formato no cambia: los archivos viejos siguen valiendo. Una copia vieja de la app, todavía en caché, rechaza por formato un archivo nuevo con esos `null`, sin cambiar nada. Se arregla al actualizar la app.
- `version_formato` cambia solo si cambia la **estructura del archivo**; `version_esquema` es la versión de la base local con la que se generó. Cada vez que cambie el esquema, se escribe una función de migración del archivo hacia el esquema siguiente, y se prueba.
- La **huella SHA-256** se calcula sobre el contenido (sin el campo `integridad`) con claves en orden fijo. **Detecta archivos dañados o cortados**, no manipulaciones (el usuario puede editar su propio archivo, y eso es aceptable porque no hay ranking).
- Se guarda **todo el perfil**, incluida la configuración (tema, tamaño de letra, meta diaria), no solo las sesiones.
- No contiene datos personales más allá del apodo y el avatar, y no se cifra: no hay información sensible. La pantalla de exportación lo explica.

**Exportar**
1. El usuario elige **este perfil** o **todos los perfiles del dispositivo**.
2. Se genera el archivo en el navegador.
3. Entrega: en celulares y tablets, la hoja de compartir del sistema (`navigator.share` con archivos, cuando esté disponible), desde donde puede guardarlo en Archivos, Drive, WhatsApp, etc.; en el resto, descarga directa (`Blob` + enlace `download`).
4. Se guarda `ultimo_respaldo` en el perfil **solo después** de que la entrega termina sin error.

**Importar**
1. El usuario elige el archivo con un selector de archivos (`.json`).
2. Se aplica **`analizarRespaldo`**, en este orden: tamaño máximo (10 MB), JSON válido, `formato` correcto, `version_formato` y `version_esquema` no mayores que las que entiende la app (si lo son: *"Este archivo es de una versión más nueva de la app; actualízala"*), huella de integridad correcta (si el navegador no puede calcularla, el archivo se rechaza como «no verificable»), migración y estructura validada con zod.
3. Si viene de un esquema anterior, se migra en memoria al esquema actual **antes** de validarlo con zod (el esquema zod describe el esquema actual).
4. Se muestra un **resumen antes de tocar nada**: perfiles, fecha de exportación, número de sesiones, XP y racha.
5. Para cada perfil, si **ya existe** uno con el mismo id **o con el mismo apodo** (sin distinguir mayúsculas, tildes ni espacios, porque un equipo no admite apodos repetidos) en el dispositivo (decidido el 2026-12-22; la opción elegida por defecto es **Guardar como copia**, la única que nunca pierde nada):
   - **Reemplazar:** sustituye el perfil local por el del archivo. Si el archivo es **más antiguo** que la última actividad local, se advierte *"Tienes progreso más reciente que este archivo"* y se pide confirmación.
   - **Guardar como copia:** crea un perfil nuevo con ids nuevos y el apodo con la marca « (copia)» (recortado para no pasar de 16 letras; « (copia 2)» si ya existe). No se pierde nada.
   - **Omitir.**
   Si no existe, se importa directamente.
   Reemplazar pide **una confirmación** que nombra los perfiles afectados.
6. Se aplica todo **en una sola transacción**: o entra completo o no entra nada. Dentro de ella se vuelven a comprobar el límite de perfiles, los apodos y que ningún id del archivo pertenezca a otro perfil del equipo.
   - La **huella** se verifica sobre el objeto tal como se leyó, antes de que zod descarte nada; luego se aplican comprobaciones cruzadas (cada fila pertenece a su perfil, cada respuesta a una sesión de ese perfil, sin ids ni apodos repetidos, una sola fila por lección y por medalla) y `validarApodo`.
   - Un avatar que no existe en esta versión se reemplaza por el zorro. Un perfil importado queda con `ultimo_respaldo` igual a la fecha del archivo.
7. Mensaje final con lo importado.

**Qué no hace (decisión de alcance):** no combina progresos de dos dispositivos en uno (fusionar sesiones, XP y rachas introduce conflictos difíciles de explicar a un niño). Quien use dos dispositivos exporta de uno e importa en el otro, con "Reemplazar". Fusionar queda como mejora futura si el piloto lo pide.

**Recordatorio de respaldo:** se muestra un aviso discreto en la ruta del curso cuando el perfil no tiene respaldo y ya tiene al menos 5 sesiones, o cuando el último respaldo tiene más de 14 días y hay actividad nueva (un día local posterior al del respaldo). Se puede cerrar («Más tarde», hasta la próxima vez que se abre la app) y desactivar en Ajustes. Implementado en el Bolt 026 con la función pura `debeRecordarRespaldo` (`src/respaldo/recordatorio.ts`).

**Tema:** es de cada perfil (`tema`: auto, claro u oscuro). Se aplica con `data-tema` en `<html>`; con «auto» (y sin perfil activo) sigue a `prefers-color-scheme` (Bolt 026).

---

## 6. Reglas de negocio

### 6.1 Cálculos de lectura
- `PPM = palabras / (tiempo_ms / 60000)`
- `PPM efectiva = PPM × comprension_pct / 100`
- Solo se calculan PPM válidas en **modo manual o libre**. En automático, la velocidad es la configurada y se guarda aparte como `ppm_configurada`.
- El tiempo no incluye las pausas.
- Lectura no fiable: si `PPM > 1500` (con cualquier comprensión: no se puede medir bien) o si `PPM > 600` con `comprension_pct < 60` (lectura superficial), la sesión se marca como `fiable = false` y no suma a mejores marcas. La nota que ve el alumno cambia según el caso. El tope de 1500 lo aprobó Edson en el checkpoint 2 del lote A (2026-12-31).

### 6.2 Progresión
- Una lección se desbloquea al completar la anterior.
- Una unidad avanza de fase de guía solo con **comprensión ≥ 80 %** en el repaso de la unidad (no solo por completar lecciones).
- **Una lección solo cuenta como completada si se alcanza una nota mínima de comprensión** (**60 %, 3 de 5**, con lectura fiable: D-43; una sola constante configurable, `NOTA_MINIMA_PCT`). Si no se alcanza, hay que **repetirla con otro texto** antes de desbloquear la siguiente. Repetir no resta XP ni hay vidas. Ver [ai-dlc.md](ai-dlc.md), sección 4.3.
- El 80 % exigido al cerrar la unidad es distinto: decide el cambio de fase de guía, no el desbloqueo de lecciones.

### 6.3 Progresión de la guía
Cambiar una sola variable a la vez (ver [producto.md](producto.md), sección 3): grupos de 2 manual → grupos de 3 y 4 manual → automático → reto sin punto. **El punto rojo se retira en los tests y en el reto final; en práctica libre es opcional** con el botón de ayuda.

### 6.4 XP (valores iniciales, ajustables)
| Acción | XP |
|---|---|
| Terminar una lección | 10 |
| Comprensión ≥ 80 % | +5 |
| Comprensión 100 % | +5 extra |
| Reto sin guía | +10 |
| Meta diaria cumplida | +10 |

### 6.5 Racha
- Se cuenta un día si ese día (día local del dispositivo) hay al menos una **lectura guardada o una lección terminada**, aunque no llegue a la nota mínima: el esfuerzo cuenta (Bolt 023).
- **1 día de gracia por semana:** si falta un solo día, la racha sigue, una vez por **semana ISO del día faltado** (`gracia_usada_semana`). Dos días o más sin actividad: la racha vuelve a 1 con la próxima actividad.
- La ruta muestra la racha que todavía se puede salvar hoy (`rachaVisible`); si ya no se puede, muestra 0. Un perfil sin racha empieza en 1, sin gastar la gracia.
- El cálculo es una función pura (`actualizarRacha`), con pruebas para cambios de día, de semana, de mes y de año; la XP (6.4) y la racha se guardan en la misma transacción que la actividad.
- **Meta diaria (Bolt 024):** cuentan los minutos de práctica real del día local: el tiempo activo de lectura (sin pausas) y la duración de los juegos; no la explicación ni las preguntas. Al cruzar la meta se suman **10 XP** una sola vez por día (`meta_cumplida_dia`). Una lectura que no llega a la nota también suma minutos.
- La XP (6.4): las lecturas con mini test la dan **cada vez que se aprueban**; las lecciones sin mini test, **solo la primera vez**. No aprobar da 0 y nunca resta.

### 6.6 Medallas iniciales
Primera lectura · **Rápido y claro** (primera vez a 300 PPM con comprensión ≥ 80 %) · Racha de 3 y de 7 días · Leí sin ayuda · Comprensión perfecta · Unidad completada · Mejora del 20 % respecto al punto de partida.

Implementadas en el Bolt 025 (catálogo en `src/contenido/medallas.ts`, condiciones en la función pura `medallasGanadas`): solo cuentan las lecturas **fiables y no automáticas** para las de velocidad y comprensión; las de racha miran la **racha máxima**; «Leí sin ayuda» **no cuenta los tests** (los tests miden, no premian); «Mejora del 20 %» compara la PPM efectiva de una lectura de lección con la del punto de partida. Se dan en la misma transacción que la actividad y nunca se repiten ni se pierden; las que el historial ya cumplía se dan sin celebración al abrir la ruta o Logros (`revisarMedallas`), **con la fecha de ese día** (no la del logro original, que no se guardaba). El punto de partida de «Mejora del 20 %» es el mismo de `obtenerPuntoDePartida` (el test inicial) y debe ser una lectura fiable.

---

## 7. Experiencia y pantallas

1. **Bienvenida y creación de perfil:** apodo y avatar; sin correo ni contraseña. Aviso claro: *"Tu progreso se guarda solo en este dispositivo"* y recomendación de instalar la app. Incluye la opción **"Ya tengo un respaldo: importar"**.
2. **Elegir perfil:** lista de perfiles del dispositivo (para equipos compartidos).
3. **Punto de partida (Unidad 0):** test de PPM y comprensión con texto fijo, sin guía.
4. **Ruta del curso:** camino de unidades y lecciones (estilo Duolingo), con racha, XP y meta diaria arriba.
5. **Lección:** explicación breve (1 pantalla) → ejercicio con el lector → mini test.
6. **Lector:** punto rojo, modo manual o automático, pausa, tamaño de letra.
7. **Resultados:** PPM, comprensión, PPM efectiva, comparación con la sesión anterior, XP y medallas.
8. **Logros y perfil** (maqueta aprobada, Bolt 005): 8 medallas, racha, XP y evolución en barras (PPM efectiva con comprensión). **Ajustes** (⚙ dentro de Perfil): género preferido, tema, tamaño de letra, meta diaria, sonidos, recordatorio de respaldo, **respaldo (exportar e importar)**, privacidad y **borrar perfil en dos pasos** (escribir el apodo). El respaldo muestra la fecha del último y explica qué contiene el archivo; el recordatorio aparece a los **14 días** sin respaldo (constante configurable).
9. **Reto final (Unidad 8, versión posterior):** retest con texto equivalente y comparación con el punto de partida.

**Accesibilidad:** objetivos táctiles de 44 px o más, contraste AA, modo oscuro, `prefers-reduced-motion`, avance por teclado (Espacio, flecha derecha), tamaño de letra ajustable, botón de ayuda en fases sin guía.

---

## 8. Contenido

- **Cuentos originales** en tres géneros (Misterio, Aventura, Ciencia ficción suave) y **Mezclar** por defecto (rotación de género por capítulo).
- **Español neutro**, sin regionalismos marcados, para que la dificultad sea la misma en todos los países.
- **Longitud de los capítulos: 300 a 600 palabras.** El ejemplo actual (~150 palabras) es demasiado corto para medir PPM de forma fiable y se ampliará.
- **Textos de test:** al menos **2 textos equivalentes** (inicial y final) con el mismo número de palabras (±3 %), estructura narrativa similar y 5 preguntas cada uno (2 literales, 2 inferenciales, 1 de idea principal).
- **Índice de dificultad:** calcular un índice de legibilidad para español (por ejemplo, **Fernández-Huerta** o **INFLESZ**) y registrarlo en cada texto. Los textos de test deben tener un índice casi idéntico.
- **Preguntas:** tres o más por capítulo, con distractores plausibles, mezclando tipos.
- **Alcance de la primera versión: unidades 0 a 3** (~20 capítulos más los textos de test). Las unidades 4 a 8 se añaden en versiones posteriores.
- **Lecturas extra** de dominio público (Bécquer, Palma) en una fase posterior.

---

## 9. Seguridad y privacidad

- **No se recoge ningún dato personal.** El apodo y el progreso viven solo en el dispositivo; no se envían a ningún servidor. Esto elimina la mayor parte del riesgo legal asociado a datos de menores.
- Sin analítica ni registro de errores de terceros. Fuentes tipográficas **alojadas en la propia app** (Nunito y Literata, licencia libre OFL), sin pedir recursos a Google.
- **Aviso de privacidad breve** dentro de la app, en lenguaje claro: qué se guarda, dónde, que no se envía a nadie y cómo borrarlo.
- **Seguridad del sitio estático:** cabeceras de seguridad en Cloudflare (CSP restrictiva, `X-Content-Type-Options`), sin `eval` ni scripts de terceros; `npm audit` en CI y dependencias mínimas.
- **Borrado:** el usuario puede borrar un perfil con todos sus datos desde Ajustes.
- **El archivo importado es una entrada no confiable.** Se limita su tamaño, se parsea con `JSON.parse`, se valida con un esquema (zod) con tipos y largos máximos, y **nunca se ejecuta ni se inserta como HTML** (React escapa el texto; el apodo se muestra como texto). Si la validación falla, no se escribe nada en la base.
- **El archivo de respaldo no sale de la app por su cuenta:** lo guarda o comparte el usuario, a quien se le explica que contiene su apodo y su historial de lectura.
- Perfiles sin contraseña: sirven para separar el progreso, no para proteger información.
- Si algún día se añade nube o sincronización, hay que repetir el análisis de datos de menores (ver [referencia/plan-b-nube.md](referencia/plan-b-nube.md)).

---

## 10. Pruebas y calidad

| Qué | Cómo |
|---|---|
| Agrupación de palabras, posición del punto, PPM y PPM efectiva | Vitest (casos con pares, impares, último grupo de 1 palabra) |
| XP, racha, desbloqueos y medallas | Vitest sobre las funciones puras (cambios de día, semana y mes; día de gracia) |
| Repositorio con Dexie | Vitest con `fake-indexeddb`: guardar sesión, migraciones de esquema, borrar perfil |
| Respaldo: exportar → importar (ida y vuelta idéntica), huella alterada, archivo cortado, JSON inválido, versión de formato futura, archivo de un esquema anterior (migración), perfil ya existente (reemplazar, copia, omitir, archivo más antiguo), fallo a mitad de la importación (no cambia nada) | Vitest con `fake-indexeddb` |
| Flujo completo (crear perfil → lección → resultados) | Playwright en móvil emulado |
| Sin conexión | Playwright con la red desactivada tras la primera carga |
| Dispositivos reales | Android (Chrome), iOS (Safari, instalada y sin instalar) y una tablet |
| Contenido | Script que verifica longitud, número de palabras, preguntas por texto y equivalencia de los textos de test |
| Todo lo anterior, junto | **Arnés:** `npm run check` (tipos, Biome, unitarias, contenido, compilación y E2E) en cada Pull Request; `npm run check:rapido` en el bucle diario. Ver [ai-dlc.md](ai-dlc.md), sección 9 |

---

## 11. Hoja de ruta por fases

La hoja de ruta vive en **[roadmap.md](roadmap.md)** (fases 0 a 10, cada una con un entregable visible). Las fases 1 y 2 son de **diseño** (identidad y maqueta navegable) y van antes de escribir código de producción. La dirección visual está en [diseno-ui.md](diseno-ui.md).

---

## 12. Decisiones

El análisis (opciones, pros, contras y recomendación) y el estado de cada decisión están en [decisiones.md](decisiones.md). Resumen de lo adoptado:

- Frontend: React + Vite + TypeScript, CSS Modules, Zustand.
- Datos: locales con Dexie (IndexedDB), sin servidor, varios perfiles por dispositivo, **respaldo en archivo** (exportar e importar).
- Lógica de negocio: funciones puras en el cliente.
- Hosting: Cloudflare Pages (URL `*.pages.dev`); sin dominio ni SMTP.
- Alcance de la primera versión: unidades 0 a 3, piloto cerrado.
- Mascota: zorro con lupa (SVG). Español neutro. Punto rojo fuera en tests y reto. Día de gracia semanal.

---

## 13. Correcciones que deben entrar al migrar el prototipo

Detectadas al revisar el prototipo original ([referencia/prototipo-lector.md](referencia/prototipo-lector.md)); la lista completa está en [motor-lector.md](motor-lector.md), sección 6:

1. Reposicionar el punto cuando termine de cargar la fuente (`document.fonts.ready`) y al redimensionar.
2. **Auto-scroll** para mantener el punto visible en textos largos.
3. Botón y gesto de **retroceder** un grupo (bloqueado en la Unidad 2).
4. En modo automático **no mostrar "tu PPM"**: mostrar "velocidad configurada".
5. Soporte de **teclado** y roles de accesibilidad (`role="button"`, foco, Espacio y flecha).
6. Conservar **párrafos y diálogos** del texto original (no aplanar todo).
7. Agrupar por **frases naturales** (no separar artículo + sustantivo, preposición + artículo) y evitar el último grupo de una sola palabra cuando sea posible.
8. **Fuentes alojadas localmente** (Nunito y Literata).
9. Pausa también en modo manual (el tiempo no debe correr si el usuario se va).
10. Detectar pestaña en segundo plano (`visibilitychange`) y pausar automáticamente.
11. **Agrupación por peso visual y composición fija de renglones**, con palabras funcionales unidas a la siguiente; los renglones los decide la app, iguales en todos los dispositivos, y el aparato solo escala la letra (P-09; ver [motor-lector.md](motor-lector.md), 2.1 a 2.4).
12. **Punto en el centro visual del grupo** en lugar de la unión de las palabras centrales (P-09).
13. **Reparto del tiempo** por peso del grupo y pausas de oración, párrafo y cambio de fila, manteniendo el total fiel al PPM configurado (P-09, sección 2.5).

---

## 14. Lista de verificación para el piloto

- [ ] La app se instala y funciona sin conexión en Android y en iOS.
- [ ] Los datos persisten tras cerrar la app y reiniciar el dispositivo.
- [ ] Aviso de que el progreso vive solo en el dispositivo, con recomendación de instalar la app.
- [ ] Borrar perfil elimina todos sus datos.
- [ ] Exportar en Android e iOS (hoja de compartir y descarga) produce un archivo que se puede guardar y volver a abrir.
- [ ] Importar el archivo en un dispositivo limpio recupera perfil, progreso, sesiones y medallas.
- [ ] Un archivo dañado o de otra app se rechaza con un mensaje claro y sin cambiar nada.
- [ ] Ninguna petición a servidores de terceros (fuentes, analítica) tras la carga inicial.
- [ ] Cabeceras de seguridad configuradas en el hosting.
- [ ] Aviso de privacidad breve publicado dentro de la app.
- [ ] Textos de test inicial y final validados como equivalentes.
- [ ] Probado en Android, iOS y tablet.
- [ ] Nombre definitivo de la app elegido (afecta al nombre de la PWA y a la URL).

---

## 15. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| **Pérdida de progreso** (borrar datos del navegador, cambiar de equipo, Safari que borra sitios no instalados) | Medio: el respaldo existe, pero depende de que el usuario lo haga | Respaldo en archivo con recordatorio periódico, aviso al crear el perfil, almacenamiento persistente, recomendar instalar la PWA |
| El usuario nunca exporta, o guarda el archivo en un lugar donde luego no lo encuentra | Medio | Recordatorio, nombre de archivo claro con fecha y apodo, instrucciones breves de dónde guardarlo (Archivos, Drive, enviárselo a sí mismo) |
| Compartir archivos puede fallar en algunos navegadores (hoja de compartir no disponible, descargas restringidas en PWAs de iOS) | Medio | Doble vía: `navigator.share` y descarga por enlace; probar en iOS instalada y sin instalar |
| Importar un archivo malicioso o corrupto | Bajo | Validación estricta, límite de tamaño, transacción única, sin ejecutar nada |
| Un cambio de esquema deja inservibles los respaldos viejos | Medio | Versión de formato y de esquema en el archivo, migraciones encadenadas, prueba con un archivo de cada versión publicada |
| Promesas exageradas de velocidad | Pérdida de credibilidad | Lenguaje basado en evidencia; mostrar siempre PPM efectiva |
| Producir mucho contenido original | Retraso | Plantilla de capítulo, validación automática, alcance de la primera versión en unidades 0 a 3 |
| Usuarios que "juegan" las métricas (leer rápido sin entender) | Datos inútiles | Marcar sesiones poco fiables; XP ligado a comprensión |
| Fatiga visual con el punto en pantallas pequeñas | Abandono | Tamaño de letra ajustable, descansos sugeridos, sesiones cortas |
| **Entorno único `dev`:** una fusión defectuosa llega directo al piloto | Alto | Arnés completo en CI obligatorio, checkpoint 2 humano, reversión rápida (sección 4.4), pruebas de migración antes de tocar el esquema |
| **Cambiar la URL del sitio** (por el nombre definitivo) hace que los usuarios pierdan sus datos visibles, porque IndexedDB es por origen | Alto | Fijar el nombre (P-01) antes del piloto; si aun así cambia, avisar y guiar a los usuarios para exportar e importar su respaldo |
| **iPhone:** con «Abrir como app web» la app instalada tiene almacenamiento separado de Safari y no funciona sin conexión hasta abrirla una vez con internet (probado en el Bolt 008) | Bajo | Instrucción de uso; evaluar un aviso dentro de la app |
| Cloudflare cambia o retira el plan de Pages | Despliegue interrumpido | Sitio estático portable: se mueve a GitHub Pages u otro hosting en minutos |
| Cambios de esquema que corrompan datos locales | Pérdida de progreso al actualizar | Migraciones de Dexie probadas con `fake-indexeddb` antes de publicar |
| Fecha del dispositivo manipulada o con zona horaria cambiante | Racha incorrecta | Ignorar retrocesos de fecha; aceptar el margen (no hay competencia) |
