# Instalación de una residencia nueva

Cada residencia tiene su propio proyecto de Supabase y su propio despliegue del
CRM. El código y las migraciones son los mismos en todas; los datos, las cuentas
y las credenciales no se comparten. Esta guía va desde un proyecto vacío hasta
que el dueño entra y puede invitar a su equipo.

Hace falta acceso a la cuenta de Supabase y a la de Vercel de la residencia, y el
repositorio clonado con `npm install` hecho.

## 1. Crear el proyecto de Supabase

1. En el panel de Supabase, crear un proyecto nuevo con el nombre de la
   residencia y la región más cercana.
2. Guardar la contraseña de la base en un lugar seguro: la piden la CLI y los
   scripts de backup.
3. Elegir el plan con la residencia. En el plan Free, Supabase pausa el proyecto
   después de 7 días sin uso y no hace copias gestionadas; ver
   [backup-restauracion.md](backup-restauracion.md#qué-ofrece-supabase).

No crear cuentas todavía: la migración de perfiles aborta si encuentra más de una
cuenta y nunca elige un Administrador por su cuenta.

## 2. Aplicar las migraciones

Desde la carpeta del repositorio:

```bash
npx supabase login
npx supabase link --project-ref ID_DEL_PROYECTO
npx supabase db push --dry-run
npx supabase db push
```

El `project-ref` está en la URL del panel del proyecto. `db push` aplica en orden
todo `supabase/migrations/`, incluidos los buckets privados de Storage y sus
políticas. Detalles en [supabase-configuracion.md](supabase-configuracion.md).

## 3. Crear la cuenta del dueño

1. En **Authentication → Users → Add user → Create new user**, cargar el correo
   del dueño y una contraseña provisoria, con **Auto Confirm User** activado.
2. En el **SQL Editor**, darle perfil de Administrador:

   ```sql
   insert into public.user_access (user_id, role, enabled)
   select id, 'admin', true from auth.users where email = 'CORREO_DEL_DUEÑO';
   ```

3. Comprobar que quedó una sola fila con `role = 'admin'` y `enabled = true`:

   ```sql
   select user_id, role, enabled from public.user_access;
   ```

Es el único paso que se hace por SQL. Las demás cuentas se dan de alta desde
Accesos; ver [permisos.md](permisos.md#alta-de-cuentas).

## 4. Desplegar el CRM en Vercel

1. Crear un proyecto de Vercel desde este repositorio.
2. En **Settings → Environment Variables**, cargar los dos valores que da
   **Project Settings → API** en Supabase:

   ```text
   NEXT_PUBLIC_SUPABASE_URL
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
   ```

   No cargar `SUPABASE_SERVICE_ROLE_KEY`: el CRM no la usa.

3. Desplegar y anotar la dirección pública, por ejemplo
   `https://residencia-x.vercel.app` o un dominio propio.

## 5. Direcciones y correos

1. En **Authentication → URL Configuration**, poner la dirección pública como
   **Site URL** y agregar `/auth/recuperar` sobre esa dirección a **Redirect
   URLs**; ver [recuperacion-acceso.md](recuperacion-acceso.md).
2. Desplegar la función de invitaciones:

   ```bash
   npx supabase functions deploy invitar-cuenta
   ```

3. Las invitaciones no mandan correo: Accesos muestra un enlace para compartir
   por WhatsApp, así que no hace falta plantilla ni SMTP para invitar.
4. Para que «Olvidé mi contraseña» llegue a cualquier persona, configurar un SMTP
   propio con un remitente que el equipo reconozca. Sin él, Supabase envía muy
   pocos correos y solo a miembros del equipo del proyecto. Pasos en
   [invitaciones.md](invitaciones.md#entrega-de-correos-recuperación-de-contraseña).

## 6. Primer ingreso y prueba

1. El dueño entra con la contraseña provisoria para comprobar su perfil.
2. Después la reemplaza desde **Mi cuenta → Cambiar contraseña**, escribiendo la
   provisoria y la nueva. Conviene probar también **Olvidé mi contraseña** desde
   `/login` para confirmar que el correo de recuperación llega.
3. Desde **Accesos → Invitar a una persona**, invita a alguien del equipo con el
   perfil que corresponda y le manda el enlace por WhatsApp. Esa persona lo abre
   en el celular, elige su contraseña y entra.
4. Si un correo no llega, revisar correo no deseado y los registros de Auth antes
   de repetir el envío: repetirlo puede invalidar el enlace anterior.

## 7. Copias de seguridad

Hacer la primera copia antes de cargar datos reales y programar las siguientes
según [backup-restauracion.md](backup-restauracion.md).

## La web de la residencia

El formulario público donde las familias dejan su consulta vive fuera de este
repositorio y se configura aparte, con su propia credencial. Esa credencial no se
carga en el proyecto de Vercel del CRM.
