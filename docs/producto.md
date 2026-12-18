# Producto: visión y decisiones de diseño

> Documento de referencia del **qué** y el **para quién**. El **cómo técnico** está en [plan-tecnico.md](plan-tecnico.md); el fundamento pedagógico, en [teoria-lectura-veloz.md](teoria-lectura-veloz.md).

## 1. Qué es

Una app web con forma de curso, al estilo Duolingo, para mejorar la **velocidad y la comprensión lectora** con técnicas de lectura veloz comprobadas. Debe sentirse como un juego donde se aprende: sesiones cortas, progreso visible y racha diaria.

**Objetivo de contenido:** generar conocimiento real, no promesas exageradas. La app habla de **lectura más eficiente** (velocidad sin perder comprensión), nunca de "leer un libro en 20 minutos". La investigación indica que la velocidad extrema sin perder comprensión casi no existe. Lo que sí ayuda es:

- guía visual (pacer),
- reducir regresiones,
- ampliar el campo visual (grupos de palabras),
- estrategias de comprensión,
- vocabulario,
- práctica frecuente.

## 2. Decisiones de producto ya tomadas

| Tema | Decisión |
|---|---|
| Plataforma inicial | App web que se abre desde celular o tablet: mobile-first y PWA instalable. Si el proyecto tiene futuro, se convierte en app Android e iOS (por ejemplo con Capacitor) sin reescribir. |
| Cuentas | **Sin correo ni contraseña.** El usuario abre el link, instala la app y crea un **perfil** (apodo y avatar) en su propio dispositivo. Puede haber varios perfiles por dispositivo. |
| Progreso | Se guarda **en el dispositivo** (IndexedDB), sin servidor. No hay sincronización automática, pero el usuario puede **exportar su progreso a un archivo e importarlo** después (para recuperarlo o cambiar de dispositivo). |
| Naturaleza del proyecto | Investigación sin fines de lucro, con pocos usuarios: debe costar cero y no depender de ningún plan. |
| Estilo | Amigable, tipo Duolingo, gamificado. |
| Público | De 10 años en adelante y jóvenes. |
| Textos | Cuentos originales escritos para el curso, no muy infantiles y fáciles de entender. |
| Géneros | Misterio, Aventura y Ciencia ficción suave. Al iniciar un libro se elige género o **Mezclar** (por defecto: los capítulos rotan de género). Se puede cambiar de género al empezar otra historia sin perder el progreso. |
| Guía del lector | **Solo el punto rojo**, sin subrayado. Es el equivalente digital del lápiz o dedo y marca dónde debe fijarse la mirada. |
| Backend | **Ninguno.** Sitio estático en Cloudflare Pages; todo corre en el navegador. Si algún día hace falta nube, ver [referencia/plan-b-nube.md](referencia/plan-b-nube.md). |
| Idioma | Español: la app, los textos y la documentación. |

El registro de decisiones, con sus alternativas, está en [decisiones.md](decisiones.md).

## 3. Progresión de la guía

Se cambia **una sola cosa a la vez** (tipo de guía o tamaño de grupo, nunca ambas).

1. Manual, grupos de 2 palabras.
2. Manual, grupos de 3 y 4 palabras.
3. Automático con velocidad ajustable.
4. **Reto sin punto** (XP extra y medalla). Los tests y el reto final se hacen sin guía.

Se avanza de fase **por desempeño** (por ejemplo, comprensión de 80 % o más en la unidad), no solo por lecciones completadas.

> Decidido (D-11): el punto rojo **se retira en los tests y en el reto final**; en práctica libre queda como opción con el botón de ayuda.

## 4. Gamificación

- Ruta de lecciones con niveles que se desbloquean uno a uno.
- Sesiones de 3 a 5 minutos, XP, racha diaria y meta diaria.
- Medallas por hitos: "Primera vez a 300 PPM", "Racha de 7 días", "Leí sin ayuda".
- Mascota o guía con mensajes amables y celebraciones.
- Modo reto sin guía con XP extra.

Los valores concretos de XP, racha y medallas están en [plan-tecnico.md](plan-tecnico.md), sección 6.

## 5. Apoyo al lector

- Tamaño de letra ajustable.
- Modo oscuro y claro (siguiendo `prefers-color-scheme`).
- Una lección que explique cómo usar dedo o lápiz con un libro en papel.
- Botón de ayuda opcional en las fases sin guía.
