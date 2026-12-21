# Bolt 007: Sistema de diseño en código, Bienvenida y Crear perfil

- **UT:** UT-1 (Base y arnés)
- **Fase:** 3 (base del proyecto y página de entrada), segundo Bolt
- **Estado:** Cerrado (2026-12-21)
- **Rama:** `bolt/007-sistema-de-diseno-y-entrada`
- **Fecha de plan:** 2026-12-18
- **Cierre:** *(pendiente)*

## 1. Qué se construye

Las primeras pantallas reales de la app, fieles a la [maqueta aprobada](../diseno/maqueta/index.html) (Bolt 002) y a la identidad de [diseno-ui.md](../diseno-ui.md):

- El **sistema de diseño en código**: colores en claro y oscuro, la tipografía **Nunito alojada en la propia app**, botones, tarjetas, campo de texto, notas, avatares (los 12 animales de la maqueta) y **Safy** en tres poses (saludo, pensando, celebrando).
- La pantalla **Bienvenida** («Hola, soy Safy»), la pantalla **Crear perfil** (avatar y apodo con validación) y **Perfil creado**.
- **No se guarda nada todavía** (eso es la fase 4): el perfil vive solo mientras la pantalla está abierta.

Los enlaces «Ya tengo un respaldo» y «Ya tengo un perfil en este equipo» llevan a una pantalla sencilla de «Esto llega pronto» (decisión 1), porque esas pantallas son de la fase 4.

## 2. Cómo se verá funcionando

- Abres `http://localhost:5173` y ves a Safy saludando, «Hola, soy Safy», el lema «Lee mejor, jugando.» y los botones **Empezar**, **Ya tengo un respaldo** y **Ya tengo un perfil en este equipo**, igual que en la maqueta.
- **Empezar** abre **Crear perfil**: eliges un avatar entre 12 animales, escribes un apodo y el botón **Listo** se enciende solo cuando el apodo es válido, con mensajes amables («¡Buen apodo!», «Escribe al menos 2 letras.»).
- **Listo** muestra **¡Perfil creado!** con Safy celebrando, tu avatar y tu apodo, y una nota de que por ahora no se guarda.
- Si tu celular o computador está en **modo oscuro**, la app se ve oscura automáticamente. Con «reducir movimiento» activado no hay animaciones.
- Se ve bien a 360, 768 y 1280 px, y todo se puede usar con el teclado.

## 3. Historias y criterios de aceptación

### Historia 1: Sistema de diseño en código

> Como persona que usa la app, quiero que se vea y se sienta como la identidad aprobada, para reconocerla y usarla cómoda en claro y en oscuro.

**Criterios de aceptación**

- [x] **Dado** `src/estilos/tokens.css`, **cuando** se leen sus colores, **entonces** coinciden con la paleta C de la maqueta (violeta `#6D3FD6`, turquesa `#14B8A6`, punto rojo `#E11D48` y sus variantes oscuras) y existen en tema claro y oscuro.
- [x] **Dado** cada par de texto y fondo del sistema (texto, texto atenuado, texto sobre botón, enlace, mensaje de error, estado correcto), **cuando** se calcula su contraste, **entonces** cumple **AA (4,5:1)**, y el anillo de foco cumple **3:1** contra el fondo y contra las tarjetas, en claro y en oscuro. *(Prueba unitaria que lee los colores del CSS.)*
- [x] **Dado** la tipografía, **cuando** se abre la app sin conexión a internet, **entonces** el texto se ve en **Nunito** servida desde la propia app (`public/fonts/`), con la licencia OFL incluida, y la prueba de navegador confirma `document.fonts.check` y **cero** peticiones a otros sitios.
- [x] **Dado** el dispositivo en modo oscuro (o claro), **cuando** se abre la app, **entonces** usa el tema correspondiente sin parpadeo ni intervención del usuario.
- [x] **Dado** `prefers-reduced-motion`, **cuando** se abre la app, **entonces** el rebote de Safy y las transiciones no se animan.
- [x] **Dado** los componentes **Botón** (principal, secundario, enlace), **Tarjeta**, **Nota**, **Campo de texto**, **Avatar** y **Safy**, **cuando** se usan por teclado o toque, **entonces** miden **44 px o más**, muestran un anillo de foco visible y se comportan como en la maqueta.
- [x] **Dado** **Safy**, **cuando** se muestra en las poses saludo, pensando y celebrando, **entonces** es un dibujo propio en SVG (sin imágenes externas) y está oculto a los lectores de pantalla porque es decorativo.
- [x] **Dado** la lista de avatares, **cuando** se consulta, **entonces** hay **12** con identificadores únicos (`zorro`, `panda`, `buho`, `pulpo`, `unicornio`, `tortuga`, `gato`, `rana`, `pinguino`, `leon`, `conejo`, `delfin`) y cada uno con nombre accesible.

### Historia 2: Bienvenida y Crear perfil (sin guardar)

> Como persona que abre la app por primera vez, quiero empezar con un perfil sencillo, sin correo ni contraseña, para entrar sin dar datos personales.

**Criterios de aceptación**

- [x] **Dado** que abro `/`, **cuando** carga, **entonces** veo «Hola, soy Safy» como título principal, «Lee mejor, jugando.», los tres botones/enlaces de la maqueta y la nota «Tu progreso se guarda solo en este dispositivo. No pedimos correo ni contraseña.».
- [x] **Dado** la Bienvenida, **cuando** toco **Empezar**, **entonces** voy a **Crear perfil**; con el botón Atrás del navegador vuelvo a la Bienvenida.
- [x] **Dado** Crear perfil, **cuando** abro la pantalla, **entonces** el avatar por defecto es el zorro, el botón **Listo** está apagado y el campo de apodo no muestra error.
- [x] **Dado** el campo de apodo, **cuando** escribo, **entonces** la regla es: sin contar espacios de los extremos, **de 2 a 16 letras**; veo «Escribe al menos 2 letras.» con 1, «¡Buen apodo!» con 2 a 16 y «Máximo 16 letras (N ahora).» con 17 o más; **Listo** solo se enciende con un apodo válido. Los mensajes se anuncian a lectores de pantalla (`role="status"`, `aria-live="polite"`).
- [x] **Dado** los avatares, **cuando** elijo uno con toque o con el teclado (flechas y Espacio), **entonces** queda marcado, la vista previa grande cambia y el anillo de foco se ve.
- [x] **Dado** un apodo válido, **cuando** toco **Listo** (o presiono Enter en el campo), **entonces** veo **¡Perfil creado!** con mi avatar y mi apodo, y la nota «Por ahora tu perfil no se guarda: eso llega en la siguiente fase.».
- [x] **Dado** que recargo la pantalla **Perfil creado**, **cuando** carga, **entonces** vuelvo a la Bienvenida (no hay nada guardado) sin errores.
- [x] **Dado** un apodo con caracteres especiales (`<b>Hola</b>`, emojis, tildes y «ñ»), **cuando** lo escribo y creo el perfil, **entonces** se muestra **como texto**, nunca como HTML.
- [x] **Dado** una dirección con parámetros (`/?leccion=3`) o una ruta desconocida (`/xyz`), **cuando** se abre, **entonces** se ignoran los parámetros y se muestra la Bienvenida (D-32).
- [x] **Dado** «Ya tengo un respaldo» o «Ya tengo un perfil en este equipo», **cuando** los toco, **entonces** veo la pantalla «Esto llega pronto» con un botón para volver.
- [x] **Dado** cada pantalla a **360, 768 y 1280 px**, **cuando** la reviso, **entonces** no hay scroll horizontal, todo queda dentro de la pantalla y el contenido va centrado en una columna de hasta 480 px.
- [x] **Dado** el recorrido con **Tab**, **cuando** avanzo por cada pantalla, **entonces** todo control recibe el foco en un orden natural y, al abrir una pantalla, el foco queda en su título.

## 4. Contratos de datos

Sin cambios en el modelo de datos persistente (no se guarda nada). Contratos de código nuevos, para que `@Builder` los lleve a `src/`:

```ts
// src/diseno/safy.tsx
export type PoseSafy = "saludo" | "pensando" | "celebrando";

// src/features/perfiles/avatares.ts: mismos identificadores que usará la tabla `perfiles.avatar`
export interface Avatar {
  id: string; // "zorro" | "panda" | "buho" | "pulpo" | "unicornio" | "tortuga" | "gato" | "rana" | "pinguino" | "leon" | "conejo" | "delfin"
  nombre: string; // nombre accesible, por ejemplo "Zorro"
}
export const AVATARES: readonly Avatar[];

// src/features/perfiles/apodo.ts: función pura
export type ResultadoApodo =
  | { valido: true; apodo: string; mensaje: string } // apodo ya sin espacios de los extremos
  | { valido: false; mensaje: string }; // mensaje vacío si el campo está vacío
export function validarApodo(texto: string): ResultadoApodo;

// Solo en memoria, sin guardar (la tabla `perfiles` llega en la fase 4)
export interface PerfilNuevo {
  apodo: string;
  avatarId: string;
}
```

## 5. Fuera de alcance

- Guardar perfiles, elegir perfil, importar respaldo (fase 4): aquí solo hay pantallas «llega pronto».
- Punto de partida, ruta, lección, lector, resultados, logros, perfil y ajustes (fases 4 a 7).
- Selector manual de tema (claro, oscuro, auto): llega con Ajustes (decisión 4).
- La tipografía **Literata** del lector (fase 5).
- PWA instalable, GitHub, CI, cabeceras de seguridad y despliegue (**Bolt 008**).
- Pruebas de componentes con Testing Library (no está en las dependencias aprobadas): los componentes se prueban en el navegador con Playwright.

## 6. Decisiones pendientes para Edson

1. **Enlaces a pantallas que aún no existen.** «Ya tengo un respaldo» y «Ya tengo un perfil en este equipo» llevan a una pantalla «Esto llega pronto». La alternativa es ocultarlos hasta la fase 4 (la Bienvenida quedaría con un solo botón). Propongo dejarlos visibles para validar el diseño completo.
2. **React Router desde ahora, con direcciones limpias** (`/crear`, `/creado`) y no con `#`. Está en la lista aprobada y se usará en todo el proyecto. Cloudflare Pages las soporta sin configuración extra y el Bolt 008 lo comprueba. La alternativa son direcciones con `#`, como la maqueta.
3. **Tipografía.** Solo **Nunito** ahora; **Literata** se agrega en la fase 5, cuando haya lector. Los archivos de la fuente (formato `woff2`, licencia libre OFL) se bajan **una sola vez** desde el paquete público `@fontsource-variable/nunito`, se copian a `public/fonts/` y el paquete **no queda como dependencia** del proyecto (no se agrega nada a `package.json`).
4. **Tema.** Por ahora sigue automáticamente al dispositivo (claro u oscuro). El selector manual del ajuste «Tema» llega con la pantalla de Ajustes.
5. **Carpeta del sistema de diseño.** Propongo `src/diseno/` para los componentes (botón, tarjeta, Safy…) y `src/estilos/` para los colores y la tipografía; las pantallas van en `src/features/`. Esa carpeta no está en la estructura de [plan-tecnico.md](../plan-tecnico.md) 4.3: la agrego al cerrar.

## 7. Dependencias nuevas

| Paquete | Tipo | Para qué |
|---|---|---|
| `react-router` | Aplicación | Direcciones y navegación entre pantallas (de la lista aprobada; decisión 2) |

Nada más. La fuente no es una dependencia (decisión 3).

## 8. Plan de pruebas

`@QA` las escribe **antes** de que `@Builder` implemente (D-31).

| Criterio | Tipo | Cubre |
|---|---|---|
| `validarApodo`: vacío, solo espacios, 1 letra, 2, 16, 17 y 20 letras, espacios en los extremos, tildes y «ñ», emoji, texto con `<b>` | Unitaria (Vitest) | Historia 2 |
| Lista de avatares: 12, ids únicos, todos con nombre | Unitaria | Historia 1 |
| Paleta: los colores de `tokens.css` coinciden con los de la maqueta en claro y oscuro | Unitaria (lee el CSS) | Historia 1 |
| Contraste AA (4,5:1) de cada par texto/fondo y 3:1 del foco, en claro y oscuro | Unitaria (calcula con los colores del CSS) | Historia 1 |
| La fuente: existen los `woff2` que declara el CSS, está la licencia OFL y ninguna regla `@font-face` apunta fuera de la app | Unitaria | Historia 1 |
| Bienvenida: título, lema, botones y nota | E2E (Playwright) | Historia 2 |
| Empezar → Crear; Atrás del navegador; avatar por defecto; Listo apagado | E2E | Historia 2 |
| Validación en vivo, mensajes y `aria-live`; Listo se enciende solo con apodo válido; Enter en el campo | E2E | Historia 2 |
| Avatares con teclado (flechas y Espacio) y con toque; vista previa | E2E | Historia 2 |
| Perfil creado muestra avatar y apodo como texto (incluido `<b>Hola</b>`); recargar vuelve a `/` | E2E | Historia 2 |
| `/?leccion=3` y `/xyz` muestran la Bienvenida; los enlaces «llega pronto» y su botón Volver | E2E | Historia 2 |
| 360, 768 y 1280 px: sin scroll horizontal, todo dentro de la pantalla, controles de 44 px o más, columna de hasta 480 px | E2E | Historias 1 y 2 |
| Tab: orden natural, foco visible y foco en el título al abrir cada pantalla | E2E | Historia 2 |
| Modo oscuro y modo claro del dispositivo: la app cambia de tema | E2E (emulación) | Historia 1 |
| Movimiento reducido: Safy no rebota y no hay transiciones | E2E (emulación) | Historia 1 |
| Nunito carga desde la app (`document.fonts.check`), sin peticiones externas y sin errores de consola | E2E | Historia 1 |
| Parecido visual con la maqueta (Bienvenida, Crear y Creado en claro y oscuro, a 360 y 1280 px) | **Revisión de capturas por Claude**, anotada en el Resultado | Historias 1 y 2 |

Casos borde: apodo pegado de más de 20 letras (el campo corta en 20 y la validación avisa de que pasa de 16); apodo de solo espacios; cambiar el avatar después de escribir el apodo; volver atrás desde «Perfil creado»; un parámetro en la dirección; dos pestañas abiertas.

## 9. Cómo probarlo (para el checkpoint 2)

Yo ejecuto los comandos y dejo `npm run dev` corriendo. Tú:

1. Abres `http://localhost:5173` en el computador **y en el celular** (el celular debe estar en la misma red Wi-Fi; te doy la dirección exacta).
2. Recorres: Bienvenida → **Empezar** → eliges un avatar, escribes un apodo (prueba con uno de 1 letra, con espacios, con 17 letras y con uno normal) → **Listo**.
3. Pruebas **Ya tengo un respaldo** y **Ya tengo un perfil en este equipo**, y el botón Atrás del navegador.
4. Cambias el modo oscuro de tu dispositivo y compruebas que la app lo sigue.
5. Pruebas con el teclado (Tab, flechas, Enter).
6. Comparas con la maqueta (`docs/diseno/maqueta/index.html`, pantallas Bienvenida, Crear perfil y Perfil creado) y me dices qué cambiarías.
7. Apruebas el cierre, o me dices qué cambiar.

---

## Resultado *(se completa al cerrar)*

- **Corrección al plan (2026-12-18):** el plan decía 10 avatares por error; la maqueta aprobada tiene **12** (se agregan `panda` y `buho`). Se construyen los 12 de la maqueta.
- **Plan aprobado por Edson (checkpoint 1):** 2026-12-18, con las cinco propuestas (enlaces a pantallas «llega pronto»; React Router con direcciones limpias; solo Nunito local sin dependencia nueva de fuentes; tema automático; carpeta `src/diseno/`).
- **Arnés (`npm run check`):** en verde. Tipos y Biome sin errores (5 avisos de orden de reglas CSS, no bloquean), **167/167 pruebas unitarias**, contenido, compilación y **30/30 pruebas de navegador** (27 nuevas + 3 del Bolt 006, una de ellas actualizada porque el título «En construcción» ya no existe).
  - `@QA` escribió las pruebas antes de implementar (`apodo`, `avatares`, `tokens`, `e2e/entrada.spec.ts`). Contraste AA (4,5:1) y foco (3:1) calculados desde el CSS, claro y oscuro; paleta idéntica a la maqueta.
  - Ajuste a una prueba de `@QA` ya escrita: en el orden de Tab, el primer Tab «entra» a la página sobre el título enfocado (efecto del navegador sin ventana activa); se filtra el título.
  - Fallo intermitente de Vitest (`reading 'config'`) apareció otra vez tras instalar y persistió unas 6 ejecuciones seguidas; se resolvió solo tras ejecutar una prueba mínima. Sigue sin causa conocida: investigar en el Bolt 008 (CI).
- **Parecido con la maqueta (capturas):** revisadas por Claude en claro y oscuro a 390 px y en claro a 1280 px (Bienvenida, Crear perfil con avatar Panda y Perfil creado): mismos colores, Safy, avatares, botones y notas que la maqueta aprobada; Nunito cargada desde `/fonts/`.
- **Hallazgos del revisor** (`@Reviewer`, hecho en la sesión principal, solo lectura): **sin bloqueantes**. Sugerencias: (1) `Perfiles.module.css` lo usan también las pantallas de `inicio`; moverlo a `src/diseno/` cuando haya más pantallas; (2) el perfil recién creado vive en una variable de módulo (`avatares.ts`) que desaparecerá cuando exista el repositorio de datos; (3) los 5 avisos de Biome sobre especificidad CSS se pueden ordenar después.
- **Defecto hallado por Edson al probar:** en «Perfil creado» el avatar se veía grande y desalineado (usaba la vista previa de 120 px dentro de una caja de 60 px). Corregido con un tamaño chico y una prueba de navegador que lo cubre (31/31 E2E). Edson lo verificó de nuevo en `http://localhost:5173` y en su celular.
- **Aprobación de Edson (checkpoint 2):** 2026-12-21 («apruebo el bolt 7»).
- **Commit o PR:** commit local en la rama `bolt/007-sistema-de-diseno-y-entrada` (sin GitHub hasta el Bolt 008).
