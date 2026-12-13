# Recuperación de acceso

Desde `/login`, **Olvidé mi contraseña** abre `/recuperar`. La persona escribe su
correo y Supabase envía el enlace. El mensaje de confirmación es el mismo exista
o no una cuenta para ese correo. No crea usuarios ni concede permisos.

Si el correo no llega (por ejemplo, sin SMTP propio), un Administrador puede crear
desde Accesos un enlace de contraseña nueva y mandarlo por WhatsApp. Ese camino
está en [invitaciones](invitaciones.md#contraseña-nueva-por-whatsapp).

## Configuración por residencia

En Supabase, **Authentication → URL Configuration**:

1. Configurar **Site URL** con el origen público de la instalación. Para esta
   instancia: `https://geriatria-demo.vercel.app`.
2. Agregar a **Redirect URLs** la dirección exacta
   `https://geriatria-demo.vercel.app/auth/recuperar`.
3. En **Authentication → Email Templates → Reset Password**, pegar el asunto y
   el HTML de `supabase/templates/recuperacion.html`. Su enlace es
   `{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=recovery`:
   no depende del navegador que hizo el pedido y la vista previa del correo no
   lo gasta. Con la plantilla por defecto (`{{ .ConfirmationURL }}`) el enlace
   sigue andando, pero solo en el mismo navegador que lo pidió.
4. Verificar entrega de correo y los límites del proveedor configurado. Un 429
   no significa contraseña incorrecta ni garantiza que se haya enviado un correo.
   Si hay un bloqueo por cuota, esperar el plazo del proveedor o revisar SMTP.
   Para una residencia en uso hace falta un SMTP propio; los pasos están en
   [invitaciones](invitaciones.md#entrega-de-correos-recuperación-de-contraseña).

No son variables nuevas de Vercel ni una migración de base. El formulario toma
el origen del sitio donde se abre. Para probar en otra instalación, autorizar
su callback exacto; no utilizar comodines amplios como solución a un error.

## Recorrido

1. Pedir el correo **desde geriatrIA**, en `/recuperar`.
2. Abrir el último enlace recibido, en cualquier navegador o dispositivo.
3. `/auth/confirmar` pasa el enlace a `/bienvenida?…&type=recovery`, que recién
   verifica el token (`verifyOtp`) cuando la persona toca «Empezar», y sigue con
   «Elegí tu contraseña nueva». Es el mismo recorrido del enlace por WhatsApp.
   El token del correo lleva el prefijo `pkce_` porque el pedido usa PKCE;
   `verifyOtp` lo acepta así.

   Con la plantilla por defecto, el correo va a `/auth/recuperar`, que
   intercambia el código por una sesión mediante PKCE y cookies y manda a
   `/restablecer`. Ese camino necesita el verificador que quedó en el navegador
   del pedido. Por eso el middleware no renueva la sesión en `/auth/recuperar`:
   si quien abre el enlace tenía una sesión vieja que Supabase ya no renueva
   (`refresh_token_not_found`), el SDK la borra y borra también los verificadores
   pendientes, y el enlace fallaba aunque Supabase lo hubiera aceptado. El
   formulario espera a que esa limpieza termine antes de crear el verificador.

4. La página y la acción comprueban la identidad con `auth.getUser()`. La persona
   confirma una contraseña de 12 a 128 caracteres; Supabase aplica además su
   política de contraseña. La cuenta utilizada se muestra antes de cambiarla.
5. Tras confirmar el cambio puede entrar al CRM; sus permisos vigentes siguen
   aplicándose. Una cuenta suspendida no recupera acceso por cambiar su contraseña.

Un enlace vencido o ya usado muestra «Este enlace ya no sirve», con la opción
de pedir otro correo. Con la plantilla por defecto, un enlace sin verificador o
abierto en otro navegador vuelve a la pantalla de solicitud con un mensaje. Pedidos repetidos pueden invalidar
enlaces previos; se recomienda usar el último. La interfaz impide otro envío
durante 60 segundos después de cada intento, sin reemplazar el límite del servidor.

Los enlaces antiguos solicitados desde el panel de Supabase no son el flujo de
esta pantalla: solicitar uno nuevo desde la aplicación. No se modifica `auth.users`
por SQL ni se pide una clave administrativa. La contraseña nunca se devuelve en
el estado de la acción, no se registra y no se guarda en el repositorio.

La acción de contraseña exige identidad, pero no un permiso operativo del CRM:
cada persona puede recuperar su propia contraseña aunque aún no tenga un perfil
asignado. `updateUser` actúa sobre la sesión verificada, nunca sobre un ID recibido
del formulario. No se revocan manualmente otras sesiones desde esta pantalla.

## Verificación

- Tests de sesión ausente/inválida, validación, rechazo del proveedor y respuesta
  incierta sin reintento automático.
- Tests del callback sin código, con código inválido, destino fijo y cabeceras.
- Tests de `/auth/confirmar` con `type=recovery` y token con prefijo `pkce_`, y
  de que el middleware no toque la sesión en `/auth/recuperar`.
- Integración con el SDK real: una sesión vieja que no se puede renovar borra los
  verificadores pendientes al renovarla (la causa del error en Safari).
- Integración con el SDK real y HTTP simulado: verificador en cookies, intercambio
  por sesión, lectura desde otro pedido y rechazo sin las cookies de origen.
- El smoke HTTP de CI comprueba el enlace en login, el formulario público y que
  no se pueda abrir el cambio sin sesión.
- Aceptación manual después del despliegue: recibir un correo real, abrirlo,
  cambiar la contraseña, cerrar sesión e ingresar con la nueva. Esto lo completa
  el titular; las pruebas automatizadas no envían correos ni cambian cuentas reales.

Referencia: [recuperación de contraseñas de Supabase](https://supabase.com/docs/guides/auth/passwords).
