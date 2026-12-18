# Bolt 001: Identidad y guía de estilo

- **UT:** UT-0 (Diseño)
- **Fase:** 1
- **Estado:** Cerrado
- **Rama:** no aplica (el proyecto aún no es un repositorio; no hay código de producción)
- **Fecha de plan:** 2026-12-11
- **Cierre:** 2026-12-12

## 1. Qué se construye

Una página de muestra, de un solo archivo HTML, con la **identidad visual** de la app para compararla y decidir: nombre **TurboLetras** (provisional), logotipo, tres paletas de colores (con modo oscuro), tipografía, botones, tarjetas, estados de acierto o error, el zorro en 5 poses y una vista previa de la ruta, los resultados y el lector con el punto rojo.

## 2. Cómo se verá funcionando

Se abre el archivo `docs/diseno/identidad/index.html` con doble clic (en la computadora) o se publica para verlo en el celular. Hay botones para **cambiar de paleta (A, B, C)** y **alternar el modo oscuro**; el botón "Siguiente" del lector de muestra mueve el punto rojo.

## 3. Historias y criterios de aceptación

### Historia 1: Ver y comparar la identidad

> Como Edson, quiero ver el nombre, los colores, la mascota y los componentes en una sola página, para elegir la identidad de la app.

- [x] **Dado** que abro la página, **cuando** la veo, **entonces** aparecen las secciones: nombre, paleta, tipografía, componentes, mascota, vista previa y decisiones.
- [x] **Dado** la página abierta, **cuando** toco A, B o C, **entonces** cambian los colores de toda la página y los contrastes mostrados se recalculan.
- [x] **Dado** la página abierta, **cuando** activo el modo oscuro, **entonces** se ve con fondo oscuro y el punto rojo sigue visible.
- [x] **Dado** el lector de muestra, **cuando** toco "Siguiente", **entonces** el punto rojo pasa al grupo siguiente y al terminar vuelve al inicio.
- [x] **Dado** la sección de mascota, **cuando** elijo un nombre (Lupo, Fito o Zoro), **entonces** el nombre se refleja en la vista previa.

### Historia 2: Cumplir las reglas del proyecto

- [x] La página **no pide ningún recurso externo** (sin fuentes, scripts ni imágenes de terceros) y funciona sin conexión.
- [x] Los pares de colores de texto cumplen contraste AA (4,5:1) o se muestran como "no cumple".
- [x] El zorro es un dibujo propio (SVG), sin copiar a otra mascota.

## 4. Contratos de datos

Sin cambios.

## 5. Fuera de alcance

- Pantallas completas y flujo (es la fase 2).
- Código de producción, React o PWA.
- Nombres de mascota nuevos ni logotipo definitivo (el actual es provisional).
- Verificar el nombre como marca (ver sección 6).

## 6. Decisiones pendientes para Edson

- **Paleta:** A (Bosque), B (Cielo) o C (Violeta). Recomendada: C.
- **Nombre de la mascota (P-02):** Lupo, Fito o Zoro.
- **Nombre de la app (P-01):** queda como **TurboLetras (provisional)**. Aviso: "Turbo" sugiere velocidad y roza el principio de no prometer lectura extrema; se compensa con el lema (por ejemplo "Lee mejor, jugando"). Pendiente comprobar que no exista otra marca con el mismo nombre.
- **Lema:** elegir entre las opciones de la página.

## 7. Dependencias nuevas

Ninguna.

## 8. Plan de pruebas

| Criterio | Tipo | Cubre |
|---|---|---|
| Sin recursos externos | Revisión del archivo (buscar `http`, `src=`, `@import`) | Privacidad |
| Contrastes | Cálculo en la propia página (WCAG) | Accesibilidad |
| Cambio de paleta, modo oscuro y punto | Prueba manual en el navegador | Criterios de la historia 1 |

## 9. Cómo probarlo (para el checkpoint 2)

1. Abre `d:\Personal\lectura-veloz\docs\diseno\identidad\index.html` con doble clic.
2. Prueba las tres paletas y el modo oscuro.
3. Mira el zorro en sus 5 poses y elige un nombre.
4. Toca "Siguiente" en el lector de muestra.
5. Díme: paleta, nombre del zorro, lema y qué cambiarías.

---

## Resultado *(se completa al cerrar)*

- **Arnés:** no aplica (no hay código de producción).
- **Aprobación de Edson:** 2026-12-12. Paleta C, zorro **Safy**, lema "Lee mejor, jugando.", sin cambios al estilo. Nombre de la app: TurboLetras provisional (D-36 y D-37).
