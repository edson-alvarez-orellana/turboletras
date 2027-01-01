# Bolt 027: Safy animada, celebraciones y sonidos

- **UT:** UT-5 (Progreso y gamificación)
- **Fase:** 7 (Gamificación)
- **Lote:** C, gamificación (rama `lote/C-gamificacion`), quinto Bolt de cinco
- **Estado:** Aprobado (checkpoint 1 del lote C, 2027-01-01, con todas las recomendaciones de la sección 6)
- **Fecha de plan:** 2027-01-01
- **Cierre:** *(pendiente)*

## 1. Qué se construye

Lo que hace que **«se vea como un juego»**: Safy, el zorro con lupa, se mueve y reacciona; hay **celebraciones** al completar una lección, cumplir la meta, ganar una medalla o terminar una unidad; y **sonidos opcionales**, cortos y suaves, generados en el propio navegador (sin archivos ni nada externo). Todo respeta «reducir movimiento» del sistema y nunca aparece durante la lectura ni en los tests.

## 2. Cómo se verá funcionando

- **Safy** parpadea y mueve la cola en la explicación de cada lección; da un saltito de festejo al completar; y al no llegar a la nota, un gesto de ánimo (nunca triste ni en rojo).
- **Celebraciones**, de menos a más:
  - lección completada: Safy festeja y el «+15 XP» aparece contando;
  - meta del día cumplida: un anillo que se completa alrededor de 🎯;
  - medalla nueva: la medalla aparece girando con un brillo («🏅 Nueva medalla: …»);
  - unidad terminada: confeti de colores de la paleta durante 2 segundos.
- Con «reducir movimiento» activado: lo mismo pero sin movimiento (aparece directo, sin confeti).
- **Sonidos** (apagados hasta que los enciendas en **Ajustes → Sonidos**): un «tic» al elegir respuesta, un acorde corto al completar, un brillo al ganar una medalla. Nunca mientras lees.

## 3. Historias y criterios de aceptación

### Historia 1: Safy viva y las celebraciones

> Como estudiante, quiero que la app festeje conmigo, para que dé gusto volver.

- [ ] **Dado** la función pura `celebracionDe(premio, resultado)`, **cuando** recibe lo ganado, **entonces** devuelve la celebración **más grande** que corresponde (unidad > medalla > meta > lección > ánimo), con la lista de avisos a mostrar en orden; sin premio (guardado fallido) devuelve ninguna.
- [ ] **Dado** una lección completada, **cuando** veo el resultado, **entonces** Safy está en pose de festejo y la XP aparece; al no llegar, Safy en pose de **ánimo** y ningún rojo.
- [ ] **Dado** una medalla, una meta o una unidad, **cuando** veo el resultado, **entonces** veo su celebración y su texto se anuncia una sola vez a los lectores de pantalla (`role="status"`), sin robar el foco del botón «Continuar».
- [ ] **Dado** `prefers-reduced-motion: reduce`, **cuando** ocurre cualquier celebración, **entonces** no hay animaciones ni confeti (todo aparece quieto) y el contenido es el mismo.
- [ ] **Dado** el lector, el test de lectura o las preguntas, **cuando** los uso, **entonces** no hay animaciones de Safy ni celebraciones en pantalla (el punto rojo sigue siendo lo único que se mueve).
- [ ] **Dado** 320 px y los dos temas, **cuando** hay confeti o una medalla, **entonces** no aparece scroll horizontal, no tapa el botón «Continuar» y desaparece solo en 2 segundos o menos.

### Historia 2: sonidos opcionales

> Como estudiante, quiero poder encender sonidos, y que no molesten si no los quiero.

- [ ] **Dado** un perfil nuevo o viejo, **cuando** no cambió nada, **entonces** los sonidos están **apagados** (`sonidos: false` por defecto al leer perfiles viejos; decisión 1).
- [ ] **Dado** Ajustes, **cuando** enciendo **Sonidos**, **entonces** suena una muestra corta y desde ahí suenan al elegir una respuesta, completar una lección y ganar una medalla; al apagarlos, no suena nada más.
- [ ] **Dado** que los sonidos están encendidos, **cuando** leo o hago un test, **entonces** no suena nada durante la lectura.
- [ ] **Dado** un navegador sin Web Audio o con el audio bloqueado, **cuando** debería sonar, **entonces** no pasa nada y no hay errores.
- [ ] **Dado** la guardia de privacidad y la CSP, **cuando** corre la app, **entonces** los sonidos se generan en el navegador: **no hay archivos de audio externos ni pedidos a otros sitios** y no hay violaciones de CSP.
- [ ] **Dado** un respaldo, **cuando** lo exporto e importo, **entonces** el ajuste de sonidos viaja con el perfil; un respaldo sin ese campo se importa con los sonidos apagados.

## 4. Contratos de datos

Sin cambio de esquema de tablas (el perfil no tiene índices nuevos). El perfil suma un campo:

```ts
// Perfil suma: sonidos: boolean  (false por defecto al leer perfiles y respaldos sin el campo)

// src/curso/celebracion.ts
export type Celebracion = "ninguna" | "animo" | "leccion" | "meta" | "medalla" | "unidad";
export type Aviso = { tipo: "xp" | "racha" | "meta" | "medalla" | "unidad"; texto: string };
export function celebracionDe(
  premio: Premio | null,
  r: { aprobada: boolean; terminaUnidad: boolean },
): { celebracion: Celebracion; avisos: Aviso[] };

// src/sonido/sonidos.ts (Web Audio, sin archivos)
export type Sonido = "respuesta" | "completar" | "medalla" | "muestra";
export function tocar(s: Sonido, activo: boolean): void; // nunca lanza

// src/diseno/dibujo-safy.tsx: PoseSafy suma "animo"; Safy suma la prop `animacion?: "viva" | "festejo"`
```

## 5. Fuera de alcance

- Vibración y notificaciones.
- Música de fondo.
- Nuevos dibujos de Safy aparte de la pose de ánimo.
- Sonidos en «Encuentra tu renglón» y «Dedo y lápiz» por ronda (solo al terminar).

## 6. Decisiones pendientes para Edson

1. **Sonidos al empezar.** Propuesta: **apagados por defecto**; se encienden en Ajustes. Así nadie se sorprende en clase o en el transporte. *(Recomendado.)* Alternativa: encendidos por defecto.
2. **Cuánta fiesta.** Propuesta: la escala de la sección 2, con confeti **solo al terminar una unidad**, para que siga siendo especial. *(Recomendado.)* Alternativa: confeti también en cada medalla.

## 7. Dependencias nuevas

Ninguna. Las animaciones son CSS y los sonidos se generan con Web Audio, que viene en el navegador.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| `celebracionDe` (cada nivel, combinaciones, sin premio, orden de avisos) | unitaria | H1 |
| `tocar` con y sin Web Audio, apagado, nunca lanza | unitaria | H2 |
| Perfil y respaldo con `sonidos` (por defecto, importar sin el campo) | unitaria | H2 |
| Celebraciones en el navegador (lección, meta, medalla, unidad), `role="status"`, foco en «Continuar», reducir movimiento, sin animación en el lector y los tests, 320 px | E2E | H1 |
| Ajustes → Sonidos, sin sonido al leer (se espía el contexto de audio), CSP y sin pedidos externos | E2E | H2 |

## 9. Cómo probarlo (en el checkpoint 2 del lote)

1. Abre una lección: Safy parpadea en la explicación.
2. Complétala: Safy festeja y la XP aparece.
3. En **Ajustes**, enciende **Sonidos**: suena la muestra. Haz otra lección y escucha el acorde al final; mientras lees no suena nada.
4. Activa «reducir movimiento» en tu sistema y repite: todo aparece sin moverse.
5. Dime si **se siente como un juego**: es la pregunta de la fase 7.

---

## Resultado *(se completa al cerrar)*

- **Arnés (`npm run check`):** *(resultado)*
- **Hallazgos del revisor:** *(bloqueantes / sugerencias)*
- **Commit en la rama del lote:** *(hash)*
- **Aprobación de Edson (lote):** *(fecha)*
- **PR del lote:** *(enlace)*
