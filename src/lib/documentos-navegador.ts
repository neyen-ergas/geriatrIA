import { createClient } from "@/lib/supabase/client";
import {
  BUCKET_DOCUMENTOS,
  CONTENIDO_DOCUMENTO,
  MAX_DOCUMENTO_BYTES,
  MENSAJE_FORMATO,
  MENSAJE_TAMANIO,
  extensionDocumento,
} from "@/lib/documentos";

/** Las fotos más grandes que esto se achican antes de cargarlas. */
const ACHICAR_DESDE_BYTES = 1.5 * 1024 * 1024;
const LADO_MAXIMO = 2400;

/**
 * Achica las fotos grandes y pasa a JPEG las HEIC cuando el navegador sabe
 * abrirlas (Safari). Si no puede, devuelve el archivo como vino: la carga sigue
 * funcionando y el servidor acepta HEIC tal cual.
 */
export async function prepararFoto(archivo: File): Promise<File> {
  const tipo = archivo.type.toLowerCase();
  const heic = /hei[cf]/.test(tipo) || /\.hei[cf]$/i.test(archivo.name);
  const imagen = tipo === "image/jpeg" || tipo === "image/png" || heic;
  if (!imagen || (!heic && archivo.size <= ACHICAR_DESDE_BYTES)) return archivo;
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") {
    return archivo;
  }
  try {
    const mapa = await createImageBitmap(archivo);
    const escala = Math.min(1, LADO_MAXIMO / Math.max(mapa.width, mapa.height));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(mapa.width * escala);
    lienzo.height = Math.round(mapa.height * escala);
    lienzo.getContext("2d")?.drawImage(mapa, 0, 0, lienzo.width, lienzo.height);
    mapa.close();
    const blob = await new Promise<Blob | null>(resolver =>
      lienzo.toBlob(resolver, "image/jpeg", 0.85),
    );
    if (!blob || (!heic && blob.size >= archivo.size)) return archivo;
    const nombre = archivo.name.replace(/\.[^.]*$/, "") || "foto";
    return new File([blob], `${nombre}.jpg`, { type: "image/jpeg" });
  } catch {
    return archivo;
  }
}

export type CargaDocumento = { ok: true; ruta: string } | { ok: false; error: string };

/** Carga el archivo a la carpeta propia y devuelve la ruta para registrarlo. */
export async function cargarDocumento(
  residenteId: string,
  original: File,
): Promise<CargaDocumento> {
  const archivo = await prepararFoto(original);
  if (archivo.size > MAX_DOCUMENTO_BYTES) return { ok: false, error: MENSAJE_TAMANIO };
  const extension = extensionDocumento(
    new Uint8Array(await archivo.slice(0, 16).arrayBuffer()),
  );
  if (!extension) return { ok: false, error: MENSAJE_FORMATO };
  try {
    const cliente = createClient();
    const { data } = await cliente.auth.getUser();
    if (!data.user) return { ok: false, error: "Volvé a iniciar sesión." };
    const ruta = `${data.user.id}/${residenteId}/${crypto.randomUUID()}.${extension}`;
    const { error } = await cliente.storage
      .from(BUCKET_DOCUMENTOS)
      .upload(ruta, archivo, {
        upsert: false,
        contentType: CONTENIDO_DOCUMENTO[extension],
      });
    if (error) {
      return {
        ok: false,
        error: "No se pudo cargar el archivo. Revisá la conexión e intentá de nuevo.",
      };
    }
    return { ok: true, ruta };
  } catch {
    return {
      ok: false,
      error: "No se pudo cargar el archivo. Revisá la conexión e intentá de nuevo.",
    };
  }
}
