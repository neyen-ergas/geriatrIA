# Invitar cuentas desde Accesos

Un Administrador invita a una persona desde **Accesos → Invitar a una persona**:
escribe el correo y elige el perfil. La pantalla muestra el mensaje que le va a
llegar, con la hora en que vence, y los botones **Mandar por WhatsApp** y **Copiar
mensaje**. La persona abre el enlace, sigue tres pantallas guiadas y entra con ese
perfil ya asignado. No se manda ningún correo, así que
invitar no depende de un SMTP propio, y no hace falta entrar al panel de Supabase.

## Recorrido

1. `invitarCuenta` (`src/app/(app)/accesos/actions.ts`) exige `administration`,
   valida correo y perfil (`src/lib/invitacion-cuenta.ts`) e invoca la Edge
   Function `invitar-cuenta` con la sesión del Administrador.
2. La función (`supabase/functions/invitar-cuenta/index.ts`) vuelve a comprobar
   `has_permission('administration')` con ese mismo JWT, crea la invitación con
   `auth.admin.generateLink({ type: "invite" })`, que no envía correo, y asigna el
   perfil con `set_user_access` usando la sesión del Administrador. Así rigen las
   mismas reglas, versión y auditoría que en la pantalla. Devuelve el
   `hashed_token` de la invitación.
3. `invitarCuenta` valida que el token sea hexadecimal y arma la ruta
   `/bienvenida?token_hash=…&type=invite`. La pantalla le agrega el origen de
   la instalación y arma el mensaje (`mensajeWhatsApp` en `src/lib/bienvenida.ts`):
   qué tocar, cuál es el usuario, a qué hora vence y qué hacer si no funciona.
4. La bienvenida guiada (`src/app/bienvenida/`), pensada para alguien que nunca
   usó un sistema: una sola cosa por pantalla, letra grande y «Paso N de 3».
   - **Paso 1** (`/bienvenida`): explica qué va a pasar y muestra **Empezar**.
     Abrir la página no verifica nada. El token se verifica con `verifyOtp` recién
     al tocar el botón (`empezarBienvenida`, un POST). Así la vista previa que arma
     WhatsApp al mandar el enlace, o el antivirus de un correo, no gasta el enlace
     de un solo uso.
   - **Paso 2** (`/bienvenida/contrasena`): muestra el usuario y pide la contraseña
     dos veces, con aviso de cuántos caracteres faltan y botón para ver lo escrito.
     Usa la misma acción que «Olvidé mi contraseña».
   - **Paso 3** (`/bienvenida/listo`): recuerda usuario y contraseña y lleva a
     `/?bienvenida=1`, donde Inicio abre un recorrido de cuatro tarjetas (Inicio,
     menú, Ayuda, cerrar sesión) una sola vez.
   - Si el enlace venció, ya se usó o está incompleto, `/bienvenida/vencido`
     explica qué hacer: pedirle uno nuevo a quien invitó. No manda a «Olvidé mi
     contraseña», que sin SMTP propio puede no llegar.
   - `/auth/confirmar` queda solo para enlaces creados antes de este cambio:
     redirige a `/bienvenida` sin verificar.
5. El enlace sirve una vez y vence según **Authentication → Email OTP Expiration**
   (una hora por defecto). Si se cambia ese valor, cambiar también
   `VIGENCIA_INVITACION_MINUTOS` en `src/lib/bienvenida.ts`, que es la hora que
   promete el mensaje. Si vence antes de usarse, se invita de nuevo el mismo
   correo: mientras la persona no haya elegido contraseña, Supabase genera un
   enlace nuevo para la misma cuenta.

La función devuelve solo un código (`invitada`, `datos_invalidos`, `sin_permiso`,
`correo_existente`, `perfil_pendiente`, `fallo`), más el token cuando la invitación
se creó; el CRM traduce el código a un mensaje y
nunca muestra detalles internos. Si el correo ya tiene cuenta, se indica buscarla
en la lista. Si la invitación se creó pero el perfil no pudo guardarse, se muestra
el enlace igual y se avisa para asignar el perfil a mano.

## Por qué una Edge Function

El CRM no usa `SUPABASE_SERVICE_ROLE_KEY` y eso no cambia. Invitar requiere la API
de administración de Auth, así que esa única operación vive en una función de
Supabase, donde la clave de servicio ya está disponible como secreto del proyecto.
La clave no llega a Vercel, al navegador ni al repositorio.

## Configuración por residencia

1. Desplegar la función:
   ```bash
   npx supabase functions deploy invitar-cuenta
   ```
   Supabase le entrega `SUPABASE_URL`, `SUPABASE_ANON_KEY` y
   `SUPABASE_SERVICE_ROLE_KEY`; no hay que cargar secretos nuevos. Dejar activa la
   verificación de JWT (es la opción por defecto).
2. Comprobar que **Site URL** sea el origen público de la instalación (por ejemplo
   `https://geriatria-demo.vercel.app`) y que **Redirect URLs** incluya
   `/auth/recuperar` de ese origen, para «Olvidé mi contraseña».
3. Opcional: subir **Email OTP Expiration** para que el enlace dure más que una
   hora. La plantilla `supabase/templates/invitacion.html` solo se usa en el
   entorno local o si se vuelve a invitar por correo.

## Entrega de correos (recuperación de contraseña)

Las invitaciones no usan correo, pero «Olvidé mi contraseña» sí. El servidor de
correo que trae Supabase sirve solo para pruebas: tiene un límite
muy bajo de envíos por hora y puede no entregar a direcciones fuera del equipo del
proyecto. Para una residencia en uso:

1. En **Project Settings → Authentication → SMTP Settings**, activar un SMTP
   propio (por ejemplo el del dominio de la residencia o un servicio de envío) con
   remitente y nombre reconocibles, como «geriatrIA · Residencia X».
2. Revisar en **Authentication → Rate Limits** el límite de correos por hora.
3. Probar los dos correos con una cuenta real del personal:
   - Invitar desde Accesos, mandar el enlace por WhatsApp y completar la contraseña
     desde el celular.
   - Pedir «Olvidé mi contraseña» y completar el cambio.
4. Si un correo no llega, revisar correo no deseado y los registros de Auth en
   Supabase antes de repetir el envío: repetir puede invalidar el enlace anterior.

## Verificación

- Tests de validación y mensajes en `src/lib/invitacion-cuenta.test.ts`.
- Tests de la acción: permiso previo, validación, cuerpo enviado, traducción de
  códigos y ausencia de detalles internos.
- Tests de la bienvenida: abrir el enlace no verifica, «Empezar» verifica solo
  invitaciones con token válido, y los fallos llevan a `/bienvenida/vencido`.
- Tests de `/auth/confirmar`: pasa a la bienvenida sin verificar, con cabeceras.
- Tests del mensaje de WhatsApp, la hora de vencimiento, el aviso de largo de la
  contraseña y el recorrido de Inicio.
- La función y la plantilla no tienen prueba automática en CI: se aceptan en una
  instalación de prueba siguiendo los pasos de entrega de correos.
