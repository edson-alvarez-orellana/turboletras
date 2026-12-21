# Bolt 008: PWA, GitHub, CI y despliegue al sitio `dev`

- **UT:** UT-1 (Base y arnés)
- **Fase:** 3 (base del proyecto y página de entrada), tercer y último Bolt
- **Estado:** Cerrado (2026-12-21)
- **Rama:** `bolt/008-pwa-github-ci-despliegue`
- **Fecha de plan:** 2026-12-21
- **Cierre:** 2026-12-21, aprobado por Edson

## 1. Qué se construye

Lo que falta para que exista **el link real** de la fase 3:

- La app se vuelve una **PWA**: se puede **instalar** en el celular, **abre sin conexión** y **avisa cuando hay una versión nueva**.
- El código sube a **GitHub** y cada Pull Request pasa por una **revisión automática** (`npm run check` y `npm audit`) antes de poder fusionarse.
- Al fusionar a `main`, **Cloudflare Pages** publica solo en el único sitio **`dev`** (`https://<nombre>-dev.pages.dev`).
- El sitio lleva **cabeceras de seguridad** (que el navegador rechace cualquier cosa que no venga de la propia app) y le pide a los buscadores que **no lo indexen** mientras es un piloto.
- Se cierran dos pendientes del arnés: el **fallo intermitente de Vitest** y la decisión sobre los **hooks** de Claude Code.

## 2. Cómo se verá funcionando

- Abres `https://<nombre>-dev.pages.dev` en tu celular y ves la Bienvenida, igual que ahora en `localhost`.
- Chrome en Android ofrece **Instalar app**; en iPhone, **Compartir → Añadir a pantalla de inicio**. El ícono es el de TurboLetras (cuadrado violeta con la T y el punto rojo) y al abrirla no se ve la barra del navegador.
- Pones el celular en **modo avión** y la app sigue abriendo, en cualquier pantalla (también `/crear`).
- Yo publico un cambio mínimo; al abrir de nuevo la app aparece un aviso **«Hay una versión nueva. [Actualizar]»** y, al pulsarlo, se actualiza.
- En GitHub, cada Pull Request muestra una marca verde (o roja) de la revisión automática.

## 3. Historias y criterios de aceptación

### Historia 1: Instalar la app y usarla sin conexión

> Como persona que usa la app, quiero instalarla en mi celular y abrirla aunque no tenga internet, para leer en cualquier lugar y proteger mejor mis datos.

**Criterios de aceptación**

- [x] **Dado** la app compilada, **cuando** se pide el manifiesto, **entonces** declara nombre «TurboLetras», idioma `es`, `display: standalone`, `start_url: "/"` **sin parámetros** (D-32), colores de la identidad y los íconos de 192 y 512 px (uno de ellos *maskable*).
- [x] **Dado** los íconos, **cuando** se leen, **entonces** existen como PNG de 192, 512 (normal y *maskable*) y 180 px (iPhone), con esas medidas exactas, y el diseño es el del logo aprobado.
- [x] **Dado** una primera visita con conexión, **cuando** se pasa a modo sin conexión y se recarga, **entonces** la app abre, con la tipografía Nunito, en `/`, `/crear` y `/importar`, sin errores de consola.
- [x] **Dado** que existe una versión nueva, **cuando** el usuario abre la app, **entonces** ve «Hay una versión nueva» con un botón **Actualizar**; **nunca se recarga sola** en medio de lo que hace el usuario, y tras actualizar no queda ninguna versión vieja en caché.
- [x] **Dado** el aviso de actualización, **cuando** se usa con teclado o lector de pantalla, **entonces** el botón se alcanza con Tab, mide 44 px o más y el aviso se anuncia (`role="status"`).
- [x] **Dado** la guardia de privacidad, **cuando** corre sobre el código nuevo (registro del Service Worker, manifiesto), **entonces** sigue en verde: el Service Worker solo guarda y sirve archivos de la propia app y no hace ninguna petición a otro sitio.

### Historia 2: Cabeceras de seguridad

> Como responsable del proyecto, quiero que el navegador bloquee todo lo que no venga de la propia app, para cumplir la regla de que nada sale ni entra del dispositivo.

**Criterios de aceptación**

- [x] **Dado** `public/_headers`, **cuando** se lee, **entonces** define una **CSP restrictiva** (`default-src 'self'`; scripts, estilos, fuentes, imágenes y conexiones solo de `'self'`, y `data:` únicamente para imágenes; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, una `Permissions-Policy` que deshabilita cámara, micrófono y geolocalización, y `X-Robots-Tag: noindex`.
- [x] **Dado** la app compilada servida **con esas mismas cabeceras aplicadas**, **cuando** se recorre Bienvenida → Crear perfil → Perfil creado y se usa sin conexión, **entonces** no se dispara ninguna violación de CSP (`securitypolicyviolation`) y la app funciona igual.
- [x] **Dado** `dist/`, **cuando** se revisan sus archivos, **entonces** no contiene `eval`, `new Function` ni referencias a otros sitios.
- [x] **Dado** el Service Worker (`sw.js`) y el manifiesto, **cuando** se sirven, **entonces** nunca se cachean en el navegador por más de unos minutos (`Cache-Control: no-cache`), para que las actualizaciones lleguen.

### Historia 3: GitHub, revisión automática y despliegue a `dev`

> Como responsable del proyecto, quiero que cada cambio pase el arnés antes de llegar a los usuarios, para no publicar nada roto en el único sitio que existe.

**Criterios de aceptación**

- [x] **Dado** `.github/workflows/ci.yml`, **cuando** se abre un Pull Request o se empuja a `main`, **entonces** ejecuta, desde una copia limpia, `npm ci`, `npm run check` (incluye compilación y pruebas de navegador) y `npm audit --audit-level=high`, con Node 22.
- [x] **Dado** el flujo, **cuando** se revisa, **entonces** usa **solo acciones oficiales de GitHub** (`actions/*`), **ningún secreto**, permisos mínimos (`contents: read`) y ninguna acción de terceros (cadena de suministro).
- [x] **Dado** un Pull Request con una prueba rota a propósito, **cuando** corre el CI, **entonces** sale en **rojo** y no se puede fusionar (si Edson elige repositorio público, con protección de la rama `main`; ver decisión 2).
- [x] **Dado** una fusión a `main`, **cuando** termina, **entonces** Cloudflare Pages compila (`npm run build`, carpeta `dist`) y publica en `https://<nombre>-dev.pages.dev` **sin claves ni tokens guardados** (decisión 3).
- [x] **Dado** el sitio publicado, **cuando** se abre `/crear` directamente o se recarga ahí, **entonces** muestra Crear perfil (no un error 404) y `/?leccion=3` muestra la Bienvenida.
- [x] **Dado** el sitio publicado, **cuando** Edson lo abre en su celular, **entonces** se instala, abre sin conexión y, tras un segundo despliegue mínimo, muestra el aviso de versión nueva.
- [x] **Dado** el historial de Git antes de subirlo, **cuando** se revisa, **entonces** los autores usan el correo `noreply` de GitHub (no el correo del trabajo) y ningún documento contiene rutas de tu usuario de Windows (decisión 4).

### Historia 4: Cerrar los pendientes del arnés

> Como equipo de desarrollo, quiero que el arnés sea confiable, para fiarme de un «verde».

**Criterios de aceptación**

- [x] **Dado** una copia limpia del repositorio (clon nuevo, `npm ci`), **cuando** se corre `npm run test:unit` por **primera vez**, **entonces** pasa. Se repite en CI 3 veces seguidas sin fallo. Si el error `reading 'config'` aparece, se **investiga la causa** (no se reintenta a ciegas) y se documenta en `docs/ai-dlc.md`.
- [x] **Dado** la pregunta abierta de los hooks (`docs/ai-dlc.md`, sección 8), **cuando** se cierra el Bolt, **entonces** hay una decisión escrita (hacer o no hacer) con el motivo y, según decisión 5, el hook queda configurado y probado o descartado en `docs/`.
- [x] **Dado** `docs/`, **cuando** se cierra el Bolt, **entonces** reflejan lo construido: `plan-tecnico.md` (4.4 con la URL real y el flujo), `roadmap.md` (fase 3 Hecha), `decisiones.md` (nueva decisión sobre el despliegue y sobre qué se puede cambiar del nombre) y `bolts/README.md`.

## 4. Contratos de datos

No hay datos nuevos. Solo una configuración y un componente:

```ts
// src/pwa/aviso-actualizacion.tsx (componente; sin lógica de datos)
// Muestra «Hay una versión nueva» con el botón «Actualizar» cuando el Service Worker
// termina de bajar una versión nueva. Nunca recarga por su cuenta.
export function AvisoActualizacion(): JSX.Element | null;
```

Manifiesto y cabeceras viven como archivos (`vite.config.ts` y `public/_headers`).

## 5. Fuera de alcance

- **Guardar datos** (IndexedDB, Dexie) y pedir almacenamiento persistente (`navigator.storage.persist()`): **fase 4**. Hasta entonces el sitio no guarda nada.
- Nombre definitivo (P-01) y dominio propio.
- Entorno de pruebas separado, vistas previas por rama y analítica de cualquier tipo.
- Selector manual de tema, pantalla de Ajustes y botón «Instalar» propio dentro de la app (se usa el del navegador).
- Notificaciones push (no se usan nunca: requieren servidor).

## 6. Decisiones pendientes para Edson

1. **Nombre del sitio.** Propongo el proyecto de Cloudflare **`turboletras-dev`** → `https://turboletras-dev.pages.dev` (si está ocupado, Cloudflare te lo dice y probamos otro). **No hay costo en equivocarse ahora**: hasta la fase 4 la app no guarda nada, así que cambiar la URL antes no pierde datos de nadie. Lo que sí es obligatorio es fijar el nombre definitivo (P-01) **antes de invitar al piloto**.
2. **Repositorio público o privado.** Propongo **público**: es un proyecto de investigación sin fines de lucro, no hay secretos (la app no tiene claves) y es la única forma **gratuita** de que GitHub **impida fusionar** un Pull Request con el CI en rojo. Con un repositorio privado el CI funciona igual, pero la protección de la rama solo se puede **recomendar**, no imponer, sin pagar. Un repositorio público expone la documentación y el código.
3. **Cómo se publica.** Propongo la **integración nativa de Cloudflare con GitHub**: Cloudflare compila y publica cada fusión a `main`, y **no se guarda ningún token ni secreto en GitHub**. La alternativa (publicar desde GitHub Actions con un token de Cloudflare) añade un secreto y una acción de terceros; no la recomiendo.
4. **Limpiar el historial antes de subir.** Hoy cada commit lleva tu correo del trabajo y un documento menciona tu carpeta de Windows con tu usuario. En un repositorio público eso quedaría visible para siempre. Propongo, **antes del primer `push`**, reescribir el historial local (aún no hay copia en ningún otro lado) para usar el correo `noreply` que GitHub te da y quitar esa ruta. **Respuesta de Edson (2026-12-21):** no usará el correo del trabajo; usará su **cuenta personal** de GitHub porque es un proyecto de investigación. El correo `noreply` de esa cuenta se conoce al crearla (GitHub → Settings → Emails); con él se reescribe el historial antes del primer `push`.
5. **Hooks de Claude Code.** Propongo **no añadir hooks por ahora** y dejarlo escrito: el arnés ya corre en CI y en cada cierre de Bolt, y un hook que ejecute `check:rapido` en cada parada se vuelve lento y ruidoso en las sesiones de planificación. Se reabre si vemos que se «olvida» correr el arnés. La alternativa es un hook que solo corra cuando cambió `src/`.
6. **Ícono.** Genero los íconos desde el logo aprobado (cuadrado violeta, T blanca, punto rojo) con un script que usa el Chromium que ya tenemos (**sin dependencias nuevas**). Si prefieres un dibujo de Safy como ícono, dímelo antes de aprobar.

## 7. Dependencias nuevas

| Paquete | Tipo | Para qué |
|---|---|---|
| `vite-plugin-pwa` | Desarrollo | Manifiesto, Service Worker y registro (de la lista aprobada, `docs/ai-dlc.md` 8.2) |

Instalarlo trae `workbox-*` como dependencias suyas (la guardia de privacidad revisa que no añadan nada que salga del dispositivo). Nada más. Las acciones de GitHub son solo `actions/checkout` y `actions/setup-node`.

## 8. Plan de pruebas

`@QA` las escribe **antes** de que `@Builder` implemente (D-31).

| Criterio | Tipo | Cubre |
|---|---|---|
| Manifiesto: nombre, `lang`, `display`, `start_url` sin parámetros, colores, íconos declarados (lee el manifiesto compilado) | Unitaria / E2E sobre `dist/` | Historia 1 |
| Íconos: existen, son PNG y miden exactamente 192, 512, 512 *maskable* y 180 (lee la cabecera del PNG) | Unitaria | Historia 1 |
| Sin conexión: tras una primera visita y el registro del Service Worker, recargar en `/`, `/crear` y `/importar` funciona, con Nunito y sin errores | E2E (Playwright, `setOffline`) | Historia 1 |
| Aviso de actualización: aparece, es accesible con teclado, mide 44 px o más y no recarga solo | E2E con una segunda compilación simulada, o prueba manual en `dev` si no es viable | Historia 1 |
| Guardia de privacidad sobre el código nuevo; el Service Worker no pide nada fuera del origen | Unitaria + E2E (peticiones) | Historia 1 |
| `_headers`: contiene cada directiva y cabecera pedida; `sw.js` con `no-cache` | Unitaria (lee el archivo) | Historia 2 |
| Recorrido completo servido **con las cabeceras de `_headers` aplicadas** y sin eventos `securitypolicyviolation` | E2E (las cabeceras se inyectan desde el propio archivo) | Historia 2 |
| `dist/` sin `eval`, `new Function` ni URL externas | Unitaria (lee `dist/`) | Historia 2 |
| `ci.yml`: Node 22, `npm ci`, `npm run check`, `npm audit`, permisos mínimos, solo `actions/*`, sin `secrets.` | Unitaria (lee el YAML) | Historia 3 |
| Pull Request con prueba rota a propósito sale en rojo; el correcto sale en verde | **Manual en GitHub**, con captura en el Resultado | Historia 3 |
| `/crear` directo y `/?leccion=3` en el sitio publicado; instalación, modo avión y aviso de versión nueva en tu celular | **Manual en `dev`** (Edson, con mi guía) | Historias 1 y 3 |
| Historial sin correo del trabajo ni rutas de Windows (`git log` y búsqueda en `docs/`) | Comando en el cierre; resultado en el Resultado | Historia 3 |
| `npm run test:unit` en clon limpio, primera ejecución, y 3 veces en CI | Manual + CI | Historia 4 |

Casos borde: abrir la app instalada y sin conexión por primera vez tras instalar; versión nueva mientras hay una pestaña abierta; dos pestañas con versiones distintas; recarga forzada; `sw.js` que falla al registrarse (la app debe seguir funcionando sin PWA); Safari/iPhone sin instalar.

## 8 bis. Cambios durante la construcción

- **Workers en lugar de Pages (2026-12-21).** Al conectar el repositorio, el panel de Cloudflare creó un proyecto de **Workers con archivos estáticos** (`https://turboletras.<subdominio>.workers.dev`) y no uno de Pages (`turboletras-dev.pages.dev`). Funciona igual para una app estática (reglas de rutas, `_headers`, gratis), así que se conserva y se documenta en D-39. Se agrega `wrangler.jsonc` al repositorio para que la configuración sea la nuestra y no la que Cloudflare inventa en cada compilación (la primera vez intentó modificar `package.json` y añadir dependencias *dentro de su servidor de compilación*; no quedó nada en el repositorio).
- **Subdominio de la cuenta.** Cloudflare lo había tomado del correo personal (`ewao05`); el 2026-12-21 Edson lo cambió a **`lee-mejor`**. Dirección vigente: `https://turboletras.lee-mejor.workers.dev` (verificada: `/`, `/crear`, `/?leccion=3` y la fuente responden 200). El certificado tardó unos minutos en estar listo. Cambiarlo de nuevo cambiaría el origen y, con él, los datos guardados (hoy no hay ninguno).
- **Cloudflare añade a sus respuestas las cabeceras `Report-To` y `NEL`** (informes de errores de red, con 0 % de muestreo). Son del servicio, no de la app, y no se pueden quitar desde `_headers`. Se anota como límite conocido de la privacidad del hosting.
- **Compilaciones de ramas distintas de `main`**: Cloudflare las ejecuta por defecto; se pueden apagar en Settings → Builds → Branch control, para respetar «un único sitio».

## 9. Cómo probarlo (para el checkpoint 2)

Primero hay pasos que **solo tú puedes hacer** (te los doy uno por uno, con capturas de qué pulsar, cuando aprobes el plan):

1. **Crear la cuenta personal de GitHub** (no la del trabajo) y un repositorio vacío; decirme su correo `noreply`.
2. **Crear la cuenta de Cloudflare** (gratuita) y conectar ese repositorio a **Pages** (compilación `npm run build`, carpeta `dist`).
3. Si el repositorio es público, **activar la protección de `main`** que exige el CI en verde.
4. Abrir el link en tu celular, **instalar** la app, probar el **modo avión** y ver el **aviso de versión nueva** tras mi segundo despliegue.

Yo me encargo del resto (código, íconos, cabeceras, CI, subir el código y comprobar los despliegues). En el cierre verás en una tabla: CI en verde, link publicado, `npm run check` en verde y las comprobaciones manuales.

---

## Resultado

- **Plan aprobado por Edson (checkpoint 1):** 2026-12-21, con las seis propuestas (nombre `turboletras-dev` luego sustituido por el proyecto de Workers `turboletras`, repositorio público, publicación nativa de Cloudflare, sin hooks, ícono con el logo, correo personal).
- **Arnés (`npm run check`) y CI:** en verde: 198 pruebas unitarias y 41 E2E en local; `arnes` en verde en GitHub (Linux, copia limpia, incluida `npm audit --audit-level=high`). Prueba de rojo: el PR #2 con una prueba rota a propósito salió en rojo y quedó bloqueado (`arnes` es requisito de `main`); se cerró sin fusionar y se borró la rama.
- **Link publicado:** `https://turboletras.lee-mejor.workers.dev` (`/`, `/crear`, `/?leccion=3`, manifiesto y `sw.js` responden 200 con las cabeceras de seguridad).
- **Pruebas manuales de Edson en el celular:** A, instalar con ícono: pasa. B, sin conexión: pasa en iPhone abriendo la app instalada **una vez con internet** antes (con «Abrir como app web» activado, la app instalada tiene almacenamiento propio, separado de Safari). C, aviso de versión nueva tras un segundo despliegue (PR #3): pasa; «Actualizar» cambió el texto.
- **Hallazgos del revisor:** sin bloqueantes pendientes.
- **Dependencias nuevas:** `vite-plugin-pwa` 1.1.0 (aprobada). Deja 3 avisos **moderados** de `npm audit` (`glob`/`minimatch`, solo en herramientas de compilación vía workbox-build); `npm audit fix` no los resuelve y el CI exige solo nivel alto.
- **Decisión sobre los hooks:** descartados (ver `docs/ai-dlc.md`).
- **Fallo intermitente de Vitest en el PC de Edson** (`reading 'config'`): no se pudo provocar a voluntad; no apareció en CI (Linux, copia limpia). Hipótesis sin confirmar: antivirus de Windows tras mucho movimiento de archivos. Si reaparece en CI se investiga la causa.
- **Cloudflare, compilaciones de ramas:** fallaban por una causa no diagnosticada (con `wrangler` local sí funcionaban); Edson las apagó (Branch control). `main` compila y publica en verde.
- **Nota de uso para iPhone:** abrir la app instalada una vez con internet antes de usarla sin conexión. Queda como idea evaluar un aviso dentro de la app en un Bolt futuro.
- **Aprobación de Edson (checkpoint 2):** 2026-12-21.
- **Commit o PR:** #1 (Bolt completo), #3 (prueba del aviso de versión nueva) y el PR de documentos de cierre.
