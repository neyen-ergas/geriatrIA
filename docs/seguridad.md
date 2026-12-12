# Seguridad

Resumen de las defensas de geriatrIA y de lo que se configura fuera del código.
La regla general está en `docs/permisos.md`: la base decide quién ve y escribe
cada dato; la app solo repite esas reglas para mostrar u ocultar pantallas.

## Base de datos

- Todas las tablas de `public` tienen RLS. Las reglas por perfil son políticas
  `restrictive`: se suman con AND a las reglas viejas que solo pedían sesión, así
  que una cuenta sin perfil o suspendida no lee nada.
- Las escrituras pasan por funciones `security definer` que empiezan con
  `require_permission(...)` y tienen `search_path = ''`. El asesor de Supabase las
  marca como «ejecutables por usuarios con sesión»: es a propósito.
- Las funciones de trigger no tienen `EXECUTE` para `anon` ni `authenticated`
  (migración `20261212000000_revoke_trigger_functions`). Postgres no lo necesita
  para dispararlas.
- `creation_requests` y `shift_reservations` tienen RLS sin políticas: solo las
  tocan funciones internas. El aviso «RLS sin políticas» del asesor es esperado.

## Sesiones y contraseñas

- Las decisiones de acceso usan `getClaims()` y el perfil vigente en
  `user_access`, nunca datos de la cookie sin validar. Ver `docs/autenticacion.md`.
- Mi cuenta (`/cuenta`) pide la contraseña actual para cambiarla.
- `/restablecer` no la pide, así que solo acepta sesiones que nacieron de un
  enlace de recuperación o de una invitación. Si Supabase anota que la sesión se
  abrió con contraseña (`amr`), manda a Mi cuenta.
- La invitación es un enlace de un solo uso que vence según «Email OTP
  Expiration» (1 hora por defecto). Ver `docs/invitaciones.md`.

## Encabezados HTTP

`next.config.mjs` agrega a todas las respuestas:

- `Content-Security-Policy`: código solo del propio sitio, conexiones solo a la
  app y a su proyecto de Supabase (sale de `NEXT_PUBLIC_SUPABASE_URL` al
  compilar), sin `<object>`, formularios solo hacia la app y
  `frame-ancestors 'none'`. Permite scripts y estilos en línea porque Next.js los
  usa; en desarrollo también `unsafe-eval`.
- `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin` y una `Permissions-Policy`
  que apaga cámara, micrófono, ubicación, pagos y USB.

Si se agrega un servicio externo (fuentes, analítica, mapas), hay que sumarlo a
la CSP o el navegador lo va a bloquear. `scripts/probar-acceso-produccion.mjs`
revisa los encabezados en CI.

## Configuración del panel de Supabase

No viven en el repositorio; conviene revisarlas en cada instalación:

- Authentication → Sign In / Providers: «Allow new users to sign up» apagado.
  Las cuentas se crean solo por invitación.
- Authentication → Attack Protection (o Passwords): «Leaked password protection»
  encendido y largo mínimo de 12 caracteres, igual que las pantallas de la app.
- Correo propio (SMTP) para que «Olvidé mi contraseña» llegue a todo el equipo.
