"use server";

import { createClient as crearClienteSinSesion } from "@supabase/supabase-js";
import { requerirSesion } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { validarNuevaContrasena } from "@/lib/recuperacion-contrasena";

export type EstadoCambioContrasena = { error?: string; actualizada?: boolean };

/**
 * Cambia la contraseña de la propia cuenta desde Mi cuenta.
 *
 * A diferencia de /restablecer, acá la sesión puede llevar horas abierta en una
 * computadora compartida, así que primero se confirma la contraseña actual. La
 * comprobación usa un cliente aparte que no guarda sesión ni toca las cookies.
 */
export async function cambiarContrasena(
  _estado: EstadoCambioContrasena,
  formData: FormData,
): Promise<EstadoCambioContrasena> {
  await requerirSesion();
  const supabase = await createClient();
  const {
    data: { user },
    error: errorSesion,
  } = await supabase.auth.getUser();
  if (errorSesion || !user?.email) {
    return {
      error: "No se pudo verificar tu sesión. Volvé a ingresar e intentá de nuevo.",
    };
  }

  const actual = formData.get("actual");
  if (typeof actual !== "string" || actual.length === 0) {
    return { error: "Escribí tu contraseña actual." };
  }
  const valores = validarNuevaContrasena(formData);
  if (valores.error) return { error: valores.error };
  if (valores.contrasena === actual) {
    return { error: "Elegí una contraseña diferente de la actual." };
  }

  const verificador = crearClienteSinSesion(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    },
  );
  let comprobacion;
  try {
    comprobacion = await verificador.auth.signInWithPassword({
      email: user.email,
      password: actual,
    });
  } catch {
    return { error: "No se pudo comprobar tu contraseña actual. Intentá nuevamente." };
  }
  if (comprobacion.error) {
    if (comprobacion.error.status === 429) {
      return { error: "Esperá unos momentos antes de volver a intentarlo." };
    }
    return { error: "La contraseña actual no es correcta." };
  }
  if (comprobacion.data.user?.id !== user.id) {
    return { error: "No se pudo comprobar tu contraseña actual. Intentá nuevamente." };
  }
  // La sesión de comprobación no se usa para nada más.
  await verificador.auth.signOut({ scope: "local" }).catch(() => undefined);

  let error;
  try {
    ({ error } = await supabase.auth.updateUser({ password: valores.contrasena }));
  } catch {
    return {
      error:
        "No se pudo confirmar el cambio. Probá salir y entrar con la contraseña nueva antes de repetirlo.",
    };
  }
  if (error) {
    if (error.code === "same_password") {
      return { error: "Elegí una contraseña diferente de la actual." };
    }
    if (error.code === "weak_password") {
      return { error: "Elegí una contraseña más segura y que no uses en otro sitio." };
    }
    if (error.status === 429) {
      return { error: "Esperá unos momentos antes de volver a intentarlo." };
    }
    return { error: "No se pudo cambiar la contraseña. Intentá nuevamente." };
  }
  return { actualizada: true };
}
