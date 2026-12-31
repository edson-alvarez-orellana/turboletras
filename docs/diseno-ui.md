# Diseño de interfaz y experiencia (UI/UX)

> Dirección visual y de interacción de la app. Estado: **v0.1** (2026-12-12). La **identidad (nombre de trabajo, paleta, mascota y lema) está `[Decidido]`** (D-37, fase 1). Lo demás sigue `[Propuesta]` hasta que Edson lo apruebe en la fase 2 de la [hoja de ruta](roadmap.md). El qué y el para quién están en [producto.md](producto.md); las pantallas y la accesibilidad en [plan-tecnico.md](plan-tecnico.md), sección 7.

## 1. Intención

Que se sienta como **un juego donde se aprende a leer mejor**, no como una herramienta de estudio. Público: desde 10 años y jóvenes. Idea tomada de Duolingo: *aprender jugando* (sesiones cortas, progreso visible, celebración, personaje), **sin copiar su marca, su color verde, su búho ni sus pantallas**.

Principios:

1. **Un solo objetivo por pantalla.** Un botón principal grande, el resto en segundo plano.
2. **Progreso siempre visible:** camino, racha, XP y meta diaria, pero la **velocidad nunca se muestra sin la comprensión** (regla del producto).
3. **Celebrar el esfuerzo, no solo el resultado.** Un mal día también recibe un mensaje amable.
4. **Sin castigo:** no hay vidas, corazones ni cuenta atrás de presión en las lecciones.
5. **Dos "modos" visuales:** fuera del lector, colorido y juguetón; **dentro del lector, calmado y limpio** (sin animaciones ni elementos que distraigan, el punto rojo es lo único que se mueve).
6. **Mobile first**, con diseño propio para tablet y escritorio (sección 8).
7. **Todo el texto en español latinoamericano (Bolivia), tuteando**, frases cortas y sin infantilizar.

## 2. Qué se toma del concepto y qué no

| Se toma | No se toma |
|---|---|
| Ruta de lecciones que se desbloquean una a una | Vidas o corazones que castigan los errores |
| Sesiones de 3 a 5 minutos | Cuenta atrás con presión en las lecciones |
| Racha, XP, meta diaria y medallas | Ligas y rankings contra desconocidos (no hay servidor ni cuentas) |
| Personaje que acompaña y celebra | Notificaciones insistentes (no hay servidor y no se piden permisos) |
| Botones grandes con relieve, bordes redondeados, colores vivos | Copiar logo, color, mascota, tipografía o pantallas |
| Celebración al cerrar una lección | Publicidad o compras |

## 3. Identidad `[Propuesta]`

### 3.1 Nombre (P-01)

**Nombre de trabajo vigente: TurboLetras** (provisional, D-36). **Lema decidido: "Lee mejor, jugando."** Se ve en el [tablero de identidad](diseno/identidad/index.html) con tres lemas posibles. "Turbo" sugiere velocidad, así que el lema debe hablar de leer mejor. Las opciones de abajo quedan como alternativas por si se cambia.

El nombre anterior era de trabajo y "Veloz" choca con el principio de no prometer velocidad extrema. Opciones, a decidir en la fase 1 con un tablero de identidad para cada una:

| Nombre | Idea | Observación |
|---|---|---|
| **Lupa** | La lupa del zorro: mirar de cerca, leer mejor | Corto y fácil; es una palabra común, hay que comprobar que no choque con otra app conocida |
| **Lee Mejor** | Promesa honesta y directa | Muy claro para padres y docentes; menos lúdico |
| **Ritmo** | Leer con ritmo, el punto rojo como compás | Sugiere música; puede confundir |
| **Lectura Ágil** | Cambia "veloz" por "ágil" | Parece más escolar |

Antes de cerrar el nombre: **buscar que no exista una marca registrada igual en Bolivia o en el sector educativo** (pendiente, no verificado).

### 3.2 Mascota (P-02): un zorro con lupa

`[Decidido]` (D-10 y D-37): zorro con lupa llamado **Safy**. Hace falta, en SVG propio y ligero (sin imágenes externas):

- 5 poses: saludo, pensando, celebrando, ánimo (cuando algo no salió) y durmiendo (racha en pausa).
- Una versión pequeña para la barra superior y el lector.
- Mensajes de máximo 2 líneas.

### 3.3 Paletas

> `[Decidido]` (D-37): **paleta C, Violeta**. Las demás se conservan como referencia.

Se proponen tres direcciones. Todas usan fondo claro cálido, texto casi negro (contraste mayor a 13:1), un color principal, un acento y el **rojo del punto de lectura** (reservado: solo se usa para el punto y para errores; los botones y adornos **no usan rojo ni naranja intenso** para que el punto destaque).

| Dirección | Principal | Acento | Texto | Fondo | Punto rojo | Comentario |
|---|---|---|---|---|---|---|
| **A. Bosque** | `#1F7A5C` verde (blanco encima: 5,3:1) | `#F59E0B` ámbar (texto `#3B2A00`: 6,5:1) | `#1F2937` | `#FFFDF7` | `#E11D48` (4,6:1 sobre el fondo) | Natural y tranquila; combina con el zorro. Se parece al verde de Duolingo: habría que alejarlo hacia un verde azulado |
| **B. Cielo** | `#2563EB` azul (blanco: 5,2:1) | `#FACC15` amarillo (texto `#1E293B`: 9,6:1) | `#1E293B` | `#F5F9FF` | `#E11D48` (4,5:1) | Clara y confiable; menos "de zorro" |
| **C. Violeta** | `#6D3FD6` violeta (blanco: 6,3:1) | `#14B8A6` turquesa (texto `#052E2B`: 5,9:1) | `#2A1B4D` | `#FAF7FF` | `#E11D48` (4,4:1) | Más juvenil y distinta de otras apps de lectura; el zorro naranja resalta sobre ella |

Recomendación: **C. Violeta**, porque separa la identidad de Duolingo, deja libre el rojo del punto y hace resaltar al zorro naranja. Se decide con los tableros de la fase 1. Contrastes calculados (WCAG): objetivo AA (4,5:1 en texto, 3:1 en elementos grandes).

**Modo oscuro:** fondo `#111827`, texto `#E5E7EB` (14,3:1), punto rojo `#FF4D5E` (5,5:1). Sigue `prefers-color-scheme`.

Colores de estado: acierto en verde `#16A34A` con icono de visto (no solo color), "casi" en ámbar con icono, error **sin rojo agresivo**: un tono suave con el mensaje "Casi, lee esto otra vez".

### 3.4 Tipografía

Decidido: **Nunito** (títulos y botones, redondeada y amable) y **Literata** (texto de lectura, serif cómoda), alojadas en la app. Ver [plan-tecnico.md](plan-tecnico.md), sección 3.

| Uso | Tamaño base | Notas |
|---|---|---|
| Títulos | 24 a 32 px, Nunito negrita | |
| Botones | 18 px, Nunito negrita | Mínimo 48 px de alto |
| Texto de lectura | 18 a 22 px (ajustable), Literata | Ancho de renglón fijo por la composición de renglones (P-09) |

### 3.5 Forma y movimiento

- Bordes muy redondeados (16 a 24 px), tarjetas con borde grueso y sombra inferior para dar relieve.
- Botón principal con **relieve que se hunde al tocar**, a lo Duolingo pero en nuestros colores.
- Animación corta (150 a 300 ms) al responder; confeti solo al cerrar lección o desbloquear medalla.
- Sonidos **desactivados por defecto**, activables en Ajustes; archivos propios y ligeros, sin servicios externos.
- `prefers-reduced-motion`: sin confeti ni rebotes, solo cambios de color.

## 4. Mapa de pantallas

```
Entrada (link/PWA)
 └─ ¿Hay perfiles? ── no ─► Bienvenida ─► Crear perfil ─► Punto de partida (Unidad 0) ─► Ruta
                    └ sí ─► Elegir perfil ─► Ruta
Ruta ─► Lección ─► [Explicación] ─► [Juego o Lector] ─► [Mini test] ─► Resultados ─► Ruta
Ruta ─► Perfil (racha, medallas, evolución) ─► Ajustes (respaldo, tema, borrar)
```

## 5. Pantallas clave (bocetos de baja fidelidad)

### 5.1 Bienvenida

```
┌───────────────────────┐
│        [zorro]        │
│   NOMBRE DE LA APP    │
│  Lee mejor, jugando.  │
│                       │
│  [ Empezar ]          │   botón principal
│  Ya tengo un respaldo │   enlace secundario (importar)
│  Tu progreso se guarda│
│  solo en este equipo. │
└───────────────────────┘
```

### 5.2 Crear perfil (la "página de usuarios")

```
┌───────────────────────┐
│ ←   Crea tu perfil    │
│  [avatar grande]      │
│  Elige tu avatar:     │
│  🦊 🐼 🦉 🐙 🦄 🐢 ... │   cuadrícula de 12 avatares propios
│  Tu apodo: [_______]  │   sin correo, sin contraseña
│  Elige colores/tema   │   (opcional)
│  [ Listo ]            │
└───────────────────────┘
```

Reglas: apodo de 2 a 16 caracteres, sin pedir nombre real (privacidad); texto en pantalla *"Usa un apodo, no tu nombre completo"*. Los avatares son ilustraciones propias (animales), no fotos.

### 5.3 Elegir perfil (equipos compartidos)

Tarjetas grandes con avatar, apodo, racha y XP. Botón "+ Nuevo perfil" y acceso a "Importar respaldo".

### 5.4 Ruta del curso (pantalla principal)

```
┌───────────────────────┐
│ 🔥7  ⭐240  🎯 3/5min │   racha, XP, meta del día
│ UNIDAD 1: Guía visual │
│        (1)            │
│          (2)          │   nodos en camino sinuoso
│        (3) 🔒         │   bloqueados en gris con candado
│    ⚡Juego del día    │
│ [🏠 Ruta][🏅 Logros][👤]│   barra inferior
└───────────────────────┘
```

Cada nodo es una lección y muestra su estado (hecha, actual, bloqueada, con estrellas por comprensión). El zorro aparece junto al nodo actual con un mensaje corto.

### 5.5 Lección

1. **Explicación** de una pantalla, con el zorro y un dibujo simple.
2. **Juego o lectura** (ver [juegos-y-ejercicios.md](juegos-y-ejercicios.md)).
3. **Mini test** de comprensión: una pregunta por pantalla, 3 opciones, respuesta con retroalimentación inmediata.
4. **Resultados.**

Barra de progreso arriba, botón "Salir" que pide confirmación.

### 5.6 Lector

```
┌───────────────────────┐
│ ✕   ▓▓▓▓░░░░   Aa  ⏸ │   mínima: salir, progreso, tamaño, pausa
│                       │
│  Había una vez en     │
│  una colmena una      │   renglones fijos (P-09)
│  abeja que no ●       │   punto rojo
│  quería trabajar,     │
│                       │
│  [ Siguiente  ▶ ]     │   modo manual
└───────────────────────┘
```

Sin mascota, sin confeti, sin colores fuertes: lo único que se mueve es el punto.

Mientras se lee, el encabezado de la app (logo y nombre) se oculta: el logo también lleva un punto rojo y el rojo queda reservado al punto del lector (Bolt 015). La franja del modo temporal sí se sigue viendo.

**Test de lectura (Bolt 018, aprobado el 2026-12-31):** el texto se lee sin punto rojo y **sin cronómetro a la vista**, porque un reloj corriendo empuja a apurarse y el test pide una lectura natural. Esto cambia la maqueta, que mostraba un cronómetro. El tiempo se ve en los resultados.

### 5.7 Resultados

```
┌───────────────────────┐
│   [zorro celebrando]  │
│  ¡Lección completa!   │
│  Comprensión  4 / 5   │
│  PPM efectiva  182    │   velocidad **siempre junto** a la comprensión
│  +20 XP   🔥 racha 8  │
│  [ Continuar ]        │
└───────────────────────┘
```

### 5.8 Perfil y ajustes

**Aprobado en la maqueta (Bolt 005, 2026-12-18):**

- **Navegación:** tres pestañas inferiores (Ruta, Logros, Perfil) en móvil y tablet; menú lateral en escritorio. **Ajustes** se abre con ⚙ dentro de Perfil.
- **Logros:** 8 medallas; las ganadas con color y fecha, las que faltan **en gris con la condición** para conseguirlas.
- **Perfil:** racha actual y máxima, XP, meta de hoy y **evolución en barras** de las últimas 8 lecturas (PPM efectiva arriba, comprensión debajo, tabla alternativa). Sin lecturas, un mensaje amable en lugar del gráfico.
- **Ajustes:** tema (auto, claro, oscuro), tamaño de letra, meta diaria (5, 10, 15 o 20 min), género preferido, sonidos (apagados por defecto), recordatorio de respaldo, **Respaldo**, **Privacidad** y **Borrar perfil**.
- **Respaldo:** fecha del último, qué contiene el archivo, nombre sugerido (`lectura-respaldo-<apodo>-AAAA-MM-DD.json` o `…-todos-…`), guardar de este perfil o de todos, e importar.
- **Recordatorio de respaldo:** tarjeta amable en la ruta a los **14 días** sin respaldo (constante configurable), con "Guardar respaldo" y "Más tarde"; no bloquea nada y se apaga en Ajustes.
- **Borrar perfil:** una **sola confirmación** igual para todos los perfiles, con o sin progreso (decidido el 2026-12-21: se puede querer empezar de cero aunque se haya avanzado); el foco inicial va en Cancelar, y **si el perfil tiene datos** se ofrece guardar un respaldo antes.

## 6. Retroalimentación y tono

- Acierto: "¡Muy bien!", "Así se lee".
- Casi: "Casi. Mira esta pista y sigue."
- Día malo: "Hoy costó. Mañana va a salir mejor." (nunca culpabilizar).
- La mascota habla poco, con humor suave. Sin referencias de otros países ni modismos fuertes.
- Los números científicos o promesas no aparecen en el texto de la interfaz (ver [teoria-lectura-veloz.md](teoria-lectura-veloz.md), sección 13).

## 7. Accesibilidad

Objetivos táctiles de 44 px o más (los botones principales, 48 px), contraste AA, no depender solo del color (iconos y texto además), foco visible, navegación por teclado, tamaño de letra ajustable, tema oscuro, `prefers-reduced-motion`, textos alternativos de la mascota. Ver [plan-tecnico.md](plan-tecnico.md), sección 7.

## 8. Diseño responsivo

| Pantalla | Diseño |
|---|---|
| **Móvil** (menos de 600 px) | Una columna, barra de navegación inferior, lector a todo el ancho |
| **Tablet** (600 a 1024 px) | Contenido centrado de hasta 640 px, barra de navegación inferior o lateral; texto del lector más grande |
| **Escritorio** (más de 1024 px) | Tres columnas: menú a la izquierda, ruta o lección al centro (máx. 600 px) y panel de racha y metas a la derecha; el lector mantiene su columna centrada |

Regla: **la composición de renglones del lector es la misma en todos los dispositivos**; solo se escala la letra (ver [motor-lector.md](motor-lector.md), sección 2).

## 9. Qué se decide y cuándo

| Decisión | Fase |
|---|---|
| ~~Mascota (P-02), paleta, lema~~ **decididos** (D-37); nombre (P-01) provisional; logo provisional y tono aprobados con el tablero | Fase 1 (hecha) |
| Pantallas, flujo, avatares, animaciones y sonidos | Fase 2 |
| Detalles de la composición del lector y del punto | Fase 5 (P-09 antes) |

Los bocetos de este documento son de baja fidelidad y sirven para orientar; la **maqueta navegable de la fase 2** es la que se aprueba.
