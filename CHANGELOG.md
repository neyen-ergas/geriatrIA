# Changelog

Todos los cambios relevantes de este proyecto se documentan acá.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [Sin publicar]

### Agregado

- Documentos de la ficha: el archivo es opcional y se puede adjuntar o
  reemplazar después, desde «Editar». Se aceptan fotos HEIC del celular y
  archivos de hasta 10 MB; las fotos grandes se achican antes de cargarlas.
  Requiere la migración `20261213040000_resident_document_files`.
- Admisión marca las visitas con fecha pasada que siguen como agendadas, con
  un aviso arriba del tablero y los botones «Vino: registrar ingreso» y «No
  vino» en la tarjeta.
- El ingreso se puede registrar desde una consulta Contactada, sin agendar una
  visita. Requiere la migración `20261213030000_admission_from_contacted`.
- En Residentes, pestaña de bajas, cada baja tiene «Corregir o deshacer la
  baja»: se cambia la fecha o el motivo, o se deshace la última baja si fue un
  error y la persona vuelve a estar activa. No necesita migración.
- Pagos muestra en cada cuenta cuánto debe vencido y cuánto está por vencer, y
  a quién llamar para cobrar: el responsable de pago (o, si no hay, el contacto
  de emergencia u otro familiar) con su teléfono para tocar y llamar. La nueva
  lista «Deben» junta las cuentas con cuotas vencidas sin pagar, activas o
  finalizadas, de la que más debe a la que menos.

- El Administrador puede borrar para siempre una consulta cargada por error,
  desde su tarjeta, salvo que ya haya ingresado. Requiere la migración
  `20261213000000_delete_consultation`.
- Borrar para siempre cuentas suspendidas (en Accesos) y fichas de empleados
  dados de baja (en Empleados), con confirmación. Sirve para limpiar pruebas:
  lo que ya cargó datos, turnos o entrevistas se conserva y la pantalla explica
  por qué. Requiere aplicar la migración
  `20261213020000_delete_accounts_and_employees.sql`.

### Cambiado

- Admisión es un tablero de tarjetas: una columna por etapa (Nuevas,
  Contactadas, Visita agendada, Ingresaron) y las descartadas aparte. Cada
  tarjeta tiene el teléfono y el botón del paso siguiente, incluida la visita,
  que se agenda en la misma tarjeta; en la computadora también se arrastra. Se
  quitan los filtros por estado y la paginación; la búsqueda sigue igual.
- Accesos ya no muestra «Sin ficha vinculada. Vincular desde Empleados»: una
  cuenta funciona igual sin ficha, y el vínculo sigue siendo opcional desde la
  ficha del empleado.
- Las cuotas mensuales se crean solas. Cada estadía activa con cuota mensual
  tiene la cuota de cada mes con ese importe y su día de vencimiento, sin
  cargarla a mano. Cambiar la cuota mensual vale para los meses que vienen. La
  cuenta muestra cuánto se cobra, cuándo vence y un botón para cambiarlo.
  Requiere aplicar la migración `20261213010000_automatic_monthly_charges.sql`.

### Corregido

- El enlace del correo de «Olvidé mi contraseña» fallaba con «El enlace no es
  válido» si quien lo abría tenía una sesión vieja guardada: al intentar
  renovarla, el SDK borraba también el verificador del pedido. El middleware ya
  no toca la sesión en `/auth/recuperar` y el formulario espera esa limpieza.
- Con la plantilla nueva `supabase/templates/recuperacion.html`, el enlace de
  recuperación sirve en cualquier navegador o dispositivo y pasa por la misma
  bienvenida que el enlace por WhatsApp. Hay que pegarla en Supabase
  (Authentication → Email Templates → Reset Password). No requiere migración.

### Seguridad

- `/restablecer` ya no cambia la contraseña de una sesión abierta con contraseña:
  esa sesión va a Mi cuenta, que pide la actual. Sigue igual para quien llega
  desde un enlace de recuperación o una invitación. No requiere migración.
- Encabezados de seguridad en todas las respuestas: CSP, `frame-ancestors 'none'`,
  `X-Frame-Options`, `nosniff`, `Referrer-Policy` y `Permissions-Policy`. Ver
  `docs/seguridad.md`.
- Las funciones de trigger dejan de poder llamarse por la API (`/rpc/...`). Requiere
  la migración `20261212000000_revoke_trigger_functions`.
- Next.js 15.5.29, que corrige tres avisos de seguridad de 15.5.28.

### Cambiado

- Logo nuevo: una puerta de casona con la luz prendida en ocre, sobre su umbral,
  en lugar de la baldosa. El «IA» del nombre ahora mide lo mismo que las
  minúsculas y ya no queda más alto que «geriatr». El favicon usa la misma
  puerta. La marca pasa a `src/components/marca.tsx`. No requiere migración.

- Alta guiada para personas que no se manejan con la tecnología: el enlace de
  invitación abre una bienvenida de tres pasos con letra grande (Empezar, elegir
  la contraseña viendo lo escrito y cuántos caracteres faltan, y Listo) y un
  recorrido de cuatro tarjetas en Inicio. El mensaje de WhatsApp dice qué tocar,
  el usuario y la hora en que vence. Un enlace vencido explica qué hacer en vez
  de pedir un correo. El token se verifica al tocar «Empezar», así la vista previa
  de WhatsApp no gasta el enlace. No requiere migración ni volver a desplegar la
  función; los enlaces ya mandados siguen andando. Ver `docs/invitaciones.md`.

- Revisión visual de todas las pantallas, pensada para el personal mayor y el
  celular: texto de lectura a 16px, controles de 44px o más, un solo botón verde
  por pantalla, enlaces en verde casona, avisos y listas vacías iguales en toda la
  app, «Volver» siempre igual, errores junto al campo, tablas que pasan a
  tarjetas en el celular, menú «Más» que se cierra con Escape o tocando afuera,
  botón «Mostrar» en los campos de contraseña y ventana de turnos con el foco
  atrapado. Componentes nuevos en `src/components/ui.tsx`: `Aviso`, `EstadoVacio`,
  `EncabezadoPagina`, `EnlaceVolver`, `BotonEnlace`, `clasesBoton` y
  `CLASES_ENLACE`. No requiere migración.

- Invitar desde Accesos ya no manda correo: crea la invitación y muestra un enlace
  con los botones «Mandar por WhatsApp» y «Copiar enlace». Funciona sin SMTP
  propio. Hay que volver a desplegar la función `invitar-cuenta`. No requiere
  migración. Ver `docs/invitaciones.md`.

### Agregado

- Contraseña nueva por WhatsApp: en Accesos, cada cuenta habilitada tiene
  «Crear enlace para contraseña nueva». El Administrador se lo manda por WhatsApp y
  la persona elige otra contraseña en las mismas pantallas grandes de la
  bienvenida, sin depender del correo. La contraseña actual sigue sirviendo hasta
  que use el enlace. Hay que desplegar la función nueva `nueva-contrasena`. No
  requiere migración. Ver `docs/invitaciones.md`.
- Pantalla Mi cuenta (`/cuenta`) para todos los perfiles: muestra usuario y
  perfil, y permite cambiar la propia contraseña confirmando la actual. Se abre
  desde la barra superior en la computadora y desde «Más» en el celular. No
  requiere migración. Ver `docs/permisos.md`.
- Guía de instalación de una residencia nueva: proyecto de Supabase, migraciones,
  cuenta del dueño, despliegue en Vercel, correos y primera invitación. Ver
  `docs/instalacion-residencia.md`. No requiere migración.
- Primeros pasos en Inicio según el perfil, página `/ayuda` con preguntas
  frecuentes y glosario, y siguiente paso en las listas vacías de Admisión,
  Residentes, Pagos y Empleados. No requiere migración; ver
  `docs/inicio-y-reservas.md`.
- Invitación de cuentas desde Accesos: el Administrador escribe el correo y el
  perfil, la persona recibe un correo, elige su contraseña con una pantalla de
  bienvenida y entra con ese perfil. La API de administración de Auth queda en la
  Edge Function `invitar-cuenta`; el CRM sigue sin clave de servicio. Requiere
  desplegar la función, cargar la plantilla `supabase/templates/invitacion.html` y
  configurar SMTP propio; ver `docs/invitaciones.md`. No requiere migración.
- Botón «Volver a cargar la página» junto a los avisos que piden recargar por un
  cambio simultáneo, en todos los formularios que los muestran. No requiere
  migración.
- Cierre de sesión tras 30 minutos sin uso, con aviso a los 25 y mensaje en el
  ingreso. La actividad se comparte entre pestañas. No requiere migración; ver
  `docs/autenticacion.md`.
- Procedimiento de backup y restauración por residencia: `scripts/backup-residencia.mjs`
  copia roles, esquema, datos, historial de migraciones, políticas y archivos de
  Storage, y los cifra con GnuPG; `scripts/restaurar-residencia.mjs` los restaura
  solo en un proyecto vacío, con verificación de integridad y de cada archivo.
  Frecuencia, resguardo y pasos manuales en `docs/backup-restauracion.md`.
- Disponibilidad de Turnos por intervalos para titulares y reemplazantes, protegida
  también ante escrituras simultáneas. Guardias de 12 horas con inicio explícito,
  noches hasta el día siguiente y francos de día completo. Versiones al editar,
  cubrir y cancelar; lectura exclusiva de Administrador y coberturas visibles en
  la fila del reemplazante. Requiere `20260923000000_shift_availability.sql` y
  despliegue coordinado; ver `docs/turnos.md`.
- Acciones de completar/cancelar entrevistas mediante RPC exclusiva de Administrador,
  con errores visibles y protección de versión compartida con la edición integral.
  Requiere `20260922000000_interview_transitions.sql` y recargar formularios abiertos.
  Pruebas de permisos, estados y concurrencia en CI; ver `docs/entrevistas.md`.
- Recuperación de acceso desde el login mediante correo y PKCE, formulario de
  contraseña nueva con identidad verificada, mensajes para enlaces inválidos y
  límites de envío. Configuración y aceptación en `docs/recuperacion-acceso.md`.
- Accesibilidad web transversal y adaptación responsive para pantallas móviles: estilos de foco visible de alto contraste (`focus-visible:ring-2`) en componentes primitivos de UI (`Button`, `Input`, `Textarea`, `Select`), enlaces de navegación y botones de acción. Enlace para saltar directamente al contenido principal (`#contenido-principal`), atributos ARIA semánticos (`aria-invalid`, `aria-describedby`) en formularios y soporte de teclado (`Escape`) y diálogos accesibles (`aria-labelledby`, `aria-describedby`) en modales. Adaptación de tablas de listados a formato de tarjetas móviles para pantallas chicas (< 768px) en Residentes (activos y bajas) y Contabilidad (cuotas), garantizando objetivos táctiles de al menos 44px de altura.
- Módulo de Entrevistas de Admisión (`interviews`) que completa el circuito de ingreso de postulantes (Fase 12 del ROADMAP). Valora autonomía motriz, estado cognitivo, necesidades clínicas y perfil psicosocial con dictamen de aptitud (`apto`, `apto_con_observaciones`, `no_apto`). Invariante en base que exige motivo de exclusión obligatorio para dictámenes no aptos. Interfaz con KPIs, filtros, vinculación a consultas de Admisión y edición integral. Requiere aplicar `20260916000000_admission_interviews.sql`. Alcance en `docs/entrevistas.md`.

- Herramientas de higiene técnica y análisis estático: configuración de Prettier (`.prettierrc`, `.prettierignore`), ESLint para Next.js 15 (`eslint.config.mjs`) y `.editorconfig`. Scripts `npm run format`, `npm run format:check` y `npm run lint` incorporados a la integración continua (CI) en GitHub Actions.
- Pruebas unitarias de funciones puras y type guards en `src/lib/admision.test.ts` (estados de consulta, franjas, transiciones directas y formateo de días con zona horaria).
- Módulo de Turnos del personal (`shifts`) con grilla semanal por empleado, selector de semanas, asignación de turnos (mañana, tarde, noche, guardia, franco) y cobertura de ausencias con reemplazo justificado. Invariante en Postgres que impide turnos superpuestos para el mismo empleado en la misma franja y fecha. Requiere aplicar `20260915000000_employee_shifts.sql`. Alcance en `docs/turnos.md`.
- Reversionado de la pantalla de Inicio con hero contextual según hora y día, cinta de métricas operativas clave (KPIs), streaming instantáneo de bloques con skeletons (`loading.tsx`), agenda semanal de visitas y mejoras en `/login` (spinner de carga y visibilidad de contraseña).
- Ficha integral con documentos privados JPG/PNG/PDF, indicaciones médicas, medicación con vigencia, cuidados especiales y pertenencias por estadía. Consulta paginada, altas/ediciones con versión y archivo con motivo. Auditoría ampliada a las cinco tablas; descargas privadas de corta duración. Requiere `20260914040000_resident_records.sql`. Alcance en `docs/ficha-integral.md`.
- Alta y edición de familiares desde la ficha del residente para Administrador y Gestión. Controles de pertenencia y versión, reenvío de alta sin duplicación y auditoría automática. La edición del ingreso también protege la versión del contacto inicial. Requiere `20260914030000_manage_family_contacts.sql`; tras el despliegue hay que recargar los formularios antiguos de edición de ingreso.
- Ficha de consulta del residente desde Activos y Bajas, con datos personales, contactos y estadías paginadas, motivos de baja y acceso a cada cuenta. Disponible para los tres perfiles; las acciones existentes respetan permisos y estado actual aunque se consulte una página histórica. No requiere migración.
- Auditoría exclusiva de Administrador: filtros, paginación y comparación de valores anteriores/nuevos en nueve tablas operativas. Captura transaccional con autor, motivos de bajas/anulaciones y referencias históricas; importación explícitamente parcial de los hechos previos verificables. Requiere aplicar `20260914020000_operational_audit.sql` antes de la interfaz. Ver `docs/auditoria.md`.
- Vínculo explícito entre cuentas y fichas de empleados, administrado desde la ficha y visible en Accesos. Una cuenta por empleado, versión compartida con los permisos y registro de vínculos/correcciones con autor. Vincular o desvincular conserva el perfil y la habilitación.
- Perfiles Administrador, Gestión y Solo lectura, con pantalla de Accesos para asignar o suspender cuentas existentes. RLS y RPC verifican permisos vigentes; la revocación no depende de renovar el JWT. Protege al último administrador y registra cambios de acceso con autor y versión. Requiere `20260914000000_user_access.sql` antes del despliegue.
- Lecturas de consultas con sesión: el CRM elimina el cliente y la variable `service_role`. Empleados queda exclusivo de Administrador; Solo lectura conserva consultas, residentes, movimientos y comprobantes sin modificarlos.
- Gestión administrativa de Empleados: listado paginado de activos y bajas, ficha, alta, edición y baja con fecha/motivo. DNI único normalizado, fechas coherentes y control de versión para evitar sobrescrituras. Las bajas se conservan como consulta. No crea cuentas ni asigna roles. Requiere aplicar `20260913000000_manage_employees.sql` antes de desplegar la interfaz.
- Reserva de visitas desde un turno libre, con selección y búsqueda de familias, paginación y control existente de versión y turno único. No crea consultas.
- Búsqueda de consultas por nombre o teléfono en Admisión, conservada al cambiar de estado y página, con conteos exactos filtrados en la base.
- Agenda semanal de Admisión con turnos de mañana y tarde, navegación por semana o fecha y apertura de cada consulta para reprogramar, cancelar o registrar el ingreso. Muestra solo visitas agendadas y distingue los días pasados de turnos libres. Los cambios actualizan agenda y detalle. No requiere migración.
- Conversión de consultas a ingresos desde Admisión: alta de persona nueva con contacto sugerido o búsqueda por DNI para reingresar una ficha existente. Guarda estadía, vínculo y cierre de visita en una transacción; repetir el envío recupera la misma cuenta. Impide reabrir consultas vinculadas y conserva sus notas. Requiere `20260912000000_convert_consultation_admission.sql`.
- Comprobantes opcionales JPG, PNG y PDF de hasta 3 MiB al registrar pagos, almacenados en un bucket privado y descargables desde el detalle mediante enlaces temporales. Se conservan tras anular el pago. Requiere la migración `20260911230000_private_payment_receipts.sql` antes de desplegar la interfaz.
- Listado mensual de cuotas con saldo pendiente, con selección de mes y filtro de vencidas, incluidos ingresos finalizados. Muestra vencimiento confirmado, saldo y enlaces a cuenta, movimientos y registro de pago. Paginación y conteos exactos; se actualiza al crear cuotas, registrar pagos o anular movimientos.
- Detalle de pagos por cuota con fecha, importe, medio, referencia, observaciones y estado, incluidos los anulados. Permite anular pagos y cuotas con motivo, conservando el historial y actualizando los saldos. Las cuotas con pagos vigentes no se cancelan. Pruebas SQL y de concurrencia entre cobro y anulación.
- Creación de cuotas desde la cuenta de una estadía, con importe sugerido y vencimiento ajustado al mes. Registro de pagos totales o parciales con fecha, medio, referencia y observaciones; validación de saldo y errores por campo. Los resultados inciertos bloquean el reenvío desde el formulario y piden revisar la cuenta. Pruebas financieras SQL y de concurrencia en CI.
- Contabilidad permite consultar cuentas por estadía activa o finalizada y sus cuotas con importe, pagos vigentes acumulados, saldo, estado y vencimiento. Los listados se paginan de a 50 con totales exactos y errores recuperables.
- Historial de agendados, reprogramaciones, cancelaciones y cierres de visitas, con turno anterior y nuevo, momento y autor de la sesión. El evento y el cambio se guardan juntos; no se reconstruye el historial anterior.
- Sección **Admisión** con las consultas que entran desde la landing de la residencia: bandeja con contadores y filtro por estado, seguimiento del llamado, agendado de la visita presencial (día y franja), reprogramación, cierre como ingreso o descarte, y notas internas del equipo.
- Primera migración versionada (`supabase/migrations`), que toma la propiedad del esquema de la tabla `consulta` que hasta ahora vivía solo en el repositorio de la landing.
- Documentación del circuito, los cinco estados y el contrato compartido con la landing (`docs/admision-consultas-modelo.md`).
- Vitest para pruebas unitarias en Node, comandos `test` y `test:watch`, y ejecución automática en CI.
- Esquema de cuotas y pagos en Supabase con RLS de sólo lectura directa, vista de saldos, escrituras mediante funciones controladas y tipos TypeScript regenerados desde la base remota.
- Reingreso de residentes dados de baja mediante una nueva estadía, sin duplicar la ficha personal ni perder el historial anterior.
- Baja de residentes activos con fecha y motivo, validación en el servidor y vista de historial de ingresos finalizados sin eliminar registros.
- Edición transaccional del residente activo, su contacto inicial y los datos administrativos del ingreso, accesible desde el listado de residentes.
- Formulario del primer ingreso con datos personales, un contacto familiar y condiciones administrativas; incluye validación en TypeScript, mensajes por campo y confirmación al volver al listado de residentes activos.
- Función transaccional `create_initial_admission` para crear el residente, su primer contacto y su primer ingreso sin dejar registros parciales ante un error, disponible únicamente para usuarios autenticados y respetando RLS.
- Listado de residentes activos conectado a Supabase mediante el cliente autenticado, con estados vacío y de error y datos del ingreso vigente.
- Migración inicial de `residents`, `family_contacts` y `admissions`, con validaciones, actualización automática de fechas y políticas RLS para usuarios autenticados.
- Autenticación del dueño con Supabase Auth, sesiones SSR, protección de las pantallas administrativas y cierre de sesión.
- Navegación con `sidebar` y `topbar`, e icono de la app (`src/app/icon.tsx`).

### Corregido

- Manejo defensivo en la página de Turnos para evitar errores de servidor 500 ante fallas de red o demoras en la base de datos, mostrando una tarjeta de reintento amigable.
- Middleware de sesión en Node.js 24 para evitar el error 500 al inicializar Supabase en Edge sin WebSocket. CI comprueba el acceso HTTP al build de producción, incluido el redireccionamiento de visitantes sin sesión.
- Admisión ofrece volver a cargar ante fallos de lectura, sin exponer errores internos. Las escrituras interrumpidas piden revisar la consulta antes de volver a guardar; no se reintentan automáticamente ni se confirma un éxito sin respuesta. Se explican permisos, sesión y conflictos de operaciones.
- Residentes e historial paginados de a 50 con totales exactos. La última baja y la existencia de un ingreso activo se consultan por persona en la base, evitando habilitar reingresos por listas truncadas.
- Admisión muestra páginas de 50 consultas con orden estable por fecha e id, y calcula los contadores en Supabase sin truncarlos a 1.000 registros. La navegación conserva el filtro y ajusta páginas fuera de rango.
- Los DNI con y sin puntos o espacios identifican a la misma persona. Alta, edición y escrituras directas normalizan antes de comprobar unicidad; la migración detecta colisiones existentes y aborta sin fusionar fichas.
- Primer ingreso y edición rechazan fechas anteriores al nacimiento o futuras. La base protege toda la historia contra superposiciones y cambios de nacimiento incompatibles, también con escrituras concurrentes. Conserva bajas y reingresos en el mismo día, con errores claros en los cuatro flujos y auditoría previa sin modificar datos existentes.
- Los cambios de estado, agenda, cancelaciones y notas de Admisión validan el estado y la versión en una función de Postgres. Las consultas desactualizadas o inexistentes no producen sobrescrituras ni confirmaciones falsas.
- Las transiciones se verifican en el servidor y en la base; el CRM no puede modificar consultas con `update` directo. Se mantiene el `insert` de la landing.
- La cuota mensual acepta números simples y formato argentino, y se valida el máximo admitido por Supabase antes de intentar registrar el ingreso.
- La baja de un empleado requiere suspender antes su cuenta vinculada; no se permite rehabilitar una cuenta mientras conserve una ficha inactiva. Las comprobaciones cubren cambios simultáneos.

### Cambiado

- `docs/permisos.md` refleja las secciones actuales (Pagos, Turnos, Entrevistas,
  Auditoría y Ayuda) y el alta de cuentas por invitación desde Accesos.
- Lectura más cómoda: etiquetas, textos de ayuda, bajadas de página, mensajes de
  error y valores de los indicadores pasan a tamaño base; los desplegables usan el
  componente `Select` con altura táctil. «Cerrar sesión» muestra su texto también
  en el celular. La sección de cobros se llama «Pagos» en todas partes (la
  dirección `/contabilidad` no cambia). No requiere migración.
- Actualización de la documentación de configuración de Supabase (`docs/supabase-configuracion.md`), autenticación y roles (`docs/autenticacion.md`) y estado del sistema en `README.md`, reflejando la arquitectura actual: RBAC de tres niveles, eliminación de claves administrativas en el CRM, RLS integral, buckets privados de Storage y esquema secuencial versionado.
- Priorización del trabajo pendiente: pruebas e integridad antes de nuevos módulos, seguida de Contabilidad y la conexión Admisión → Residentes.
- Flujo de GitHub documentado con PRs por tarea, squash merge, controles de CI, versiones publicadas y recuperación mediante revert y migraciones nuevas.
- Ajustes de layout y estilos en dashboard, residentes, login y globals.css.

### Seguridad

- La tabla `consulta` se lee con la clave `service_role`, que saltea RLS, así que la autenticación es la única barrera real sobre esos datos. El layout de `(app)` ya protege las pantallas, pero no cubre a las Server Actions: cada una verifica la sesión con `requerirSesion()` antes de tocar la base.
- La clave `service_role` queda aislada en `src/lib/supabase/admin.ts`, marcado `server-only` para que el build falle si llega a importarse desde el cliente.
- Se dejó de trackear `.env.local` en git (claves públicas de Supabase protegidas por RLS, no debían vivir en el repo) y se agregó `.env*.local` al `.gitignore`.

### Quitado (reinicio del proyecto)

- Se eliminó todo lo relacionado con Supabase del prototipo previo: base de datos remota, migraciones antiguas, cliente y middleware obsoletos.
- Se removió el login y control de acceso previo para arrancar con el esquema definitivo.
- Se limpiaron las pantallas mockup generadas durante la exploración inicial.

## [0.1.0] - 2026-07-27

### Agregado

- Invitación de cuentas desde Accesos: el Administrador escribe el correo y el
  perfil, la persona recibe un correo, elige su contraseña con una pantalla de
  bienvenida y entra con ese perfil. La API de administración de Auth queda en la
  Edge Function `invitar-cuenta`; el CRM sigue sin clave de servicio. Requiere
  desplegar la función, cargar la plantilla `supabase/templates/invitacion.html` y
  configurar SMTP propio; ver `docs/invitaciones.md`. No requiere migración.
- Demo funcional inicial: eMAR (registro electrónico de administración de medicación) con RLS por rol, pantalla de "tomas del turno" y dashboard del dueño.
- `.gitignore` para ignorar `dev.log`.
