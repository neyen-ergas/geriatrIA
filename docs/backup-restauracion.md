# Backup y restauración de una residencia

Cada residencia tiene su propio proyecto de Supabase. Este documento explica
cómo copiar todo lo que ese proyecto guarda, dónde conservar las copias y cómo
reconstruir la instalación en un proyecto nuevo. Se hace antes de abrir una
residencia, antes de cualquier migración que transforme datos existentes y con
la frecuencia que se indica más abajo.

## Qué hay que copiar

| Parte                    | Contenido                                                                                     | Dónde vive             |
| ------------------------ | --------------------------------------------------------------------------------------------- | ---------------------- |
| Esquema `public`         | Residentes, estadías, familiares, ficha integral, cuotas, pagos, personal, turnos, auditoría. | Postgres               |
| Esquema `auth`           | Cuentas de usuario, contraseñas cifradas e identidades.                                       | Postgres               |
| Metadatos de Storage     | Buckets y una fila por archivo en `storage.objects`.                                          | Postgres               |
| Políticas de Storage     | Las seis políticas de `payment-receipts` y `resident-documents` creadas por migraciones.      | Postgres (`storage`)   |
| Historial de migraciones | `supabase_migrations`, para que `supabase db push` siga funcionando después de restaurar.     | Postgres               |
| Archivos                 | Comprobantes de pago (`payment-receipts`) y documentos de residentes (`resident-documents`).  | Storage (fuera de SQL) |

Los archivos de Storage no están dentro de Postgres: una copia de la base sola
no los contiene. Las políticas de Storage tampoco salen en el volcado normal
del esquema, porque Supabase lo omite; el script las extrae aparte.

## Qué ofrece Supabase

Revisado el 2026-12-11 en la [guía de backups](https://supabase.com/docs/guides/platform/backups):

- **Plan Free:** Supabase no promete copias gestionadas y recomienda exportar
  los datos con regularidad.
- **Pro, Team y Enterprise:** copia diaria automática de la base, con 7, 14 y
  hasta 30 días de retención. Se puede descargar.
- **PITR (Point-in-Time Recovery):** complemento pago para Pro o superior, que
  permite volver a cualquier minuto (pérdida máxima de unos 2 minutos). Cuesta
  alrededor de US$100 por mes con 7 días de retención y reemplaza las copias
  diarias.
- **Limitaciones comunes:** ninguna de esas copias incluye los archivos de
  Storage; restaurar desde el panel deja el proyecto fuera de línea y reemplaza
  el estado actual; borrar el proyecto borra también sus copias.

Por eso cada residencia necesita además una copia propia, cifrada y guardada
fuera de Supabase, aunque esté en un plan pago.

## Frecuencia y retención

- **Plan Free:** copia propia diaria.
- **Plan Pro o superior:** copia propia semanal; la diaria la cubre Supabase.
- **Siempre:** una copia inmediatamente antes de aplicar una migración que
  transforme datos existentes, de cambiar de plan o de borrar o pausar el
  proyecto.
- **Retención sugerida:** las últimas 7 diarias, 4 semanales y 12 mensuales.
  Borrar las más viejas de forma segura (no solo moverlas a la papelera).
- **Simulacro:** restaurar la última copia en un proyecto descartable cada tres
  meses y antes de abrir una residencia (ver más abajo). Una copia que nunca se
  restauró no está probada.

## Cómo conservar las copias

Las copias contienen datos de salud de los residentes, que la Ley 25.326 trata
como datos sensibles. Reglas:

- El script cifra siempre la copia con GnuPG (AES-256) usando una frase de
  cifrado. Nunca guardar ni mover copias sin cifrar.
- Guardar cada copia en **dos lugares** distintos: un disco del administrador
  con cifrado de disco activo y un almacenamiento externo con acceso limitado a
  quienes administran la residencia (por ejemplo, una carpeta privada de Google
  Drive o un bucket propio).
- **Nunca** subir copias al repositorio (es público), a artefactos de GitHub
  Actions de este repositorio, a mensajes de correo o de chat, ni a carpetas
  compartidas por enlace.
- Guardar la frase de cifrado en un gestor de contraseñas, separada de las
  copias. Sin la frase la copia no se puede abrir: si se pierde, todas las
  copias hechas con ella quedan inutilizables.
- Anotar junto a cada copia el SHA-256 que imprime el script, para detectar un
  archivo dañado antes de necesitarlo.

## Requisitos

- Node 24 y `npm ci` en este repositorio (usa la CLI de Supabase del proyecto).
- Docker en ejecución: `supabase db dump` corre `pg_dump` en un contenedor.
- `gpg` (GnuPG; en Windows, Gpg4win) y `tar`.
- `psql` para restaurar.

## Credenciales

El script usa tres datos del proyecto. Dan acceso total a la residencia: no se
comparten, no se guardan en el repositorio y no se pegan en chats.

```text
GERIATRIA_DB_URL="postgresql://postgres.REF:CONTRASEÑA@aws-0-REGION.pooler.supabase.com:5432/postgres"
GERIATRIA_SUPABASE_URL="https://REF.supabase.co"
GERIATRIA_SECRET_KEY="sb_secret_..."
```

- `GERIATRIA_DB_URL`: en el panel, **Connect**, cadena **Session pooler**
  (funciona sin IPv6). Si no se conoce la contraseña de la base, se cambia en
  **Database Settings**. Los caracteres especiales de la contraseña deben ir
  codificados para URL.
- `GERIATRIA_SECRET_KEY`: **Project Settings > API Keys**, clave secreta (o la
  `service_role` heredada). Hace falta para leer los archivos privados.

Guardarlos en `.env.backup.local` en la raíz del repositorio (Git ignora
`.env*.local`) y restringir el archivo a su dueño (`chmod 600` en Linux o macOS).
Para copias automáticas, la frase de cifrado puede ir en un archivo aparte, con
los mismos permisos, indicado en `GERIATRIA_BACKUP_CLAVE_ARCHIVO`; si falta,
`gpg` la pregunta.

## Hacer una copia

Elegir un momento sin cargas en curso: la base y los archivos se copian uno
después del otro, no en una única transacción.

```bash
node --env-file=.env.backup.local scripts/backup-residencia.mjs --destino ~/copias-geriatria
```

El script:

1. Vuelca roles, esquema y datos con `supabase db dump`, con los mismos
   parámetros que la [guía oficial](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).
2. Vuelca el historial de migraciones y extrae las políticas de Storage.
3. Descarga todos los archivos de todos los buckets.
4. Escribe `manifiesto.json` con el SHA-256 de cada archivo.
5. Empaqueta, cifra y borra la carpeta sin cifrar. Si algo falla, borra la copia
   incompleta y termina con error.

Resultado: `geriatria-REF-AAAAMMDDTHHMMSSZ.tar.gz.gpg`, con permisos solo para
su dueño. Copiarlo a los dos lugares y anotar el SHA-256.

## Restaurar

Siempre en un **proyecto nuevo y vacío**. El script se niega a escribir en una
base que ya tenga tablas en `public`, para no pisar una residencia en uso.

1. Crear un proyecto nuevo en Supabase, en la misma región y con una versión
   de Postgres igual o mayor que la del origen. No aplicar migraciones.
2. Preparar `.env.restauracion.local` con los tres datos del proyecto
   **nuevo**, igual que en la sección de credenciales.
3. Restaurar, repitiendo la referencia del proyecto nuevo como confirmación:

   ```bash
   node --env-file=.env.restauracion.local scripts/restaurar-residencia.mjs \
     --copia ~/copias-geriatria/geriatria-REF-AAAAMMDDTHHMMSSZ.tar.gz.gpg \
     --confirmar REF_NUEVA
   ```

   El script descifra en una carpeta temporal, comprueba el SHA-256 de cada
   archivo, restaura roles, esquema, datos, políticas de Storage e historial en
   una sola transacción, sube los archivos, devuelve a cada uno su dueño y sus
   fechas, y descarga todo de nuevo para compararlo. Al terminar borra la
   carpeta temporal.

4. Completar lo que la copia no lleva, porque Supabase no lo guarda en la base:
   - **Auth:** URL del sitio, URLs de redirección, SMTP y plantillas de correo
     (ver [recuperación de acceso](recuperacion-acceso.md)) y cualquier ajuste
     hecho en **Authentication** del proyecto original.
   - **Claves:** el proyecto nuevo tiene URL y claves propias. Actualizar
     `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en el
     despliegue, y cualquier integración externa que use la clave secreta.
   - **Proyecto:** plan, complementos, restricciones de red y copias
     automáticas.
5. Verificar antes de habilitar el uso: ingresar con una cuenta del equipo,
   abrir residentes, un pago con comprobante y un documento. Comparar los
   totales de residentes, pagos y documentos con los que conoce la residencia.
6. Conservar el proyecto original, si todavía existe, hasta terminar la
   verificación.

Si el script falla después de restaurar la base (por ejemplo, al subir
archivos), borrar el proyecto nuevo y repetir desde un proyecto vacío.

### Restaurar con las copias de Supabase

En planes pagos también se puede usar **Database > Backups** del panel. Sirve
para volver la base a un día anterior, pero el proyecto queda fuera de línea,
se reemplaza el estado actual y los archivos de Storage no vuelven atrás.
Cuando el panel ofrece restaurar en un proyecto nuevo, preferir esa opción.

## Simulacro en una instalación local

Para probar una copia sin tocar ningún proyecto real, se puede levantar una
segunda instalación local vacía, con otro `project_id` y otros puertos:

```bash
REPO=$PWD
mkdir -p /tmp/destino/supabase
sed -e 's/^project_id = .*/project_id = "destino"/' \
  -e 's/= 5432\([0-9]\)/= 5532\1/' -e 's/= 5431\([0-9]\)/= 5531\1/' \
  -e 's/^inspector_port = 8083/inspector_port = 8183/' \
  supabase/config.toml > /tmp/destino/supabase/config.toml
(cd /tmp/destino && "$REPO/node_modules/.bin/supabase" start)
```

Luego restaurar con `GERIATRIA_DB_URL=postgresql://postgres:postgres@127.0.0.1:55322/postgres`,
`GERIATRIA_SUPABASE_URL=http://127.0.0.1:55321`, la clave secreta que imprime
`supabase start` y `--confirmar local`. Al terminar, `supabase stop --no-backup`
en `/tmp/destino` borra la instalación y los datos restaurados.

Con datos ficticios, este recorrido se comprobó así: el esquema completo y los
datos del destino resultaron idénticos al origen (`supabase db dump` sin
diferencias), las seis políticas de Storage quedaron activas y cada archivo se
descargó con el mismo SHA-256. En Storage solo cambian la versión interna del
objeto y su fecha de modificación en los metadatos.

## Detalles técnicos

- **Privilegios:** un proyecto nuevo concede por defecto todos los privilegios
  sobre las tablas que crea `postgres` en `public`, y el volcado solo agrega
  `GRANT`. Sin corrección, la restauración dejaba permisos de más (por ejemplo,
  `TRUNCATE` para `anon`). El script revoca esos privilegios por defecto antes
  de crear el esquema; `schema.sql` vuelve a fijar al final los del origen.
- **roles.sql:** se omiten al restaurar las líneas que administra la plataforma
  y `postgres` no puede repetir (`GRANT SET ON PARAMETER` y la concesión a
  `cli_login_postgres`). El archivo de la copia no se modifica.
- **Triggers:** los datos se cargan con `session_replication_role = replica`,
  como indica la guía oficial, para no disparar auditoría ni validaciones
  sobre filas que ya fueron validadas en el origen.
- **Fuera de alcance:** geriatrIA no usa Edge Functions, Vault, Realtime ni
  roles propios con `LOGIN`. Si se incorporan, este procedimiento debe
  ampliarse en el mismo PR.
