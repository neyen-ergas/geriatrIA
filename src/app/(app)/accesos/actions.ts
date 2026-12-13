"use server";

import { mensajeBorradoCuenta } from "@/lib/borrado-mensajes";
import { revalidatePath } from "next/cache";
import { requerirSesion } from "@/lib/auth";
import {
  mensajeInvitacion,
  mensajeNuevaContrasena,
  rutaInvitacion,
  rutaNuevaContrasena,
  validarInvitacion,
} from "@/lib/invitacion-cuenta";
import { esRol } from "@/lib/permisos";
import { createClient } from "@/lib/supabase/server";

export type ResultadoAcceso = { error: string | null; ok: boolean };

export async function guardarAcceso(
  usuarioId: string,
  version: string | null,
  _anterior: ResultadoAcceso,
  datos: FormData,
): Promise<ResultadoAcceso> {
  await requerirSesion("administration");
  const rol = datos.get("rol");
  const habilitado = datos.get("habilitado");
  if (!esRol(rol) || (habilitado !== "si" && habilitado !== "no")) {
    return { error: "Elegí un perfil y el estado del acceso.", ok: false };
  }
  const cliente = await createClient();
  const { error } = await cliente.rpc("set_user_access", {
    p_user_id: usuarioId,
    p_role: rol,
    p_enabled: habilitado === "si",
    ...(version ? { p_expected_updated_at: version } : {}),
  });
  if (error) {
    const CONFLICTO = "40001";
    const RESTRICCION = "23514";
    return {
      ok: false,
      error:
        error.code === CONFLICTO
          ? "Este acceso cambió. Volvé a cargar la página antes de guardar."
          : error.code === RESTRICCION && error.message === "last_admin_required"
            ? "Debe quedar al menos un Administrador habilitado. Asigná otro antes de cambiar este acceso."
            : error.code === RESTRICCION && error.message === "employee_inactive"
              ? "La cuenta está vinculada a un empleado dado de baja y debe permanecer suspendida."
              : "No se pudo guardar el acceso. Revisá tus permisos y volvé a intentar.",
    };
  }
  revalidatePath("/", "layout");
  return { error: null, ok: true };
}

export async function borrarCuenta(
  usuarioId: string,
  version: string | null,
  _anterior: { error: string | null },
  _datos: FormData,
): Promise<{ error: string | null }> {
  await requerirSesion("administration");
  const cliente = await createClient();
  const { error } = await cliente.rpc("delete_user_account", {
    p_user_id: usuarioId,
    // Una cuenta que nunca tuvo perfil no tiene versión: la base espera null.
    p_expected_updated_at: version as string,
  });
  if (error) return { error: mensajeBorradoCuenta(error) };
  revalidatePath("/", "layout");
  return { error: null };
}

export type ResultadoInvitacion = {
  error: string | null;
  enviadaA: string | null;
  enlace: string | null;
};

/**
 * Crea la invitación y devuelve la ruta del enlace para compartir. No manda
 * correo: así funciona aunque la instalación no tenga SMTP propio. La cuenta se crea en la Edge Function
 * `invitar-cuenta`, que es la única pieza con la clave de servicio: el CRM sigue
 * sin usarla. La función vuelve a comprobar que quien invita sea Administrador.
 */
export async function invitarCuenta(
  _anterior: ResultadoInvitacion,
  datos: FormData,
): Promise<ResultadoInvitacion> {
  await requerirSesion("administration");
  const validacion = validarInvitacion(datos);
  if (!validacion.ok) return { error: validacion.error, enviadaA: null, enlace: null };
  const cliente = await createClient();
  const { data, error } = await cliente.functions.invoke("invitar-cuenta", {
    body: validacion.valores,
  });
  if (error) {
    return {
      error: mensajeInvitacion(await codigoDeError(error)),
      enviadaA: null,
      enlace: null,
    };
  }
  const respuesta = data as { codigo?: unknown; tokenHash?: unknown } | null;
  const enlace = rutaInvitacion(respuesta?.tokenHash);
  revalidatePath("/accesos");
  if (!enlace) return { error: mensajeInvitacion("fallo"), enviadaA: null, enlace: null };
  return {
    error:
      respuesta?.codigo === "perfil_pendiente"
        ? mensajeInvitacion("perfil_pendiente")
        : null,
    enviadaA: validacion.valores.correo,
    enlace,
  };
}

export type ResultadoNuevaContrasena = { error: string | null; enlace: string | null };

/**
 * Crea un enlace para que una persona con cuenta elija una contraseña nueva, y
 * devuelve su ruta para mandarla por WhatsApp. No manda correo ni cambia la
 * contraseña actual. Igual que la invitación, la clave de servicio vive solo en
 * la Edge Function `nueva-contrasena`, que vuelve a comprobar el permiso.
 */
export async function crearEnlaceContrasena(
  usuarioId: string,
  _anterior: ResultadoNuevaContrasena,
  _datos: FormData,
): Promise<ResultadoNuevaContrasena> {
  await requerirSesion("administration");
  const cliente = await createClient();
  const { data: accesos, error: errorAccesos } = await cliente.rpc("list_user_access");
  const acceso = errorAccesos ? null : accesos?.find(fila => fila.user_id === usuarioId);
  if (!acceso) return { error: mensajeNuevaContrasena("datos_invalidos"), enlace: null };
  if (!acceso.enabled)
    return { error: mensajeNuevaContrasena("suspendida"), enlace: null };
  const { data, error } = await cliente.functions.invoke("nueva-contrasena", {
    body: { usuarioId },
  });
  if (error) {
    return { error: mensajeNuevaContrasena(await codigoDeError(error)), enlace: null };
  }
  const enlace = rutaNuevaContrasena((data as { tokenHash?: unknown } | null)?.tokenHash);
  if (!enlace) return { error: mensajeNuevaContrasena("fallo"), enlace: null };
  return { error: null, enlace };
}

async function codigoDeError(error: unknown): Promise<unknown> {
  const contexto = (error as { context?: unknown }).context;
  if (!(contexto instanceof Response)) return null;
  try {
    return ((await contexto.json()) as { codigo?: unknown }).codigo;
  } catch {
    return null;
  }
}
