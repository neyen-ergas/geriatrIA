# Admisión: modelo de consultas

Este documento define el alcance acordado para el módulo de admisión. A diferencia
del módulo de residentes, acá la base de datos ya existe: la landing de la
residencia escribe consultas en producción desde antes de que el CRM pudiera
leerlas.

## El circuito

```mermaid
flowchart LR
    A[Formulario de la landing] -->|insert| B[(consulta)]
    D[Llamada o visita espontánea] -->|alta desde el CRM| B
    B --> C[Bandeja de Admisión]
    C -->|llamado, visita, notas| B
```

Una familia deja sus datos en la web de la residencia. Eso crea una fila en
`public.consulta`. Desde ahí el trabajo es del equipo de admisión: llamar, y si
la conversación avanza, agendar una visita presencial a la residencia.

**La familia no reserva el turno.** Solo indica en qué momento del día le queda
cómodo que la llamen. La visita la agenda admisión desde el CRM después de
hablar, y se guarda en la misma fila de la consulta. Esto es deliberado: quien
conoce la disponibilidad real de la residencia es el equipo, no la familia.

## Objetivo de la primera entrega

1. Ver las consultas entrantes ordenadas de la más reciente a la más antigua.
2. Filtrar por estado.
3. Marcar una consulta como contactada después de llamar.
4. Agendar la visita presencial: día y franja horaria.
5. Reprogramar o cancelar esa visita.
6. Cerrar la consulta como ingreso o como descartada.
7. Guardar notas internas del equipo en cualquier momento.

Las entregas posteriores incorporaron la agenda semanal y la
[conversión de consulta en ingreso](admision-ingreso.md).
También se pueden registrar llamadas y visitas espontáneas desde
`/admision/nueva`. Gestión y Administración tienen acceso; Solo lectura no.
El formulario conserva los datos cuando detecta un teléfono asociado a una
consulta abierta: permite revisar la consulta existente o confirmar que se
trata de otra familia. La creación usa `create_manual_consultation`, que valida
permisos, comprueba duplicados y escribe en `public.consulta` con su auditoría.

## Reglas acordadas

- Las consultas entran desde la web, por teléfono o en persona; el equipo
  registra los dos últimos canales en el CRM.
- Una consulta nunca se elimina: se descarta.
- La visita tiene día y franja, o no tiene ninguno de los dos.
- Solo puede haber una visita agendada por día y franja.
- Cerrar o descartar una consulta libera ese turno, pero conserva la fecha como
  historia de lo que pasó.
- Las notas internas no las ve nunca la familia.
- Las consultas contienen datos personales de terceros y no se usan datos reales
  durante las pruebas.

## Estados

| Estado            | Significado                                                    |
| ----------------- | -------------------------------------------------------------- |
| `nuevo`           | Entró la consulta y todavía nadie llamó. Es el estado inicial. |
| `contactado`      | El equipo ya habló con la familia.                             |
| `visita_agendada` | Hay día y franja confirmados para la visita presencial.        |
| `ingreso`         | La consulta terminó en un ingreso a la residencia.             |
| `descartada`      | No va a avanzar.                                               |

```text
nuevo ──> contactado ──> visita_agendada ──> ingreso
  │            │                │
  └────────────┴────────────────┴──────────> descartada ──> nuevo
```

`visita_agendada` no se alcanza cambiando el estado a mano: se llega agendando la
visita, porque el estado y las dos columnas de la visita tienen que moverse
juntos. Cancelar la visita devuelve la consulta a `contactado` y borra el día y
la franja.

Las transiciones directas son: `nuevo` → `contactado` o `descartada`,
`contactado` → `nuevo` o `descartada`, `visita_agendada` → `ingreso` o
`descartada`, `ingreso` → `contactado` y `descartada` → `nuevo`. Agendar está
permitido desde `nuevo`, `contactado` y `visita_agendada`; cancelar solo desde
`visita_agendada`. Las notas se pueden modificar en cualquier estado.

Registrar el ingreso no es una transición directa: lo hace
`convert_consultation_admission` desde `contactado` o `visita_agendada`. Una
visita agendada con fecha pasada se marca en el tablero hasta que alguien
registra el ingreso, la descarta o toca «No vino» (cancelar la visita).

## Escrituras y concurrencia

Las cuatro acciones del CRM llaman a `update_consulta`, con la identidad,
el estado esperado y `actualizado_en` tal como llegaron al formulario. La
aplicación conserva el timestamp como texto para no perder microsegundos.

La función bloquea la fila, comprueba el estado y la versión, valida la acción
y guarda el cambio dentro de la misma transacción. Las transiciones se validan
en TypeScript para dar mensajes claros y también en Postgres para garantizar
las reglas. No se permite `update` directo a `service_role`; la landing
conserva `insert` y no necesita cambiar su formulario.

El trigger genera una versión estrictamente creciente en cada escritura,
incluso dentro de una misma transacción. Esto detecta reprogramaciones sin
cambio de estado y secuencias que vuelven al estado original. También protege
las notas contra sobrescrituras desde otra pestaña.

Si la versión o el estado no coinciden, se devuelve `consulta_changed`
(`40001`). El CRM pide recargar la página y no reintenta con una versión nueva
ni informa éxito. Si no existe la consulta, se devuelve `consulta_not_found`
(`P0002`). El índice de turno único sigue resolviendo los choques entre
consultas diferentes.

Los formularios se renuevan cuando reciben una versión distinta, para que los
campos visibles y la versión enviada correspondan a los mismos datos.

Los cambios de agenda conservan ahora el turno anterior y nuevo, acción,
momento y autor en `visit_events`, dentro de la misma transacción.
El historial sobrescrito previamente no se reconstruye.
Ver [historial de visitas](admision-historial.md).

## Errores recuperables

Si falla la carga, la pantalla de error de Admisión permite volver a cargar
la misma URL, conservando filtro y página. No muestra el mensaje interno ni
el identificador de error de Next. La recarga vuelve a ejecutar la lectura;
no repite una Server Action.

Las acciones conservan la verificación de sesión fuera del manejo de errores
de escritura, para respetar la redirección al login. Si falla la creación del
cliente o se interrumpe la RPC, devuelven un mensaje seguro. Una respuesta
perdida no demuestra que la operación haya fallado: se pide recargar y revisar
el estado antes de guardar otra vez. No hay reintentos de escritura desde la
aplicación ni confirmación de éxito sin respuesta.

Los conflictos, turnos ocupados, datos inválidos y problemas de acceso tienen
mensajes propios. Los errores desconocidos no exponen códigos, datos de la
familia ni detalles de Supabase. No requiere migraciones.

## Tablero

Admisión muestra un tablero con una columna por etapa: Nuevas, Contactadas,
Visita agendada e Ingresaron. Las descartadas quedan en un bloque plegado debajo.
Cada columna trae hasta 40 tarjetas (`TARJETAS_POR_COLUMNA`), las más nuevas
arriba; Visita agendada se ordena por día de visita. El total de cada columna se
pide con `count: exact`, así que el límite de 1.000 filas de la API no lo afecta, y
si hay más tarjetas que las visibles el tablero lo dice y sugiere la búsqueda.

Cada tarjeta usa las mismas escrituras que el detalle (`update_consulta`, con la
versión que se ve en pantalla): «Ya hablamos», «Agendar visita» (día y franja en
la misma tarjeta), «No sigue» y «Reabrir». Registrar el ingreso abre su
formulario porque crea la ficha del residente. En la computadora las tarjetas
también se arrastran; el tablero solo acepta soltar en una columna a la que la
consulta puede pasar.

### Borrar una consulta

`delete_consulta(p_id, p_expected_updated_at)` borra para siempre una consulta
cargada por error. Solo el Administrador; rechaza una versión vieja (`40001`) y
una consulta que ya se convirtió en ingreso (`23503`). Borra con ella su
historial de visitas (`visit_events`); las entrevistas que la tenían como origen
la pierden (`on delete set null`) y se conservan. La auditoría operativa guarda
la fila borrada. Requiere la migración `20261213000000_delete_consultation`.

## Tabla `consulta`

El nombre está en español, a diferencia de lo previsto en
[el modelo de residentes](residentes-modelo-inicial.md). La tabla ya está en
producción y la escribe una landing deployada: renombrarla rompería el formulario
para ganar consistencia de nomenclatura. Se mantiene el nombre y esta queda como
una excepción documentada, no como el criterio general del proyecto.

### Campos que llegan del formulario

| Campo             | Tipo   | Obligatorio | Descripción                                                       |
| ----------------- | ------ | ----------- | ----------------------------------------------------------------- |
| `nombre`          | `text` | Sí          | Nombre y apellido de quien consulta. Entre 2 y 80 caracteres.     |
| `telefono`        | `text` | Sí          | Teléfono de contacto. Entre 6 y 30 caracteres.                    |
| `momento_llamado` | `text` | Sí          | Cuándo le queda cómodo atender: `manana`, `tarde` o `indistinto`. |
| `mensaje`         | `text` | No          | Texto libre de la familia. Hasta 1000 caracteres.                 |
| `origen`          | `text` | Sí          | Canal de entrada. Por defecto `landing`.                          |

### Campos de gestión

| Campo            | Tipo          | Obligatorio | Descripción                                    |
| ---------------- | ------------- | ----------- | ---------------------------------------------- |
| `id`             | `uuid`        | Sí          | Identificador generado por la base.            |
| `estado`         | `text`        | Sí          | Uno de los cinco estados. Por defecto `nuevo`. |
| `notas_internas` | `text`        | No          | Observaciones del equipo.                      |
| `visita_fecha`   | `date`        | No          | Día de la visita presencial. La carga el CRM.  |
| `visita_franja`  | `text`        | No          | Franja de la visita: `manana` o `tarde`.       |
| `creado_en`      | `timestamptz` | Sí          | Momento en que entró la consulta.              |
| `actualizado_en` | `timestamptz` | Sí          | Última modificación, mantenida por un trigger. |

La landing no envía `origen` y usa el valor por defecto `landing`. Las consultas
cargadas por el equipo registran `telefono` o `presencial`.

## Garantías que viven en la base

**La visita va completa o no va.** La restricción `consulta_visita_completa`
exige que `visita_fecha` y `visita_franja` sean ambas nulas o ambas no nulas. Una
fecha sin franja no sirve para nada.

**Un solo turno por día y franja.** El índice único parcial
`consulta_visita_unica` cubre `(visita_fecha, visita_franja)` solo mientras el
estado es `visita_agendada`. Está en la base y no en la aplicación a propósito: si
dos operadores agendan al mismo tiempo, una validación previa desde el código no
puede impedir que ambas pasen, y el índice sí.

Como consecuencia, mover una consulta fuera de `visita_agendada` libera el turno.
La aplicación tiene que traducir el error de la base a una explicación clara
—"ese turno ya está ocupado"— en lugar de mostrar un error técnico.

## Contrato compartido con la landing

Los valores de `momento_llamado` están escritos en tres lugares:

- las restricciones `check` de la tabla;
- `lib/content.ts` de la landing, que arma las opciones del formulario;
- las etiquetas en español del CRM.

Agregar o cambiar un valor obliga a tocar los tres. Es duplicación deliberada:
son dos aplicaciones deployadas por separado y no comparten código.

`visita_franja` no aparece en la landing: es un campo que solo escribe el CRM.

## Propiedad del esquema

geriatrIA es el sistema de registro, así que el esquema de `consulta` se versiona
acá, en `supabase/migrations/`. La landing solo inserta filas y no cambia la
estructura. Esto evita que dos repositorios apliquen cambios sobre la misma tabla
sin enterarse uno del otro.

La primera migración reproduce el esquema tal como ya está aplicado y es
idempotente, porque el script original se ejecutó a mano en el editor SQL antes de
que existiera este flujo. Aplicarla contra la base actual no cambia nada.

## Seguridad

La tabla tiene RLS con lectura para los perfiles operativos habilitados. Todas
las lecturas del CRM usan la sesión. `update_consulta` exige permiso de gestión
antes de buscar datos y no admite UPDATE directo; la landing externa conserva
su INSERT existente. Los eventos también respetan RLS. Ver
[permisos.md](permisos.md) para revocaciones, Storage y perfiles.

## Pruebas y despliegue

`npm test` verifica validaciones, exigencia de sesión y tratamiento de
conflictos en las Server Actions. `npm run test:db` ejecuta pruebas pgTAP sobre
Supabase local: permisos, transiciones, versiones obsoletas, agenda, cancelación,
notas y conservación del turno único. Solo utiliza consultas ficticias y
revierte sus datos al terminar.

La migración cambia los permisos de escritura y requiere coordinar el despliegue
del CRM. Ver [aplicación y recuperación](admision-transiciones-despliegue.md).

## Reserva desde la agenda y búsqueda

Los turnos libres de hoy en adelante ofrecen «Reservar visita». La selección
lista consultas nuevas o contactadas, con búsqueda por nombre o teléfono y
páginas de 50 familias. Confirmar usa la misma acción y RPC que la bandeja:
sesión, versión exacta de la consulta, fecha/franja válidas y turno único.
Si otro operador ocupa el turno o cambia la consulta, se muestra el conflicto
sin reintentar; al confirmar se abre la consulta con su visita registrada.
No se crean consultas ni se reprograman visitas existentes desde esta selección.

La bandeja comparte esa búsqueda. Los conteos y filas se filtran en la base;
los enlaces mantienen búsqueda y estado al paginar. El texto se limita a 80
caracteres y excluye sintaxis de filtros; los nombres admiten coincidencias
parciales sin distinguir mayúsculas. Una búsqueda numérica permite separadores
en el teléfono. No se aplica normalización de acentos.

El texto buscado se conserva en la URL interna para navegación y recarga; puede
quedar en el historial del navegador. No usar enlaces con nombres o teléfonos
reales en documentación o reportes públicos. Ver también `inicio-y-reservas.md`.

## Agenda semanal

`/admision/agenda` muestra lunes a domingo, con mañana y tarde por día. La semana
actual se determina con la fecha argentina; la navegación y el selector de fecha
usan `?semana=AAAA-MM-DD`, normalizado al lunes. Un parámetro inválido vuelve a la
semana actual. El cálculo de días no depende de la zona horaria del servidor.

Solo se leen consultas en `visita_agendada` dentro de esa semana, con un máximo
de 14 turnos por el índice único existente. El filtro se aplica en la base antes
del límite. Si la lectura falla o devuelve turnos inconsistentes, se muestra el
error recuperable de Admisión; no se presenta una disponibilidad vacía.

Las visitas cerradas, convertidas o canceladas no ocupan turnos. La grilla no es
un registro de asistencia ni reconstruye la ocupación histórica: en días pasados
sin turno vigente dice «Sin visita agendada», en los demás dice «Libre».

Cada visita muestra contacto y teléfono y abre `/admision/[consultaId]`, con las
acciones existentes y un enlace a la semana de origen. Reprogramar, cancelar o
convertir invalida también agenda y detalle. La reserva se confirma siempre en
la base: un turno visto libre puede ocuparse antes de guardar.

Ambas pantallas exigen sesión antes de usar lecturas administrativas del
servidor. Se descargan solo los campos necesarios para la grilla; las notas se
leen al abrir la consulta. La agenda semanal se incorporó sin cambiar el
esquema ni la landing; el alta manual posterior agregó una función protegida.
