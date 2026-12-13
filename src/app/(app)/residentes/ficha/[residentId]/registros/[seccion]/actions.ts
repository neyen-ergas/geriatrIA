"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requerirSesion } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { esIdFamiliar } from "@/lib/familiares";
import {
  BUCKET_DOCUMENTOS,
  MAX_DOCUMENTO_BYTES,
  MENSAJE_FORMATO,
  MENSAJE_TAMANIO,
  extensionDeRuta,
  extensionDocumento,
  rutaDocumentoValida,
} from "@/lib/documentos";
import { obtenerRegistroResidente } from "@/lib/registros-residente-datos";
import {
  camposRegistro,
  CONFIG_REGISTRO,
  errorRegistro,
  esSeccionRegistro,
  rutaRegistros,
  validarRegistro,
  type EstadoRegistro,
} from "@/lib/registros-residente";
import type { Json } from "@/types/database";

export async function guardarRegistro(
  residenteId: string,
  seccion: string,
  registroId: string,
  version: string | null,
  _anterior: EstadoRegistro,
  formData: FormData,
): Promise<EstadoRegistro> {
  await requerirSesion("operational.write");
  const fallo = (mensaje: string): EstadoRegistro => ({
    valores: {},
    errores: {},
    mensaje,
  });
  if (
    !esSeccionRegistro(seccion) ||
    !esIdFamiliar(residenteId) ||
    !esIdFamiliar(registroId)
  ) {
    return fallo("Volvé a abrir el formulario desde la ficha.");
  }
  const estado = validarRegistro(seccion, formData, hoyEnArgentina());
  if (estado.mensaje) return estado;
  const valores: Record<string, Json> = {};
  for (const campo of camposRegistro(seccion)) {
    const texto = estado.valores[campo.nombre];
    valores[campo.nombre] = texto
      ? campo.tipo === "number"
        ? Number(texto)
        : texto
      : null;
  }
  try {
    const cliente = await createClient();
    if (seccion === "documentos") {
      const anterior = version
        ? await obtenerRegistroResidente(residenteId, seccion, registroId)
        : null;
      if (version && (!anterior || !("file_path" in anterior)))
        return { ...estado, mensaje: "El documento no está disponible." };
      const ruta = formData.get("archivo_ruta");
      if (typeof ruta === "string" && ruta) {
        const archivo = await comprobarArchivo(cliente, ruta, residenteId);
        if (!archivo.ok)
          return {
            ...estado,
            errores: { archivo: archivo.error },
            mensaje: "Revisá el archivo seleccionado.",
          };
        valores.file_path = ruta;
      } else {
        valores.file_path =
          anterior && "file_path" in anterior ? anterior.file_path : null;
      }
    }
    const { data, error } = await cliente.rpc("save_resident_record", {
      p_section: CONFIG_REGISTRO[seccion].tabla,
      p_resident_id: residenteId,
      p_id: registroId,
      p_values: valores,
      p_expected_updated_at: version ?? undefined,
    });
    if (error || data !== registroId) return { ...estado, mensaje: errorRegistro(error) };
  } catch (error) {
    return { ...estado, mensaje: errorRegistro(error) };
  }
  revalidatePath(rutaRegistros(residenteId, seccion));
  revalidatePath("/auditoria");
  redirect(`${rutaRegistros(residenteId, seccion)}?guardado=1`);
}

export async function archivarRegistro(
  residenteId: string,
  seccion: string,
  registroId: string,
  version: string,
  _anterior: EstadoRegistro,
  formData: FormData,
): Promise<EstadoRegistro> {
  await requerirSesion("operational.write");
  const valor = formData.get("motivo"),
    motivo = typeof valor === "string" ? valor.trim() : "";
  const estado: EstadoRegistro = { valores: { motivo }, errores: {}, mensaje: null };
  if (
    !esSeccionRegistro(seccion) ||
    !esIdFamiliar(residenteId) ||
    !esIdFamiliar(registroId)
  ) {
    return { ...estado, mensaje: "Volvé a abrir el registro desde la ficha." };
  }
  if (!motivo)
    return {
      ...estado,
      errores: { motivo: "Completá el motivo." },
      mensaje: "Indicá por qué se archiva.",
    };
  try {
    const cliente = await createClient();
    const { data, error } = await cliente.rpc("save_resident_record", {
      p_section: CONFIG_REGISTRO[seccion].tabla,
      p_resident_id: residenteId,
      p_id: registroId,
      p_expected_updated_at: version,
      p_archive_reason: motivo,
    });
    if (error || data !== registroId) return { ...estado, mensaje: errorRegistro(error) };
  } catch (error) {
    return { ...estado, mensaje: errorRegistro(error) };
  }
  revalidatePath(rutaRegistros(residenteId, seccion));
  revalidatePath("/auditoria");
  redirect(`${rutaRegistros(residenteId, seccion)}?estado=archivados&guardado=1`);
}

/**
 * El navegador carga el archivo directo al almacenamiento. Antes de registrarlo
 * se comprueba que esté en la carpeta de quien guarda y de esa persona, que no
 * supere el tamaño y que su contenido coincida con la extensión.
 */
async function comprobarArchivo(
  cliente: Awaited<ReturnType<typeof createClient>>,
  ruta: string,
  residenteId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data: identidad, error: errorIdentidad } = await cliente.auth.getClaims();
  const usuario = identidad?.claims.sub;
  if (errorIdentidad || !usuario) return { ok: false, error: "Volvé a iniciar sesión." };
  if (!rutaDocumentoValida(ruta, usuario, residenteId))
    return { ok: false, error: "Volvé a seleccionar el archivo." };
  const almacen = cliente.storage.from(BUCKET_DOCUMENTOS);
  const { data: archivo, error } = await almacen.download(ruta);
  if (error || !archivo)
    return {
      ok: false,
      error: "No se encontró el archivo cargado. Volvé a seleccionarlo.",
    };
  const extension = extensionDocumento(
    new Uint8Array(await archivo.slice(0, 16).arrayBuffer()),
  );
  const problema =
    archivo.size > MAX_DOCUMENTO_BYTES
      ? MENSAJE_TAMANIO
      : !extension || extension !== extensionDeRuta(ruta)
        ? MENSAJE_FORMATO
        : null;
  if (problema) {
    await almacen.remove([ruta]);
    return { ok: false, error: problema };
  }
  return { ok: true };
}
