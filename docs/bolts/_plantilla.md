# Bolt NNN: <nombre corto>

- **UT:** UT-?
- **Fase:** ?
- **Estado:** Planificado
- **Lote:** ? (rama `lote/<letra>-<nombre>`)
- **Fecha de plan:** AAAA-MM-DD
- **Cierre:** *(pendiente)*

## 1. Qué se construye

Dos o tres frases, en lenguaje claro.

## 2. Cómo se verá funcionando

Qué verá el usuario o Edson cuando esté terminado.

## 3. Historias y criterios de aceptación

### Historia 1: <título>

> Como <quién>, quiero <qué>, para <por qué>.

**Criterios de aceptación** (cada uno comprobable, con entrada, acción y resultado observable):

- [ ] **Dado** … **cuando** … **entonces** …
- [ ] **Dado** … **cuando** … **entonces** …

### Historia 2 *(opcional)*

## 4. Contratos de datos

Tipos e interfaces TypeScript, **sin lógica**. Si el Bolt no cambia el modelo de datos, indicar "sin cambios".

```ts
// contratos aquí
```

## 5. Fuera de alcance

Lo que **no** se hace en este Bolt.

## 6. Decisiones pendientes para Edson

- …

## 7. Dependencias nuevas

Ninguna *(o la lista, para aprobar)*.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| | unitaria / E2E | |

Casos borde obligatorios aplicables (ver [../ai-dlc.md](../ai-dlc.md), sección 7.1).

## 9. Cómo probarlo (en el checkpoint 2 del lote)

Pasos concretos: qué abrir, qué tocar y qué debe ocurrir.

---

## Resultado *(se completa al cerrar)*

- **Arnés (`npm run check`):** *(resultado)*
- **Hallazgos del revisor:** *(bloqueantes / sugerencias)*
- **Commit en la rama del lote:** *(hash)*
- **Aprobación de Edson (lote):** *(fecha)*
- **PR del lote:** *(enlace)*
