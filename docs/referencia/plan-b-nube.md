# Plan B: añadir nube (Supabase) en el futuro

> **No aplica hoy.** La decisión vigente es **datos locales, sin servidor** (ver [../decisiones.md](../decisiones.md), D-21). Este documento conserva el diseño y el análisis de la versión con Supabase por si algún día se necesita sincronizar entre dispositivos, hacer respaldo en la nube o recoger resultados de estudio.
> La arquitectura actual ya lo permite: la app accede a los datos mediante la interfaz `RepositorioProgreso` ([../plan-tecnico.md](../plan-tecnico.md), sección 4.2); añadir nube sería escribir otra implementación.

## 1. Cuándo reabrir esta decisión

- Los usuarios piden **no perder el progreso** al cambiar de dispositivo o borrar el navegador.
- Se quiere **recoger resultados** (PPM, comprensión, test inicial y final) para un estudio.
- Se necesita un ranking o contenido que cambie sin redesplegar.

Antes de montar un backend, ya existe una opción sin servidor: el **respaldo en archivo** (exportar e importar), que cubre la recuperación y el cambio de dispositivo ([../plan-tecnico.md](../plan-tecnico.md), sección 5.4). La nube solo aportaría sincronización automática y datos de estudio.

## 2. Diseño con Supabase (resumen)

- **Auth solo con email, sin contraseña:** código OTP de 6 dígitos (no enlace mágico, porque en una PWA instalada el enlace se abre en el navegador y rompe la sesión). Es importante verificar el email.
- **Tablas:** `perfiles` (id igual al usuario de Auth, género preferido, racha, XP), `progreso_curso`, `sesiones_lectura`, `respuestas`, `medallas_usuario`; contenido de solo lectura: `textos`, `preguntas`, `medallas`. Los campos son los mismos del modelo local ([../plan-tecnico.md](../plan-tecnico.md), sección 5).
- **Seguridad:** RLS en todas las tablas con `auth.uid() = usuario_id`; XP, racha y desbloqueos solo por funciones SQL (RPC) `security definer`; sin permiso de `update` desde el cliente sobre esos campos.
- **Dos proyectos** (dev y prod) y migraciones con Supabase CLI.

## 3. Pasos de configuración

| # | Paso | Quién |
|---|---|---|
| 1 | Crear el proyecto en supabase.com (nombre, contraseña de la base de datos, región cercana). | Edson |
| 2 | Activar el acceso por email (Authentication → Providers) y configurar el código OTP en la plantilla del correo (`{{ .Token }}`). | Edson |
| 3 | Ejecutar el script SQL de `supabase/migrations/` (tablas, políticas RLS, funciones). | Claude genera; Edson ejecuta |
| 4 | Copiar la **URL del proyecto** y la **clave pública** (anon o publishable) y dárselas a Claude. | Edson |
| 5 | Registrar la URL final de la app como URL de redirección. | Edson |

**Reglas de claves:** la clave pública puede ir en el frontend. **La clave `service_role` nunca va en el frontend ni en el repositorio.**

## 4. Datos verificados el 2026-12-07 (volver a comprobar antes de contratar)

**Supabase, plan gratuito** ([precios](https://supabase.com/pricing)):
- 500 MB de base de datos por proyecto, 50 000 usuarios activos al mes, 2 proyectos activos.
- **Pausa tras 1 semana sin actividad** ([explicación](https://supabase.com/kb/faqs/platform/free-project-pausing)). Pro, Team y Enterprise no se pausan.
- El correo integrado permite solo **2 correos por hora** por proyecto ([límites](https://supabase.com/docs/guides/platform/rate-limits)); no sirve para lanzar. Con SMTP propio, el límite de usuarios nuevos por hora es mayor y configurable.

**Resend (SMTP)**, plan gratuito ([límites](https://resend.com/docs/knowledge-base/account-quotas-and-limits)): **100 correos al día y 3 000 al mes**. Requiere un **dominio propio verificado** (SPF y DKIM): con un subdominio gratuito el correo iría a spam o no saldría.

**Cloudflare Pages**, plan gratuito ([límites](https://developers.cloudflare.com/pages/platform/limits)): 500 compilaciones al mes, ancho de banda ilimitado.

## 5. Por qué se descartó para la primera versión

| Motivo | Detalle |
|---|---|
| Debe costar cero para siempre | El plan gratuito de Supabase puede pausarse; evitarlo exige una tarea de mantenimiento o el plan Pro |
| Proyecto de investigación, pocos usuarios | No justifica operar un backend |
| Requiere dominio y SMTP | Un dominio de pago solo para enviar el código de acceso |
| Datos de menores | Recoger emails de menores de 10 años exige política de privacidad y consentimiento; sin servidor, no se recoge nada |
| El usuario no quiere registrarse con correo | Quiere usar la app desde su dispositivo y solo crear un perfil |
