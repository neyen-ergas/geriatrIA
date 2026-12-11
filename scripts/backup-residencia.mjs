// Copia de seguridad completa de la instalación de una residencia.
// Procedimiento y motivos: docs/backup-restauracion.md.
//
// Uso:
//   node --env-file=.env.backup.local scripts/backup-residencia.mjs --destino <carpeta>
//
// Variables:
//   GERIATRIA_DB_URL        cadena de conexión de Postgres (Session pooler), con contraseña.
//   GERIATRIA_SUPABASE_URL  URL del proyecto, https://<ref>.supabase.co.
//   GERIATRIA_SECRET_KEY    clave secreta (sb_secret_...) o service_role del proyecto.
//   GERIATRIA_BACKUP_CLAVE_ARCHIVO  opcional: archivo con la frase de cifrado, para
//                           correr sin preguntar (tarea programada).
//
// Resultado: <destino>/geriatria-<ref>-<fecha>.tar.gz.gpg, cifrado con AES-256.
// `--sin-cifrar` deja la carpeta sin cifrar y solo se admite contra una base local.

import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { chmod, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";

const require = createRequire(import.meta.url);
export const FORMATO = 1;

// Tablas de Storage que la guía oficial excluye del volcado de datos.
const TABLAS_EXCLUIDAS = ["storage.buckets_vectors", "storage.vector_indexes"];

export function esLocal(url) {
  const host = new URL(url).hostname;
  return host === "127.0.0.1" || host === "localhost" || host === "::1";
}

export function referenciaProyecto(supabaseUrl) {
  const host = new URL(supabaseUrl).hostname;
  if (esLocal(supabaseUrl)) return "local";
  const [ref] = host.split(".");
  if (!/^[a-z0-9]{10,40}$/.test(ref)) {
    throw new Error(`No se reconoce la referencia del proyecto en ${host}`);
  }
  return ref;
}

// Las políticas de Storage viven en el esquema `storage`, que el volcado
// normal omite. Se extraen del volcado de ese esquema para recrearlas.
export function extraerPoliticas(sql) {
  const politicas = [];
  let actual = null;
  for (const linea of sql.split("\n")) {
    if (actual === null && linea.startsWith("CREATE POLICY ")) actual = [];
    if (actual === null) continue;
    actual.push(linea);
    if (linea.trimEnd().endsWith(";")) {
      politicas.push(actual.join("\n"));
      actual = null;
    }
  }
  if (actual !== null) throw new Error("Política de Storage incompleta en el volcado");
  return politicas;
}

export function ejecutar(comando, argumentos, opciones = {}) {
  return new Promise((resolve, reject) => {
    const hijo = spawn(comando, argumentos, { stdio: "inherit", ...opciones });
    hijo.on("error", reject);
    hijo.on("close", codigo =>
      codigo === 0
        ? resolve()
        : reject(new Error(`${path.basename(comando)} terminó con código ${codigo}`)),
    );
  });
}

export function supabaseCli(argumentos) {
  const paquete = path.dirname(require.resolve("supabase/package.json"));
  return ejecutar(process.execPath, [
    path.join(paquete, "dist/supabase.js"),
    ...argumentos,
  ]);
}

export async function sha256(archivo) {
  const hash = createHash("sha256");
  for await (const parte of createReadStream(archivo)) hash.update(parte);
  return hash.digest("hex");
}

export function requerirVariable(nombre) {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta la variable ${nombre}`);
  return valor;
}

async function listarObjetos(storage, bucket, prefijo = "") {
  const objetos = [];
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await storage.from(bucket).list(prefijo, {
      limit: 1000,
      offset: desde,
      sortBy: { column: "name", order: "asc" },
    });
    if (error)
      throw new Error(`No se pudo listar ${bucket}/${prefijo}: ${error.message}`);
    for (const item of data) {
      const ruta = prefijo ? `${prefijo}/${item.name}` : item.name;
      // Storage devuelve las carpetas sin id.
      if (item.id === null) objetos.push(...(await listarObjetos(storage, bucket, ruta)));
      else objetos.push(ruta);
    }
    if (data.length < 1000) return objetos;
  }
}

async function copiarStorage(supabaseUrl, clave, carpeta) {
  const { storage } = createClient(supabaseUrl, clave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: buckets, error } = await storage.listBuckets();
  if (error) throw new Error(`No se pudieron listar los buckets: ${error.message}`);

  const archivos = [];
  for (const bucket of buckets) {
    const rutas = await listarObjetos(storage, bucket.id);
    console.log(`Storage ${bucket.id}: ${rutas.length} archivos`);
    for (const ruta of rutas) {
      const { data, error: errorDescarga } = await storage.from(bucket.id).download(ruta);
      if (errorDescarga) throw new Error(`No se pudo descargar ${bucket.id}/${ruta}`);
      const contenido = Buffer.from(await data.arrayBuffer());
      const destino = path.join(carpeta, "storage", bucket.id, ...ruta.split("/"));
      await mkdir(path.dirname(destino), { recursive: true });
      await writeFile(destino, contenido);
      archivos.push({
        bucket: bucket.id,
        ruta,
        bytes: contenido.length,
        tipo: data.type || "application/octet-stream",
        sha256: createHash("sha256").update(contenido).digest("hex"),
      });
    }
  }
  return archivos;
}

async function cifrar(carpeta, salida) {
  const tarSalida = `${carpeta}.tar.gz`;
  await ejecutar("tar", [
    "-czf",
    tarSalida,
    "-C",
    path.dirname(carpeta),
    path.basename(carpeta),
  ]);
  const argumentosGpg = ["--symmetric", "--cipher-algo", "AES256", "--output", salida];
  const claveArchivo = process.env.GERIATRIA_BACKUP_CLAVE_ARCHIVO;
  if (claveArchivo) {
    argumentosGpg.unshift(
      "--batch",
      "--pinentry-mode",
      "loopback",
      "--passphrase-file",
      claveArchivo,
    );
  }
  try {
    await ejecutar("gpg", [...argumentosGpg, tarSalida]);
  } finally {
    await rm(tarSalida, { force: true });
  }
}

async function principal() {
  const { values } = parseArgs({
    options: {
      destino: { type: "string" },
      "sin-cifrar": { type: "boolean", default: false },
    },
  });
  if (!values.destino) throw new Error("Indicá la carpeta con --destino");

  const dbUrl = requerirVariable("GERIATRIA_DB_URL");
  const supabaseUrl = requerirVariable("GERIATRIA_SUPABASE_URL");
  const clave = requerirVariable("GERIATRIA_SECRET_KEY");
  const sinCifrar = values["sin-cifrar"];
  if (sinCifrar && !(esLocal(dbUrl) && esLocal(supabaseUrl))) {
    throw new Error("--sin-cifrar solo se admite contra una instalación local de prueba");
  }

  const ref = referenciaProyecto(supabaseUrl);
  const fecha = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+$/, "Z");
  const nombre = `geriatria-${ref}-${fecha}`;
  const destino = path.resolve(values.destino);
  await mkdir(destino, { recursive: true, mode: 0o700 });
  const carpeta = path.join(destino, nombre);
  await mkdir(carpeta, { mode: 0o700 });
  await chmod(carpeta, 0o700);

  try {
    const db = path.join(carpeta, "db");
    await mkdir(db);
    const volcar = (archivo, ...extra) =>
      supabaseCli([
        "db",
        "dump",
        "--db-url",
        dbUrl,
        "-f",
        path.join(db, archivo),
        ...extra,
      ]);
    await volcar("roles.sql", "--role-only");
    await volcar("schema.sql");
    await volcar(
      "data.sql",
      "--use-copy",
      "--data-only",
      ...TABLAS_EXCLUIDAS.flatMap(t => ["-x", t]),
    );
    await volcar("historial_schema.sql", "--schema", "supabase_migrations");
    await volcar(
      "historial_data.sql",
      "--use-copy",
      "--data-only",
      "--schema",
      "supabase_migrations",
    );
    await volcar("storage_schema.sql", "--schema", "storage");

    const politicas = extraerPoliticas(
      await readFile(path.join(db, "storage_schema.sql"), "utf8"),
    );
    await writeFile(
      path.join(db, "storage_politicas.sql"),
      politicas.join("\n\n") + "\n",
    );
    await rm(path.join(db, "storage_schema.sql"));
    console.log(`Políticas de Storage: ${politicas.length}`);

    const objetos = await copiarStorage(supabaseUrl, clave, carpeta);
    const sql = {};
    for (const archivo of [
      "roles.sql",
      "schema.sql",
      "data.sql",
      "historial_schema.sql",
      "historial_data.sql",
      "storage_politicas.sql",
    ]) {
      const ruta = path.join(db, archivo);
      sql[archivo] = { bytes: (await stat(ruta)).size, sha256: await sha256(ruta) };
    }
    const manifiesto = {
      formato: FORMATO,
      proyecto: ref,
      creado: new Date().toISOString(),
      sql,
      politicas_storage: politicas.length,
      storage: objetos,
    };
    await writeFile(
      path.join(carpeta, "manifiesto.json"),
      JSON.stringify(manifiesto, null, 2) + "\n",
    );

    if (sinCifrar) {
      console.log(`Copia sin cifrar en ${carpeta}`);
      return;
    }
    const salida = `${carpeta}.tar.gz.gpg`;
    await cifrar(carpeta, salida);
    await chmod(salida, 0o600);
    await rm(carpeta, { recursive: true, force: true });
    console.log(`Copia cifrada: ${salida}`);
    console.log(`SHA-256: ${await sha256(salida)}`);
  } catch (error) {
    // Una copia incompleta no debe confundirse con una válida.
    await rm(carpeta, { recursive: true, force: true });
    throw error;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal().catch(error => {
    console.error(`Backup fallido: ${error.message}`);
    process.exitCode = 1;
  });
}
