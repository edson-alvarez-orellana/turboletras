# Bolt 005: Maqueta de perfil, logros, ajustes y respaldo, con la revisión final

- **UT:** UT-0 (Diseño)
- **Fase:** 2 (maqueta navegable), cuarto y último Bolt
- **Estado:** Cerrado
- **Rama:** no aplica (la maqueta no es código de producción)
- **Fecha de plan:** 2026-12-17
- **Cierre:** 2026-12-18

## 1. Qué se construye

Las pantallas que faltan de la fase 2 en la misma maqueta ([maqueta/index.html](../diseno/maqueta/index.html)): **Logros** (medallas), **Perfil** (racha, XP, evolución), **Ajustes** (tema, letra, meta, género, sonidos, privacidad), **Respaldo** (exportar e importar con su recordatorio) y **Borrar perfil**. Las pestañas **Logros** y **Perfil** de la ruta, que hoy solo muestran un aviso, pasan a abrir pantallas reales.

Con esto la maqueta recorre **todo** el flujo de la fase 2. El Bolt termina con una **revisión final** de toda la maqueta en móvil, tablet y escritorio, para que Edson apruebe la fase completa.

Todo con **datos de muestra y sin guardar nada** (como en los Bolts anteriores): exportar no descarga archivos, borrar no borra, y los ajustes solo cambian lo que se ve en esa sesión (tema y tamaño de letra sí se aplican a la maqueta, para que se vea el efecto).

## 2. Cómo se verá funcionando

- Desde la ruta, la pestaña **🏅 Logros** abre la colección de **8 medallas** (las de [plan-tecnico.md](../plan-tecnico.md), sección 6.6): las ganadas con color y fecha de muestra, las que faltan en gris con **cómo conseguirlas**.
- La pestaña **👤 Perfil** muestra el avatar y el apodo, la racha (actual y máxima), el XP, el nivel de la meta diaria y la **evolución**: un gráfico simple de las últimas lecturas con **comprensión y PPM efectiva juntas** (la velocidad nunca sola). Desde ahí se entra a **⚙ Ajustes**.
- **Ajustes** reúne: tema (auto, claro, oscuro), tamaño de letra (pequeña, normal, grande), meta diaria, género preferido, sonidos (apagados por defecto), **Respaldo**, **Privacidad** (aviso breve en lenguaje claro) y **Borrar perfil**.
- **Respaldo:** muestra la fecha del último, explica qué contiene el archivo y ofrece **Guardar respaldo** (de este perfil o de todos). El **recordatorio de respaldo** se ve como una tarjeta amable en la ruta cuando pasaron muchos días sin respaldar, y se puede apagar en Ajustes. **Importar** reutiliza la pantalla del Bolt 002.
- **Borrar perfil:** pide confirmación explícita, recuerda que no se puede deshacer y ofrece guardar un respaldo antes.

## 3. Historias y criterios de aceptación

### Historia 1: Ver mis logros y mi perfil

> Como persona que lee a diario, quiero ver mis medallas y mi evolución, para saber cuánto avancé sin presión.

- [x] **Dado** que estoy en la ruta, **cuando** toco Logros (en la barra inferior o en el menú lateral), **entonces** veo las 8 medallas, las ganadas con color y las demás en gris con la condición para obtenerlas.
- [x] **Dado** que estoy en Logros o Perfil, **cuando** toco Ruta, **entonces** vuelvo a la ruta; la pestaña activa siempre queda marcada (`aria-current`).
- [x] **Dado** que abro Perfil, **cuando** veo el gráfico de evolución, **entonces** cada punto muestra la **PPM efectiva junto a la comprensión** y hay una alternativa en texto (tabla o lista) para quien no ve el gráfico.
- [x] **Dado** que el perfil no tiene lecturas todavía, **cuando** abro Perfil, **entonces** el gráfico se reemplaza por un mensaje amable ("Aún no hay lecturas. Empieza con el Juego del día") y no hay números vacíos.
- [x] **Dado** que veo cualquier número de velocidad en Perfil o Logros, **cuando** lo leo, **entonces** nunca aparece sin su comprensión.

### Historia 2: Ajustes, respaldo y borrado

> Como persona que cambia de equipo o comparte el dispositivo, quiero guardar mi progreso en un archivo y poder borrarlo, para no perderlo y controlar mis datos.

- [x] **Dado** que abro Ajustes, **cuando** cambio el tema o el tamaño de letra, **entonces** la maqueta cambia al instante y los controles son accesibles por teclado.
- [x] **Dado** que abro Respaldo, **cuando** lo leo, **entonces** veo la fecha del último respaldo (o "Nunca"), qué contiene el archivo (apodo, avatar, progreso, sesiones, respuestas, medallas) y que **no sale del dispositivo por su cuenta**.
- [x] **Dado** que toco "Guardar respaldo", **cuando** elijo este perfil o todos, **entonces** la maqueta muestra el nombre sugerido (`lectura-respaldo-<apodo>-AAAA-MM-DD.json`) y un aviso de que es una maqueta (no descarga nada).
- [x] **Dado** que pasaron más de 14 días sin respaldo (estado de muestra), **cuando** estoy en la ruta, **entonces** veo una tarjeta con "Guardar respaldo" y "Más tarde", sin bloquear nada; si el recordatorio está apagado en Ajustes, no aparece.
- [x] **Dado** que toco "Importar respaldo" en Ajustes, **cuando** se abre, **entonces** veo la pantalla de importar del Bolt 002 y al volver regreso a Ajustes.
- [x] **Dado** que toco "Borrar perfil", **cuando** aparece la confirmación, **entonces** dice qué se pierde, que no se puede deshacer, ofrece guardar un respaldo antes, el botón de borrar **no es el predeterminado** y Esc o "Cancelar" la cierran.
- [x] **Dado** que confirmo el borrado en la maqueta, **cuando** termina, **entonces** voy a "Elegir perfil" y aparece un aviso de que en la maqueta no se borró nada.
- [x] **Dado** que abro Privacidad, **cuando** la leo, **entonces** el aviso (texto provisional de P-03) dice qué se guarda, dónde, que no se envía a nadie y cómo borrarlo.

### Historia 3: Revisión final de la maqueta

> Como dueño del proyecto, quiero recorrer toda la maqueta y aprobarla completa, para empezar la fase 3 sin dudas sobre las pantallas.

- [x] **Dado** que abro el menú **☰ Pantallas**, **cuando** lo recorro, **entonces** todas las pantallas (≈ 27) están agrupadas y cada una abre sin error.
- [x] **Dado** cada pantalla a **360, 768 y 1280 px**, **cuando** la reviso, **entonces** no hay scroll horizontal, todo queda dentro de la pantalla, los botones miden 44 px o más y la barra de revisión no tapa contenido.
- [x] **Dado** modo claro y oscuro, **cuando** mido el contraste, **entonces** cumple AA y el anillo de foco tiene 3:1 o más.
- [x] **Dado** que recorro cada pantalla con Tab, **cuando** avanzo, **entonces** todo control recibe el foco con anillo visible y el **orden es el natural** (de arriba abajo, de izquierda a derecha); esto se revisa **a mano**, no solo por conteo.
- [x] **Dado** `prefers-reduced-motion`, **cuando** navego, **entonces** no hay animaciones ni transiciones.
- [x] **Dado** que reviso los textos, **cuando** busco promesas, **entonces** no hay frases como "leer un libro en 20 minutos" ni velocidades sin comprensión.
- [x] **Dado** la maqueta completa, **cuando** reviso sus recursos, **entonces** no pide nada externo (fuentes, scripts, imágenes, red) y no guarda datos (sin `localStorage` ni `IndexedDB`).
- [x] **Dado** los pendientes de los Bolts 003 y 004 ("sin comprobar"), **cuando** termina la revisión, **entonces** quedan **comprobados** (salir a mitad de lectura automática, pausar en cambio de renglón, orden de Tab) o **anotados** como pendientes para dispositivos reales.
- [x] **Dado** que cambian pantallas o decisiones, **cuando** cierra el Bolt, **entonces** [diseno-ui.md](../diseno-ui.md) y [plan-tecnico.md](../plan-tecnico.md) (sección 7) reflejan lo aprobado y [roadmap.md](../roadmap.md) marca la fase 2 como hecha.

## 4. Contratos de datos

Sin cambios. La maqueta no guarda nada. Las pantallas se alinean con la tabla `perfiles` (campos `tema`, `tamano_letra`, `meta_diaria_min`, `genero_preferido`, `ultimo_respaldo`, `recordatorio_respaldo`) y con el formato de respaldo de [plan-tecnico.md](../plan-tecnico.md), sección 5.4. Si se descubre un campo que falta (por ejemplo, sonidos), se anota para la fase 4 y no se inventa en la maqueta.

## 5. Fuera de alcance

- Guardar, exportar, importar o borrar de verdad (fase 4).
- La lógica real de medallas, racha y XP (fases 6 y 7); aquí son datos de muestra.
- Sonidos reales (solo el interruptor, apagado por defecto).
- El texto legal definitivo de privacidad (P-03, fase 9): el de la maqueta es provisional.
- Reto final de la Unidad 8 y las pantallas de versiones posteriores.
- Probar en un iPhone y un Android reales: lo haces tú en el checkpoint 2; yo solo puedo emular tamaños.

## 6. Decisiones pendientes para Edson

1. **Dónde se entra a Ajustes.** Propongo un icono ⚙ dentro de **Perfil** (la barra inferior sigue con 3 pestañas: Ruta, Logros, Perfil). La alternativa es una cuarta pestaña.
2. **Medallas que faltan.** Propongo mostrarlas **en gris con la condición** ("Racha de 7 días"), porque motivan y no cuestan nada. La alternativa es ocultarlas hasta ganarlas (sorpresa).
3. **Gráfico de evolución.** Propongo las **últimas 8 lecturas con barras de PPM efectiva**, con la comprensión escrita bajo cada barra y una tabla alternativa. La alternativa es una línea de PPM efectiva a lo largo del tiempo.
4. **Borrado de perfil.** Propongo **dos pasos**: aviso con opción de guardar respaldo, y luego **escribir el apodo** para confirmar. La alternativa es un solo botón de confirmación (más simple, más fácil de equivocarse; sobre todo con niños).
5. **Recordatorio de respaldo.** Propongo que aparezca en la ruta tras **14 días** sin respaldo (valor de muestra; en la fase 4 será una constante configurable). ¿Te parece bien 14?

## 7. Dependencias nuevas

Ninguna. Sigue siendo un solo archivo HTML sin recursos externos.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| Logros, Perfil y pestañas | Automática (Edge sin ventana) | Historia 1 |
| Ajustes, respaldo, recordatorio, importar, borrar y privacidad | Automática | Historia 2 |
| Pantallas × 3 anchos, contraste AA, foco, movimiento reducido, sin recursos externos, sin almacenamiento | Automática (suite de los Bolts 003 y 004 ampliada) | Historia 3 |
| Orden natural de Tab, salir a mitad de lectura automática, pausa en cambio de renglón | Automática + revisión manual con capturas | Historia 3 |
| Aspecto general en móvil, tablet y escritorio | Capturas revisadas una a una | Historia 3 |
| Búsqueda de frases prohibidas ("libro en 20 minutos", velocidad sin comprensión) | Automática sobre el texto de la maqueta | Historia 3 |

Casos borde: perfil sin lecturas; apodo muy largo (20 caracteres) en Perfil y en la confirmación de borrado; recordatorio apagado; tema oscuro en todas las pantallas nuevas; teclado en la confirmación (trampa de foco, Esc).

## 9. Cómo probarlo (para el checkpoint 2)

1. Abre `docs/diseno/maqueta/index.html` en el celular y en la computadora.
2. Entra a la ruta y toca **Logros**: mira las medallas ganadas y las que faltan.
3. Toca **Perfil**: revisa racha, XP y evolución; entra a **⚙ Ajustes**.
4. En Ajustes cambia tema y tamaño de letra; abre **Respaldo** y toca **Guardar respaldo**; abre **Importar**.
5. Abre **Privacidad** y **Borrar perfil** (prueba escribir el apodo, cancelar y Esc).
6. Con el menú **☰ Pantallas** recorre todas las pantallas a ancho de celular, de tablet y de escritorio, y gira el celular.
7. Prueba con el teclado (Tab) en Ajustes y en la confirmación de borrado.
8. Dime qué cambiar o si apruebas la **fase 2 completa**.

---

## Resultado *(se completa al cerrar)*

- **Plan aprobado por Edson (checkpoint 1):** 2026-12-17, con las cinco propuestas (⚙ dentro de Perfil, medallas en gris con su condición, barras de las últimas 8 lecturas, borrado en dos pasos escribiendo el apodo, recordatorio a los 14 días).
- **Pruebas hechas por Claude (2026-12-17, Edge sin ventana, 261 comprobaciones, 0 fallas):** incluye todas las de los Bolts 002 a 004 (nada se rompió) más las nuevas:
  - **Logros y pestañas:** 8 medallas (4 ganadas con fecha, 4 en gris con su condición); la pestaña Logros, Perfil y Ruta navegan y la activa queda marcada en las 8 pantallas con pestañas; en escritorio (1280 px) el menú lateral aparece, navega y las pestañas inferiores se ocultan.
  - **Perfil:** 8 barras de PPM efectiva con su comprensión debajo y tabla alternativa de 8 filas; la velocidad solo aparece como "PPM efectiva"; perfil sin lecturas y perfil recién creado muestran el mensaje amable (sin NaN ni números vacíos), 0 de 8 medallas, respaldo "Nunca" y sin recordatorio.
  - **Ajustes:** tema, letra y meta cambian la maqueta al instante (y llegan al perfil, la ruta y el lector); la barra de revisión sincroniza el tema; recorrido con Tab completo.
  - **Respaldo:** fecha del último, contenido del archivo y aviso de que no sale del dispositivo; nombre sugerido (este perfil / todos, limpio de tildes, eñes y espacios); Guardar avisa que es maqueta y marca el respaldo de hoy; importar desde Respaldo vuelve a Respaldo (desde la bienvenida sigue volviendo a la bienvenida); recordatorio a los 16 días con Guardar respaldo y Más tarde, y no aparece si se apaga en Ajustes.
  - **Borrar perfil:** el foco inicial está en Cancelar; paso 2 pide el apodo (acepta mayúsculas y espacios de más) y el botón se enciende solo si coincide; foco atrapado, Esc y Cancelar cierran y devuelven el foco; confirmar va a Elegir perfil con el aviso de que no se borró nada (los perfiles siguen todos); el diálogo cabe en pantalla a 360, 768 y 1280 px con un apodo de 20 letras.
  - **Revisión final:** 27 pantallas × 3 anchos sin scroll horizontal, todo dentro de la pantalla y zonas de 44 px o más; contraste AA claro y oscuro; Tab en las 26 pantallas sin diálogo; movimiento reducido; sin recursos externos, sin `localStorage`/`IndexedDB`/cookies; sin promesas ("en 20 minutos", "el doble", "garantizado"); ninguna cifra "N PPM" sin comprensión fuera del lector y los resultados.
  - **Pendientes de los Bolts 003 y 004, ahora comprobados:** salir a mitad de una lectura automática (pausa, confirma, "Seguir aquí" la deja en pausa y "Salir" apaga los temporizadores); pausar justo al empezar un renglón (se queda en el grupo y el punto sigue centrado); orden de Tab de arriba abajo y de izquierda a derecha.
- **Defectos hallados por las pruebas y corregidos:** la medalla "A 300 PPM" mostraba una velocidad sin comprensión en su título; ahora se llama **"Rápido y claro"** y la condición dice "300 PPM con 80 % de comprensión o más" (en [plan-tecnico.md](../plan-tecnico.md) 6.6 se llama "Primera vez a 300 PPM"; se alinea al cerrar). El resto de fallas de la primera corrida eran errores del propio script de pruebas.
- **Observaciones para ti (no bloquean):**
  - El botón **← Volver** va antes del título, y al abrir cada pantalla el foco queda en el título; con Tab se pasa directo al contenido y a "Volver" se llega con Shift+Tab. Es el patrón habitual; dime si prefieres otro.
  - En escritorio, el orden de Tab recorre primero el menú lateral y luego el contenido.
  - El botón Pausa del modo automático sigue pequeño (sin cambio).
- **Sin comprobar todavía:** el aspecto en un iPhone y un Android reales y con la tipografía Literata verdadera (la maqueta usa una serif del sistema); y el "se siente bien" del conjunto, que lo juzgas tú.
- **Documentos actualizados al cerrar:** [diseno-ui.md](../diseno-ui.md) (5.8), [plan-tecnico.md](../plan-tecnico.md) (6.6 y sección 7), [decisiones.md](../decisiones.md) (D-38), [roadmap.md](../roadmap.md) (fase 2 hecha) y el README del proyecto.
- **Aprobación de Edson (checkpoint 2):** 2026-12-18 ("apruebo el bolt 5"). Con esto **queda aprobada la fase 2 completa** (maqueta de las 27 pantallas).
