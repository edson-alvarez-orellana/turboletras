# Bolt 009: Perfiles guardados en el dispositivo (con borrar perfil)

- **UT:** UT-3 (Perfiles, datos y respaldo)
- **Fase:** 4 (perfiles, datos y respaldo), primer Bolt de cuatro
- **Estado:** Cerrado (2026-12-21)
- **Rama:** `bolt/009-perfiles-guardados`
- **Fecha de plan:** 2026-12-21
- **Cierre:** 2026-12-21, aprobado por Edson

## 1. Qué se construye

Hasta ahora «Crea tu perfil» no guarda nada. Este Bolt hace que **el perfil se guarde de verdad en el dispositivo** (IndexedDB, con Dexie) y siga ahí al cerrar y reabrir la app, incluso sin conexión. Además, la app **decide a dónde llevarte según cuántos perfiles hay**: ninguno → Bienvenida; uno → entra directo; varios → pantalla «¿Quién eres?».

También permite **borrar un perfil**, por si alguien lo creó por error.

Es el primer Bolt que **escribe datos en los dispositivos**, así que fija la primera versión del esquema de la base y la interfaz `RepositorioProgreso`, que el resto de la app usará para todo el acceso a datos.

## 2. Cómo se verá funcionando

1. Abres la app por primera vez: Bienvenida (como hoy).
2. Creas un perfil (avatar y apodo) y pulsas «Listo»: ves «¡Perfil creado!» y un botón **Continuar**.
3. Continuar lleva a una pantalla provisional (la ruta del curso llega en la fase 6) que muestra tu avatar y tu apodo y dice que el curso llega pronto.
4. **Cierras la app y la abres de nuevo** (también en modo avión): entras directo a esa pantalla, con tu perfil.
5. Creas un segundo perfil desde «Cambiar de perfil». Al reabrir la app aparece **«¿Quién eres?»** con una tarjeta por perfil; tocas una y entras con ese perfil.

6. En «¡Perfil creado!» y en la pantalla de inicio hay un enlace **Borrar este perfil**. Lo tocas, la app te pregunta si estás seguro y, si confirmas, el perfil desaparece con todos sus datos y vuelves al inicio de la app.

Lo que **no** se ve todavía: exportar e importar (Bolts 010 y 011) y la pantalla de recuperación completa (Bolt 012).

## 3. Historias y criterios de aceptación

### Historia 1: Crear un perfil que se conserva

> Como persona que usa la app, quiero que mi perfil se guarde en mi dispositivo, para no tener que crearlo cada vez que abro la app.

**Criterios de aceptación:**

- [x] **Dado** que no hay ningún perfil, **cuando** creo uno con apodo válido y avatar y pulso «Listo», **entonces** se guarda en el dispositivo con un identificador único y los valores iniciales de la sección 4 (`meta_diaria_min` 5, `tamano_letra` «normal», `tema` «auto», `genero_preferido` «mezclar», `recordatorio_respaldo` activo, rachas y XP en 0, `ultimo_respaldo` vacío) y veo «¡Perfil creado!».
- [x] **Dado** un perfil guardado, **cuando** cierro y reabro la app (o recargo la página, con o sin conexión), **entonces** el perfil sigue ahí con el mismo apodo y avatar.
- [x] **Dado** que ya existe un perfil con el apodo «Mateo», **cuando** intento crear otro con «mateo», « Mateo » o «Matéo», **entonces** no se crea y veo «Ya hay un perfil con ese apodo en este dispositivo», con lo que escribí intacto en el campo.
- [x] **Dado** que ya hay **8 perfiles** (el máximo, decisión 2), **cuando** abro «Crea tu perfil», **entonces** veo que se llegó al máximo y cómo liberar espacio (borrar un perfil que ya no uses), y no se puede crear otro.
- [x] **Dado** un apodo con marcas (`<b>Hola</b>`) o emoji, **cuando** se guarda y se muestra, **entonces** aparece como texto, igual que lo escribí.
- [x] **Dado** que el guardado falla (almacenamiento no disponible, lleno o dañado), **cuando** pulso «Listo», **entonces** veo un mensaje claro en español con la opción **Reintentar**, el formulario conserva lo que escribí y la app no se rompe ni muestra un error técnico. *(La recuperación completa es el Bolt 012.)*
- [x] **Dado** el primer perfil creado, **cuando** se guarda, **entonces** la app pide al navegador **almacenamiento persistente** (`navigator.storage.persist()`) sin mostrar ningún aviso propio; si el navegador lo niega o no lo soporta, nada cambia para el usuario.

### Historia 2: Entrar con el perfil correcto

> Como persona que comparte el dispositivo, quiero que la app me lleve directo a mi perfil, o me deje elegirlo, para empezar sin pasos de más.

**Criterios de aceptación:**

- [x] **Dado** que no hay perfiles, **cuando** abro `/`, **entonces** veo la Bienvenida.
- [x] **Dado** que hay **un** perfil, **cuando** abro `/`, **entonces** entro directo a la pantalla de inicio de ese perfil (sin pasar por la Bienvenida).
- [x] **Dado** que hay **dos o más** perfiles, **cuando** abro `/`, **entonces** veo «¿Quién eres?» con una tarjeta por perfil (avatar, apodo y, por ahora, solo eso: racha y XP llegan con la gamificación), y también el botón «+ Nuevo perfil».
- [x] **Dado** «¿Quién eres?», **cuando** toco o activo con teclado (Tab y Enter) una tarjeta, **entonces** entro a la pantalla de inicio con ese perfil.
- [x] **Dado** la pantalla de inicio provisional, **cuando** la miro, **entonces** muestra avatar y apodo del perfil activo, un aviso de que el curso llega pronto y el enlace «Cambiar de perfil» (que lleva a «¿Quién eres?» si hay varios, o a «Crea tu perfil» si hay uno solo).
- [x] **Dado** que abro `/inicio` directamente sin perfil activo (recarga con varios perfiles, o enlace guardado), **cuando** carga, **entonces** me lleva a «¿Quién eres?» (o a la Bienvenida si no hay perfiles), nunca a una pantalla vacía.
- [x] **Dado** el enlace de entrada con parámetros (`/?leccion=3`), **cuando** se abre, **entonces** se ignoran, como hasta ahora (D-32).
- [x] **Dado** que la lista de perfiles no se puede leer (almacenamiento dañado o de versión desconocida), **cuando** abro la app, **entonces** veo un mensaje claro con **Reintentar** y **nunca se borra nada automáticamente**.
- [x] **Dado** «Ya tengo un respaldo» en la Bienvenida, **cuando** lo toco, **entonces** sigue llevando a «Esto llega pronto» (importar es el Bolt 011).

### Historia 3: Borrar un perfil

> Como persona que creó un perfil por error, o que quiere empezar de cero aunque ya haya avanzado, quiero borrarlo, para que no quede ocupando espacio ni aparezca en «¿Quién eres?».

**Criterios de aceptación:**

- [x] **Dado** «¡Perfil creado!» o la pantalla de inicio de un perfil, **cuando** miro la pantalla, **entonces** hay un enlace secundario **«Borrar este perfil»** (sin competir con el botón principal).
- [x] **Dado** cualquier perfil, **tenga o no progreso**, **cuando** toco «Borrar este perfil», **entonces** el borrado es **igual para todos**: un cuadro de confirmación «¿Borrar el perfil de <apodo>? Se borra todo su progreso y no se puede deshacer», con **Cancelar** (el foco inicial) y **Borrar**.
- [x] **Dado** un perfil **con datos** (XP mayor que 0 o al menos una sesión), **cuando** aparece la confirmación, **entonces** el sistema ya sabe que hay datos (`tieneProgreso`) y deja el lugar para ofrecer **«Guardar un respaldo antes»**; esa oferta **solo aparece si hay datos** y se activa cuando exista el respaldo (Bolt 010). En este Bolt, con un perfil con datos de prueba, la confirmación muestra el aviso de que se perderá el progreso y **no** ofrece respaldo todavía; con un perfil sin datos, nunca lo ofrece.
- [x] **Dado** la confirmación, **cuando** pulso Cancelar, la tecla Escape o toco fuera, **entonces** no se borra nada y vuelvo a la pantalla de antes.
- [x] **Dado** que confirmo, **cuando** se borra, **entonces** desaparecen **el perfil y todos sus datos** (progreso, sesiones, respuestas y medallas) en una sola operación: o se borra todo o no se borra nada; y el resto de perfiles queda intacto.
- [x] **Dado** que se borró el perfil, **cuando** vuelvo al inicio de la app, **entonces** se aplican las reglas de entrada de la historia 2: ningún perfil → Bienvenida; uno → entra directo a ese perfil; varios → «¿Quién eres?». Recargar no lo trae de vuelta.
- [x] **Dado** que el perfil borrado era el activo, **cuando** vuelvo atrás con el botón del navegador, **entonces** no se muestra el perfil borrado: la app me lleva a «¿Quién eres?» o a la Bienvenida.
- [x] **Dado** que el borrado falla (almacenamiento no disponible o dañado), **cuando** confirmo, **entonces** veo un mensaje claro con **Reintentar**, el perfil sigue ahí y la app no se rompe.
- [x] **Dado** que había 8 perfiles y borro uno, **cuando** abro «Crea tu perfil», **entonces** ya puedo crear otro.
- [x] **Dado** que borro un perfil desde una pestaña mientras otra pestaña lo tiene abierto, **cuando** la otra pestaña intenta usarlo, **entonces** no se rompe: la app la lleva a «¿Quién eres?» o a la Bienvenida.

### Accesibilidad y diseño (todas las historias)

- [x] Cada pantalla nueva se ve bien a 360, 768 y 1280 px, sin scroll horizontal, con controles de 44 px o más, foco visible y el foco en el título al abrirla (como las pantallas del Bolt 007).
- [x] El cuadro de confirmación de borrar atrapa el foco mientras está abierto, se cierra con Escape, devuelve el foco a quien lo abrió y se anuncia a lectores de pantalla (`role="alertdialog"`).
- [x] Las tarjetas de «¿Quién eres?» son botones o enlaces reales alcanzables con Tab; los mensajes de error se anuncian (`role="status"` o `role="alert"`).

## 4. Contratos de datos

Esquema de la base **versión 1**. Se declaran **todas las tablas del modelo ya aprobado** ([plan-tecnico.md](../plan-tecnico.md), 5.1), aunque solo `perfiles` se usa en este Bolt; así los Bolts de respaldo y de curso no obligan a migrar solo para añadir una tabla. Los campos de las demás tablas son los de 5.1; no se cambian aquí.

```ts
// src/datos/contratos.ts  (solo tipos, sin lógica)

export type GeneroPreferido = "misterio" | "aventura" | "ciencia_ficcion" | "mezclar";
export type TamanoLetra = "pequena" | "normal" | "grande";
export type Tema = "auto" | "claro" | "oscuro";

export type Perfil = {
  id: string;                      // uuid generado en el dispositivo
  apodo: string;                   // 2 a 16 letras, ya sin espacios en los extremos
  avatar: string;                  // id de un avatar predefinido (AVATARES)
  genero_preferido: GeneroPreferido;
  xp_total: number;
  racha_actual: number;
  racha_maxima: number;
  ultima_actividad: string | null; // AAAA-MM-DD local
  gracia_usada_semana: string | null;
  meta_diaria_min: number;
  tamano_letra: TamanoLetra;
  tema: Tema;
  creado_en: string;               // ISO 8601
  ultimo_respaldo: string | null;  // ISO 8601
  recordatorio_respaldo: boolean;
};

export type DatosPerfilNuevo = { apodo: string; avatar: string };

export type ErrorRepositorio =
  | "no_disponible"         // IndexedDB no existe o está bloqueado (p. ej. navegación privada)
  | "cuota_llena"
  | "base_danada"
  | "version_desconocida"   // la base es de una versión más nueva que la que entiende la app
  | "apodo_repetido"
  | "limite_perfiles"
  | "perfil_inexistente"     // el perfil ya no existe (p. ej. se borró desde otra pestaña)
  | "apodo_invalido"
  | "avatar_invalido"
  | "desconocido";

// El repositorio nunca lanza hacia las pantallas: devuelve un resultado.
export type Resultado<T> = { ok: true; valor: T } | { ok: false; error: ErrorRepositorio };

export interface RepositorioProgreso {
  listarPerfiles(): Promise<Resultado<Perfil[]>>;      // del más antiguo al más reciente
  obtenerPerfil(id: string): Promise<Resultado<Perfil | null>>;
  crearPerfil(datos: DatosPerfilNuevo): Promise<Resultado<Perfil>>;
  tieneProgreso(id: string): Promise<Resultado<boolean>>; // XP > 0 o alguna sesión: decide si se ofrece guardar un respaldo antes de borrar
  borrarPerfil(id: string): Promise<Resultado<void>>;     // borra el perfil y todas sus filas en una sola transacción
}

export const MAX_PERFILES = 8;
export const VERSION_ESQUEMA = 1;
```

Puntos de contacto que las pruebas dan por fijados (módulos y nombres; `@Builder` los respeta):

- `src/datos/contratos.ts`: los tipos de arriba y las constantes `MAX_PERFILES` y `VERSION_ESQUEMA`.
- `src/datos/repositorio.ts`: `crearRepositorio(opciones?: { nombreBase?: string }): RepositorioProgreso & { cerrar(): void }`. Sin opciones usa la base `lectura_datos`; las pruebas pasan un nombre único para aislar cada caso. Constante `NOMBRE_BASE = "lectura_datos"` exportada.
- `src/datos/esquema.ts`: `abrirBase(nombreBase)` que devuelve la instancia de Dexie con las cinco tablas (las pruebas la usan para sembrar y leer datos directamente).
- `src/datos/normalizar.ts`: `normalizarApodo(texto: string): string` (minúsculas, sin tildes, sin espacios sobrantes).
- `src/datos/persistencia.ts`: `pedirAlmacenamientoPersistente(): Promise<void>` (nunca lanza).
- En los E2E, los perfiles se siembran y se leen abriendo la base `lectura_datos` con la API nativa de IndexedDB desde la página.

Tablas de Dexie en la versión 1: `perfiles` (índices: `id`, `apodo_normalizado`, `creado_en`), `progreso_leccion` (`[perfil_id+leccion_id]`), `sesiones` (`id`, `perfil_id`), `respuestas` (`id`, `sesion_id`), `medallas_perfil` (`[perfil_id+medalla_id]`). `apodo_normalizado` es un campo interno (minúsculas, sin tildes ni espacios sobrantes) para detectar repetidos; **no forma parte del contrato `Perfil` ni del respaldo** (se recalcula al importar).

Nombre de la base: `lectura_datos`. **No cambia nunca**, aunque cambie el nombre de la app (P-01): cambiarlo dejaría los perfiles guardados fuera de alcance.

## 5. Fuera de alcance

- Ofrecer **guardar un respaldo antes de borrar** cuando el perfil tiene datos: se añade cuando exista el respaldo (Bolt 010).
- Mover «Borrar perfil» a **Ajustes** (su lugar definitivo en la maqueta): aquí vive en «Perfil creado» y en inicio porque Ajustes llega más adelante.
- Exportar respaldo (Bolt 010) e importar (Bolt 011); «Ya tengo un respaldo» sigue llevando a «Esto llega pronto».
- Modo temporal sin IndexedDB y pantalla de recuperación completa con sus tres acciones (Bolt 012). Aquí solo hay un mensaje con **Reintentar**.
- Editar apodo o avatar de un perfil ya creado (no está en la maqueta de las pantallas clave; se evalúa con Ajustes).
- Ajustes, racha, XP y medallas en las tarjetas: los campos existen con sus valores iniciales y nada más.
- Ruta del curso, pestañas de navegación y la pantalla de Perfil: la pantalla de inicio es **provisional**.
- Un aviso dentro de la app para iPhone («abre la app una vez con internet»); queda anotado como idea para un Bolt posterior.
- Zustand y `dexie-react-hooks`: no hacen falta todavía.

## 6. Decisiones pendientes para Edson

1. **Apodos repetidos.** Propuesta: **no se permiten dos perfiles con el mismo apodo en un dispositivo** (sin distinguir mayúsculas, tildes ni espacios sobrantes), para que nadie se confunda al elegir «¿Quién eres?». ¿Lo aceptas?
2. **Máximo de perfiles por dispositivo.** Propuesta: **8** (una familia o un grupo pequeño; más haría la pantalla de elegir incómoda en el celular). Es una constante fácil de cambiar. ¿Te sirve 8, o prefieres otro número?
3. **Qué pasa al abrir con varios perfiles.** Propuesta (ya decidida en el plan, 4.1): **siempre se pregunta «¿Quién eres?»**; la app no recuerda al último perfil usado, porque en un equipo compartido eso entraría al perfil equivocado. Solo con **un** perfil entra directo. ¿Confirmas?
4. **Aviso de que los datos ya viven en el dispositivo.** Desde este Bolt, **tu celular y tu navegador guardan datos reales**, y la dirección del sitio pasa a importar: si más adelante cambiamos la dirección (por el nombre definitivo, P-01), los perfiles ya creados dejan de verse. Propuesta: **fijar el nombre y la dirección antes de invitar a nadie al piloto** (no es necesario hacerlo ahora). ¿De acuerdo?

5. **Cómo se borra** *(decidido por Edson, 2026-12-21)*. El borrado es **igual para todos los perfiles, tengan progreso o no**, porque alguien puede querer empezar de cero aunque ya haya avanzado. Una sola confirmación clara; **solo si hay datos se ofrecerá guardar un respaldo antes** (cuando exista el respaldo). «Borrar este perfil» vive en «Perfil creado» y en inicio, y pasa a Ajustes cuando exista.

## 7. Dependencias nuevas

Ninguna fuera de la lista aprobada ([ai-dlc.md](../ai-dlc.md), 8.2). Se **instalan**, ya aprobadas desde el diseño:

| Paquete | Tipo | Para qué |
|---|---|---|
| `dexie` | Aplicación | Capa fina sobre IndexedDB para guardar los perfiles (excepción explícita al principio «sin ORMs», no es un ORM) |
| `fake-indexeddb` | Desarrollo | Probar el repositorio en las pruebas unitarias sin navegador |

No se instalan `zod` (llega con el respaldo, Bolt 010), `zustand` ni `dexie-react-hooks`. Se corre `npm audit` al instalar y se informa si aparece algo.

Además, `@Builder` crea la skill `.claude/skills/esquema-datos-local` (prevista en [ai-dlc.md](../ai-dlc.md), secciones 8 y 12, «antes del primer Bolt de la fase 4»): guía para crear o cambiar entidades persistentes con versión, migración y recuperación.

## 8. Plan de pruebas

`@QA` las escribe **antes** de que `@Builder` implemente (D-31).

| Criterio | Tipo | Cubre |
|---|---|---|
| `crearPerfil` guarda con los valores iniciales, un uuid y `creado_en` ISO; dos perfiles tienen ids distintos | Unitaria (Vitest + `fake-indexeddb`) | Historia 1 |
| `listarPerfiles` devuelve del más antiguo al más reciente; vacío sin perfiles | Unitaria | Historias 1 y 2 |
| Los datos **persisten al cerrar y reabrir** la base (segunda instancia del repositorio sobre la misma base) | Unitaria | Historia 1 |
| Apodo repetido: «mateo», « Mateo », «Matéo» y «MATEO» se rechazan con `apodo_repetido`; «Mateo2» se acepta | Unitaria | Historia 1 |
| Dos `crearPerfil` **a la vez** con el mismo apodo: solo se crea uno (la comprobación va dentro de la transacción) | Unitaria | Historia 1 (borde) |
| Con 8 perfiles, el noveno devuelve `limite_perfiles`; dos creaciones simultáneas en el perfil 8 no pasan de 8 | Unitaria | Historia 1 (borde) |
| `borrarPerfil` elimina el perfil y sus filas en las cinco tablas en **una transacción**; otros perfiles quedan intactos (con datos de prueba en todas las tablas) | Unitaria | Historia 3 |
| `borrarPerfil` de un id inexistente devuelve `perfil_inexistente` y no cambia nada; borrar dos veces seguidas no falla | Unitaria | Historia 3 |
| Si la transacción de borrado falla a la mitad (error simulado), **no se borra nada** | Unitaria | Historia 3 |
| `tieneProgreso`: falso con perfil nuevo; verdadero con XP > 0 y verdadero con una sesión | Unitaria | Historia 3 |
| La confirmación de borrar es la misma con y sin datos; con datos muestra el aviso de que se perderá el progreso y no ofrece respaldo todavía | E2E | Historia 3 |
| Tras borrar el perfil 8 de 8, `crearPerfil` vuelve a funcionar | Unitaria | Historia 3 |
| Entradas inválidas (apodo de 1 o 17 letras, avatar inexistente) devuelven `apodo_invalido` o `avatar_invalido` y **no escriben nada** | Unitaria | Historia 1 |
| Apodo con `<b>Hola</b>`, emoji y ñ se guarda tal cual | Unitaria | Historia 1 |
| IndexedDB no disponible, cuota llena, base dañada y base de **versión mayor** (creada a mano con Dexie): el repositorio devuelve el error correspondiente, **no lanza** y **no borra ni modifica** nada | Unitaria | Historias 1 y 2 |
| El esquema v1 declara las cinco tablas con sus índices; `VERSION_ESQUEMA` es 1 y el nombre de la base es `lectura_datos` | Unitaria | Contratos |
| `navigator.storage.persist` se llama una vez al crear el primer perfil; si falta o rechaza, no hay error | Unitaria (con doble de `navigator.storage`) | Historia 1 |
| Crear perfil → Listo → «¡Perfil creado!» → Continuar → inicio con avatar y apodo | E2E (Playwright) | Historia 1 |
| **Recargar** la página tras crear: entra directo a inicio con el mismo perfil; también **sin conexión** | E2E | Historias 1 y 2 |
| Dos perfiles: reabrir muestra «¿Quién eres?» con dos tarjetas; elegir una con clic y con teclado entra con ese perfil | E2E | Historia 2 |
| Apodo repetido muestra el mensaje y conserva el texto escrito | E2E | Historia 1 |
| Con 8 perfiles, «Crea tu perfil» muestra el aviso de máximo y no deja crear | E2E | Historia 1 |
| Borrar: enlace → confirmación → Cancelar no borra; Borrar borra, recargar no lo trae de vuelta; foco inicial en Cancelar, Escape cierra | E2E | Historia 3 |
| Borrar un perfil con datos sembrados en la base: se borra igual, y se borran también sus progresos, sesiones, respuestas y medallas | E2E | Historia 3 |
| Borrar con 1, 2 y 3 perfiles: destino correcto (Bienvenida, entrada directa o «¿Quién eres?»); atrás del navegador no muestra el perfil borrado | E2E | Historia 3 |
| Borrar en una pestaña con el perfil abierto en otra: la otra no se rompe | E2E | Historia 3 (borde) |
| Fallo de borrado simulado: mensaje con Reintentar y el perfil sigue | E2E | Historia 3 |
| Fallo de guardado simulado (la base se bloquea con una conexión a versión mayor): mensaje con Reintentar, texto intacto; sin errores en consola | E2E | Historia 1 |
| `/inicio` sin perfil activo → «¿Quién eres?» o Bienvenida; `/?leccion=3` y `/xyz` se comportan como antes | E2E | Historia 2 |
| Apodo `<b>Hola</b>` aparece como texto en «¿Quién eres?» e inicio | E2E | Historias 1 y 2 |
| 360, 768 y 1280 px sin scroll horizontal, controles de 44 px o más, foco en el título al abrir cada pantalla, Tab en orden | E2E | Accesibilidad |
| Guardia de privacidad sigue en verde (Dexie no pide nada a sitios externos); la CSP sigue sin violaciones con IndexedDB | Unitaria y E2E (existentes) | Privacidad |
| Las pruebas E2E existentes (entrada, PWA, cabeceras) siguen pasando, ajustadas solo donde el flujo cambia a propósito (Perfil creado ya guarda; Continuar) | E2E | Regresión |

Casos borde obligatorios ([ai-dlc.md](../ai-dlc.md), 7.1): datos vacíos, datos corruptos, versión desconocida, cuota llena, dos pestañas abiertas (la segunda crea un perfil mientras la primera sigue abierta: al volver, la lista de la primera se actualiza al recargar y no hay duplicados), recarga forzada y modo sin conexión.

## 9. Cómo probarlo (para el checkpoint 2)

Con el sitio publicado (`https://turboletras.lee-mejor.workers.dev`), **en tu celular con la app instalada y en el navegador del computador**:

1. Abre la app (con internet, una vez). Debe mostrar la Bienvenida: ya no tienes datos guardados.
2. Pulsa **Empezar**, elige un avatar, escribe un apodo y pulsa **Listo** → «¡Perfil creado!» → **Continuar**. Debes ver tu avatar y tu apodo.
3. **Cierra la app por completo y ábrela de nuevo.** Debes entrar directo a esa pantalla con tu perfil. Repite en **modo avión**.
4. Pulsa **Cambiar de perfil**, crea un segundo perfil con otro apodo. Intenta crear otro con el mismo apodo (cambiando una mayúscula): debe avisarte.
5. Cierra y abre de nuevo: debe aparecer **«¿Quién eres?»** con dos tarjetas. Toca una: entras con ese perfil.
6. Con un perfil abierto, toca **Borrar este perfil**, cancela (no debe pasar nada), vuelve a tocarlo y confirma. Debes volver a la app con un solo perfil, que entra directo. Recarga: el borrado sigue.
7. Prueba también en el computador (otro navegador distinto del celular): ahí **no** deben aparecer tus perfiles del celular (cada dispositivo guarda los suyos; pasarlos de uno a otro llega con el respaldo).

Yo, antes de pedirte la aprobación, corro `npm run check` completo y te muestro el resultado en una tabla, junto con lo que diga el revisor.

---

## Resultado

- **Plan aprobado por Edson (checkpoint 1):** 2026-12-21, con las cuatro decisiones (apodos sin repetir, máximo de 8 perfiles, «¿Quién eres?» siempre con varios perfiles, fijar nombre y dirección antes del piloto). El mismo día añadió **Borrar perfil** al Bolt y decidió que el borrado es **igual para todos los perfiles**, con o sin progreso; el respaldo previo se ofrecerá solo si hay datos (Bolt 010).
- **Arnés (`npm run check`):** en verde: 291 pruebas unitarias y 105 E2E; `npm audit --audit-level=high` sin avisos (siguen los 3 moderados de herramientas de compilación del Bolt 008).
- **`@QA` primero (D-31):** escribió las pruebas antes de implementar; en la verificación corrigió 12 pruebas E2E (esperas de render que «/» ya no cumplía de forma síncrona y un texto en mayúsculas) y la prueba de skills diferidas de `proyecto.test.ts`. No se tocó producción para que pasaran.
- **Hallazgos del revisor:** sin bloqueantes. Se aplicaron 7 de 9 sugerencias (foco y cierre del cuadro de borrar mientras se borra, doble envío al crear, tarjeta de un perfil ya borrado desde otra pestaña, mensajes compartidos, error sin IndexedDB y cierre de la conexión). Quedan dos como mejoras menores: (1) en «¡Perfil creado!», al volver con «atrás» tras crear y borrar un segundo perfil se ve el perfil activo anterior; (2) cablear `tieneProgreso` en la interfaz cuando exista el respaldo (Bolt 010).
- **Hallazgo técnico:** Dexie 4 abre y **sube de versión** una base de versión más nueva. Para no modificar datos que esta versión de la app no entiende, el repositorio revisa la versión con la API nativa antes de abrir (`versionExistente`).
- **Esquema v1 publicado:** cinco tablas (`perfiles`, `progreso_leccion`, `sesiones`, `respuestas`, `medallas_perfil`) en la base `lectura_datos`, que no cambia nunca de nombre. Desde aquí, todo cambio de esquema exige una versión nueva con migración y su prueba (skill `esquema-datos-local`, creada en este Bolt).
- **Error intermitente de Vitest** (`reading 'config'`, «Vitest failed to find the current suite», `kill EPERM`): reapareció en rachas en el PC de desarrollo y se cura solo. Se probó pasar a hilos (`pool: threads`) y no era la solución, así que se revirtió. *Causa hallada en el Bolt 010:* ocurre cuando el directorio de trabajo del terminal se escribe `d:` en minúscula en lugar de `D:`; con `D:` no falla.
- **Prueba con la versión compilada en el computador de Edson:** pasó (2026-12-21). **Pendiente tras fusionar:** probar en el celular con la app instalada (los perfiles se conservan al cerrar y reabrir, también sin conexión).
- **Aprobación de Edson (checkpoint 2):** 2026-12-21.
- **Commit o PR:** Pull Request #5, commit `620fb6a` en `main`.
