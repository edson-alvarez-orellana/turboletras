# Bolt 002: Maqueta de entrada y perfiles

- **UT:** UT-0 (Diseño)
- **Fase:** 2 (maqueta navegable), primer Bolt de tres
- **Estado:** Cerrado (2026-12-17)
- **Rama:** no aplica (la maqueta no es código de producción)
- **Fecha de plan:** 2026-12-12
- **Cierre:** 2026-12-17

## 0. Cómo se divide la fase 2

| Bolt | Contenido | Pantallas |
|---|---|---|
| **002 (este)** | Entrada y perfiles | Bienvenida, crear perfil, elegir perfil, importar respaldo |
| 003 | Ruta y lección | Punto de partida, ruta del curso, explicación, juego de ejemplo, mini test |
| 004 | Lector, resultados y ajustes | Lector con el punto rojo, resultados, perfil y logros, ajustes y respaldo; revisión final en móvil, tablet y escritorio |

Los tres Bolts producen **una sola maqueta** (`docs/diseno/maqueta/index.html`) que crece. Es HTML, CSS y JavaScript sin datos reales ni servidor, y **no es código de producción**.

## 1. Qué se construye

La primera parte de la maqueta navegable de TurboLetras, con la identidad aprobada (paleta violeta, zorro **Safy**, lema "Lee mejor, jugando."): la **bienvenida**, la **pantalla de crear perfil** (apodo y avatar, sin correo ni contraseña), la **pantalla de elegir perfil** para equipos compartidos y la pantalla de **importar un respaldo**. Se ve bien en móvil, tablet y escritorio.

## 2. Cómo se verá funcionando

Al abrir la maqueta se ve a Safy saludando y el botón **Empezar**. Creas un perfil eligiendo un avatar y escribiendo un apodo, y llegas a una pantalla de "Perfil creado" (con un aviso de que la ruta se diseña en el siguiente Bolt). Si ya hay perfiles de muestra, aparece la lista para elegir uno. Los datos son de mentira y se pierden al recargar. Se publica para abrirla en el celular, igual que el tablero.

## 3. Historias y criterios de aceptación

### Historia 1: Bienvenida y crear perfil

> Como persona que abre el link por primera vez, quiero crear mi perfil con un apodo y un avatar sin dar datos personales, para empezar a usar la app.

- [x] **Dado** que abro la maqueta sin perfiles, **cuando** carga, **entonces** veo a Safy, el nombre TurboLetras, el lema y los botones **Empezar** y **Ya tengo un respaldo**.
- [x] **Dado** la bienvenida, **cuando** toco **Empezar**, **entonces** llego a "Crea tu perfil" con una cuadrícula de **12 avatares propios** (animales dibujados en SVG, sin fotos) y un campo de apodo.
- [x] **Dado** el formulario, **cuando** el apodo tiene menos de 2 o más de 16 caracteres, **entonces** el botón **Listo** queda desactivado y se explica por qué.
- [x] **Dado** el formulario, **cuando** veo el campo de apodo, **entonces** aparece el texto "Usa un apodo, no tu nombre completo" y **no se pide correo, contraseña ni edad**.
- [x] **Dado** un apodo válido y un avatar, **cuando** toco **Listo**, **entonces** veo la pantalla "¡Perfil creado!" con Safy celebrando.

### Historia 2: Elegir perfil e importar respaldo

> Como persona que comparte el equipo, quiero elegir mi perfil o recuperar mi progreso de un archivo, para seguir donde lo dejé.

- [x] **Dado** que hay perfiles de muestra, **cuando** abro la maqueta con ese ajuste, **entonces** veo tarjetas grandes con avatar, apodo, racha y XP, y un botón **+ Nuevo perfil**.
- [x] **Dado** la lista, **cuando** toco una tarjeta, **entonces** se marca como elegida y se ve "Perfil elegido".
- [x] **Dado** la pantalla de importar, **cuando** la abro, **entonces** veo cómo elegir el archivo, un **resumen de muestra** de lo que contiene (perfil, sesiones, medallas) y las tres opciones **Reemplazar**, **Guardar como copia** y **Omitir**, con una frase que explica cada una.
- [x] **Dado** la pantalla de importar, **cuando** veo el aviso, **entonces** dice que el archivo se revisa antes de usarlo y que **no se cambia nada si el archivo falla**.

### Historia 3: Responsive y accesibilidad (para este Bolt)

- [x] **Dado** un ancho de 360 px, 768 px y 1280 px, **cuando** veo cada pantalla, **entonces** no hay texto cortado ni scroll horizontal, y en escritorio el contenido queda centrado (máximo 480 px para formularios).
- [x] **Dado** cualquier botón o avatar, **cuando** lo mido, **entonces** su zona táctil es de **44 px o más** y tiene foco visible con teclado.
- [x] **Dado** el modo oscuro del sistema, **cuando** la abro, **entonces** se ve con los colores oscuros de la paleta C.
- [x] **Dado** `prefers-reduced-motion`, **cuando** se activa, **entonces** no hay rebotes ni confeti.
- [x] La maqueta **no pide recursos externos** (sin fuentes, scripts ni imágenes de terceros).

## 4. Contratos de datos

Sin cambios (la maqueta no guarda nada). Los 12 avatares y el texto de ejemplo se definen en el archivo.

## 5. Fuera de alcance

- Ruta, lecciones, lector, resultados y ajustes (Bolts 003 y 004).
- Guardar datos, validar archivos reales o exportar.
- Código de producción, React o PWA.
- Sonidos.

## 6. Decisiones pendientes para Edson

1. **Avatares:** propongo 12 animales con la misma forma redondeada de Safy (zorro, panda, búho, pulpo, unicornio, tortuga, gato, rana, pingüino, león, conejo, delfín). ¿Quieres otros temas (espacio, letras, robots)?
2. **Después de crear el perfil**, la app te lleva al **punto de partida** (Unidad 0), no directo a la ruta. ¿Estás de acuerdo con ese flujo?
3. Si **Safy** sale en la bienvenida junto al logo o grande solo (propongo grande, con el nombre debajo).

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| Sin recursos externos | Revisión del archivo (buscar `http`, `src=`, `@import`) | Privacidad |
| Anchos 360, 768 y 1280 sin desbordes | Capturas en Edge a cada ancho | Historia 3 |
| Apodo de 1 y 17 caracteres desactiva **Listo** | Prueba manual | Historia 1 |
| Flujo completo de perfil y de importar | Prueba manual en el celular | Historias 1 y 2 |

## 9. Cómo probarlo (para el checkpoint 2)

1. Abre el enlace publicado de la maqueta en el celular.
2. Toca **Empezar**, elige un avatar, escribe un apodo de 1 letra (no debe dejar) y luego uno válido.
3. Vuelve y abre la lista de perfiles de muestra; elige uno.
4. Abre **Importar respaldo** y lee el resumen y las tres opciones.
5. Gira el celular y prueba también en la computadora.
6. Dime qué cambiar y si apruebas.

---

## Resultado *(se completa al cerrar)*

- **Plan aprobado por Edson (checkpoint 1):** 2026-12-12, con avatares de animales y flujo hacia el punto de partida.
- **Pruebas hechas por Claude:** apodo de 0, 1, 17 y 2 a 16 caracteres (activa o desactiva **Listo**); 12 avatares; crear perfil con el avatar elegido; el apodo no se inserta como HTML; sin campos de correo; zonas táctiles de 44 px o más (0 incumplen); sin scroll horizontal; sin recursos externos. Capturas a 360 px (en marcos) y 1280 px. Modo oscuro visto en las capturas.
- **Revisión del código (2026-12-17):** se leyó la maqueta completa y se corrigieron los problemas encontrados. Estas correcciones se hicieron **después** de las pruebas anteriores y **no se han vuelto a probar** en un navegador:
  - **Ancho en escritorio:** el máximo pasó de 560 a 480 px (criterio de la Historia 3).
  - **Selector de archivo con teclado:** el campo ya no está oculto con `display:none`, así que recibe foco con Tab.
  - **Foco visible:** color nuevo `--focus` (`#0E8A7C` en claro, `#2DD4BF` en oscuro), con unos 4:1 de contraste; antes eran unos 2,3:1.
  - **Apodo:** el texto "Usa un apodo, no tu nombre completo" queda siempre visible; los mensajes de validación van aparte y se anuncian con `aria-live`.
  - **Importar:** las tres opciones forman un grupo (`fieldset` con `legend`).
  - **Modo oscuro:** el texto atenuado sube a `#B4BBC8` (unos 5,5:1).
  - **Avatar elegido:** lleva un aro que no depende de `:has()`, para Safari anterior a 15.4.
  - **Barra de revisión:** más espacio inferior y el aviso sube, para que no se tapen entre sí.
- **Nota para la prueba de recursos externos:** buscar `http` encuentra `http://www.w3.org/2000/svg` en los `xmlns` de los SVG. Es solo un identificador y no descarga nada; hay que ignorarlo.
- **Sin comprobar todavía:** modo claro con el celular, `prefers-reduced-motion` (solo está el CSS), el comportamiento en un iPhone real, el aspecto de los 12 avatares, y repetir en el navegador las pruebas de ancho, teclado y foco tras las correcciones.

- **Aprobación de Edson (checkpoint 2):** 2026-12-17. Las comprobaciones que figuran arriba como "sin comprobar todavía" pasan a la **revisión final de la maqueta en el Bolt 004**.
