// Restaura una copia de scripts/backup-residencia.mjs en un proyecto de
// Supabase NUEVO y vacío. Procedimiento: docs/backup-restauracion.md.
//
// Uso:
//   node --env-file=.env.restauracion.local scripts/restaurar-residencia.mjs \
//     --copia <archivo .tar.gz.gpg o carpeta> --confirmar <ref del proyecto destino>
//
// Variables (del proyecto DESTINO):
//   GERIATRIA_DB_URL, GERIATRIA_SUPABASE_URL, GERIATRIA_SECRET_KEY
//   GERIATRIA_BACKUP_CLAVE_ARCHIVO  opcional: frase de cifrado en un archivo.
//
// Se niega a escribir en una base que ya tenga tablas en `public`: nunca
// reemplaza los datos de una residencia en uso.

import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";
import {
  FORMATO,
  ejecutar,
  esLocal,
  referenciaProyecto,
  requerirVariable,
  sha256,
} from "./backup-residencia.mjs";

function consultar(dbUrl, sql) {
  return new Promise((resolve, reject) => {
    const hijo = spawn(
      "psql",
      ["-X", "-At", "-v", "ON_ERROR_STOP=1", "--dbname", dbUrl],
      {
        stdio: ["pipe", "pipe", "inherit"],
      },
    );
    let salida = "";
    hijo.stdout.on("data", parte => (salida += parte));
    hijo.on("error", reject);
    hijo.on("close", codigo =>
      codigo === 0
        ? resolve(salida.trim())
        : reject(new Error(`psql terminó con código ${codigo}`)),
    );
    hijo.stdin.end(sql);
  });
}

// Literal con comillas de dólar cuya etiqueta no aparece en el contenido.
export function literalSeguro(texto) {
  let etiqueta = "copia";
  while (texto.includes(`$${etiqueta}$`)) etiqueta += "_";
  return `$${etiqueta}$${texto}$${etiqueta}$`;
}

async function abrirCopia(copia, temporal) {
  if ((await stat(copia)).isDirectory()) return copia;
  if (!copia.endsWith(".tar.gz.gpg"))
    throw new Error("La copia debe ser una carpeta o un .tar.gz.gpg");
  const tarGz = path.join(temporal, "copia.tar.gz");
  const argumentos = ["--decrypt", "--output", tarGz];
  const claveArchivo = process.env.GERIATRIA_BACKUP_CLAVE_ARCHIVO;
  if (claveArchivo) {
    argumentos.unshift(
      "--batch",
      "--pinentry-mode",
      "loopback",
      "--passphrase-file",
      claveArchivo,
    );
  }
  await ejecutar("gpg", [...argumentos, copia]);
  await ejecutar("tar", ["-xzf", tarGz, "-C", temporal]);
  await rm(tarGz);
  const [carpeta] = (await readdir(temporal)).filter(n => n.startsWith("geriatria-"));
  if (!carpeta) throw new Error("La copia no contiene una carpeta geriatria-*");
  return path.join(temporal, carpeta);
}

async function verificarIntegridad(carpeta, manifiesto) {
  if (manifiesto.formato !== FORMATO)
    throw new Error(`Formato de copia ${manifiesto.formato} no admitido`);
  for (const [archivo, esperado] of Object.entries(manifiesto.sql)) {
    if ((await sha256(path.join(carpeta, "db", archivo))) !== esperado.sha256) {
      throw new Error(`db/${archivo} no coincide con el manifiesto`);
    }
  }
  for (const objeto of manifiesto.storage) {
    const archivo = path.join(
      carpeta,
      "storage",
      objeto.bucket,
      ...objeto.ruta.split("/"),
    );
    if ((await sha256(archivo)) !== objeto.sha256) {
      throw new Error(
        `storage/${objeto.bucket}/${objeto.ruta} no coincide con el manifiesto`,
      );
    }
  }
  console.log(
    `Integridad verificada: ${Object.keys(manifiesto.sql).length} SQL y ${manifiesto.storage.length} archivos`,
  );
}

// Líneas de roles.sql que administra la plataforma y el usuario `postgres` no
// puede repetir (ver "Troubleshooting" en la guía de Supabase). El proyecto
// nuevo ya las trae.
export function prepararRoles(sql) {
  return sql
    .split("\n")
    .map(linea =>
      /^GRANT SET ON PARAMETER /.test(linea) ||
      /^GRANT "postgres" TO "cli_login_postgres"/.test(linea)
        ? `-- omitida al restaurar: ${linea}`
        : linea,
    )
    .join("\n");
}

// Un proyecto nuevo concede por defecto todos los privilegios sobre las tablas
// que crea `postgres` en public. El volcado solo agrega GRANT, así que sin esto
// las tablas restauradas quedarían con más permisos que el original (por
// ejemplo TRUNCATE para anon). schema.sql vuelve a fijar al final los
// privilegios por defecto que tenía el proyecto de origen.
export const REVOCAR_PRIVILEGIOS_POR_DEFECTO = ["TABLES", "SEQUENCES", "FUNCTIONS"]
  .map(
    tipo =>
      `ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON ${tipo} FROM anon, authenticated, service_role, PUBLIC;`,
  )
  .join(" ");

async function restaurarBase(dbUrl, db, temporal) {
  const roles = path.join(temporal, "roles.sql");
  await writeFile(
    roles,
    prepararRoles(await readFile(path.join(db, "roles.sql"), "utf8")),
  );
  await ejecutar("psql", [
    "-X",
    "--single-transaction",
    "--variable",
    "ON_ERROR_STOP=1",
    "--file",
    roles,
    "--command",
    REVOCAR_PRIVILEGIOS_POR_DEFECTO,
    "--file",
    path.join(db, "schema.sql"),
    "--command",
    "SET session_replication_role = replica",
    "--file",
    path.join(db, "data.sql"),
    "--command",
    "SET session_replication_role = DEFAULT",
    "--file",
    path.join(db, "storage_politicas.sql"),
    "--file",
    path.join(db, "historial_schema.sql"),
    "--file",
    path.join(db, "historial_data.sql"),
    "--dbname",
    dbUrl,
  ]);
}

async function restaurarStorage(dbUrl, supabaseUrl, clave, carpeta, objetos) {
  // La base ya trae las filas de storage.objects; subir con upsert completa el
  // contenido y luego se devuelven dueño y fechas originales.
  const original = await consultar(
    dbUrl,
    `select coalesce(json_agg(json_build_object('bucket_id', bucket_id, 'name', name,
       'owner', owner, 'owner_id', owner_id, 'created_at', created_at,
       'updated_at', updated_at, 'user_metadata', user_metadata)), '[]') from storage.objects`,
  );
  const { storage } = createClient(supabaseUrl, clave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  for (const objeto of objetos) {
    const contenido = await readFile(
      path.join(carpeta, "storage", objeto.bucket, ...objeto.ruta.split("/")),
    );
    const { error } = await storage
      .from(objeto.bucket)
      .upload(objeto.ruta, contenido, { contentType: objeto.tipo, upsert: true });
    if (error)
      throw new Error(
        `No se pudo subir ${objeto.bucket}/${objeto.ruta}: ${error.message}`,
      );
  }
  await consultar(
    dbUrl,
    // replica evita que el trigger de Storage reescriba updated_at.
    `set session_replication_role = replica;
     update storage.objects o set owner = x.owner, owner_id = x.owner_id,
       created_at = x.created_at, updated_at = x.updated_at, user_metadata = x.user_metadata
     from json_to_recordset(${literalSeguro(original)}::json) as x(bucket_id text, name text,
       owner uuid, owner_id text, created_at timestamptz, updated_at timestamptz, user_metadata jsonb)
     where o.bucket_id = x.bucket_id and o.name = x.name;`,
  );

  // Verificación: cada archivo se descarga del destino y se compara.
  for (const objeto of objetos) {
    const { data, error } = await storage.from(objeto.bucket).download(objeto.ruta);
    if (error) throw new Error(`Falta ${objeto.bucket}/${objeto.ruta} en el destino`);
    const hash = createHash("sha256")
      .update(Buffer.from(await data.arrayBuffer()))
      .digest("hex");
    if (hash !== objeto.sha256)
      throw new Error(`${objeto.bucket}/${objeto.ruta} difiere en el destino`);
  }
  const filas = Number(await consultar(dbUrl, "select count(*) from storage.objects"));
  if (filas !== objetos.length) {
    throw new Error(
      `storage.objects tiene ${filas} filas y la copia ${objetos.length} archivos`,
    );
  }
  console.log(`Storage restaurado y verificado: ${objetos.length} archivos`);
}

async function principal() {
  const { values } = parseArgs({
    options: { copia: { type: "string" }, confirmar: { type: "string" } },
  });
  if (!values.copia) throw new Error("Indicá la copia con --copia");

  const dbUrl = requerirVariable("GERIATRIA_DB_URL");
  const supabaseUrl = requerirVariable("GERIATRIA_SUPABASE_URL");
  const clave = requerirVariable("GERIATRIA_SECRET_KEY");
  const ref = referenciaProyecto(supabaseUrl);
  if (values.confirmar !== ref) {
    throw new Error(
      `Para restaurar en ${ref}, repetí esa referencia con --confirmar ${ref}`,
    );
  }
  if (!esLocal(dbUrl) && !dbUrl.includes(ref)) {
    throw new Error(
      "GERIATRIA_DB_URL no corresponde al proyecto de GERIATRIA_SUPABASE_URL",
    );
  }

  const tablas = Number(
    await consultar(
      dbUrl,
      "select count(*) from information_schema.tables where table_schema = 'public'",
    ),
  );
  if (tablas > 0) {
    throw new Error(
      `El destino ya tiene ${tablas} tablas en public. Restaurar solo en un proyecto nuevo.`,
    );
  }

  const temporal = await mkdtemp(path.join(os.tmpdir(), "geriatria-restauracion-"));
  try {
    const carpeta = await abrirCopia(path.resolve(values.copia), temporal);
    const manifiesto = JSON.parse(
      await readFile(path.join(carpeta, "manifiesto.json"), "utf8"),
    );
    await verificarIntegridad(carpeta, manifiesto);
    console.log(
      `Restaurando la copia de ${manifiesto.proyecto} del ${manifiesto.creado} en ${ref}`,
    );
    await restaurarBase(dbUrl, path.join(carpeta, "db"), temporal);
    const politicas = Number(
      await consultar(
        dbUrl,
        "select count(*) from pg_policies where schemaname = 'storage'",
      ),
    );
    if (politicas < manifiesto.politicas_storage) {
      throw new Error(
        `Se esperaban ${manifiesto.politicas_storage} políticas de Storage y hay ${politicas}`,
      );
    }
    await restaurarStorage(dbUrl, supabaseUrl, clave, carpeta, manifiesto.storage);
    console.log(
      "Restauración terminada. Completar los pasos manuales de docs/backup-restauracion.md.",
    );
  } finally {
    // La carpeta temporal contiene datos de residentes sin cifrar.
    await rm(temporal, { recursive: true, force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal().catch(error => {
    console.error(`Restauración fallida: ${error.message}`);
    process.exitCode = 1;
  });
}
