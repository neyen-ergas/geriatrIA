"use server";

import { redirect } from "next/navigation";
import { esTipoEnlace, esTokenInvitacion } from "@/lib/invitacion-cuenta";
import { createClient } from "@/lib/supabase/server";

/**
 * Paso 1 → 2. El token se verifica acá, en el envío del formulario, y no al
 * abrir el enlace: WhatsApp abre el enlace para armar la vista previa y, si se
 * verificara en ese momento, el enlace de un solo uso llegaría ya gastado.
 * Sirve para la invitación y para el enlace de contraseña nueva.
 */
export async function empezarBienvenida(formData: FormData): Promise<never> {
  const tokenHash = formData.get("token_hash");
  const tipo = formData.get("type");
  if (!esTipoEnlace(tipo) || !esTokenInvitacion(tokenHash)) {
    redirect("/bienvenida/vencido");
  }
  let valido = false;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({
      type: tipo,
      token_hash: tokenHash,
    });
    valido = !error && Boolean(data.user);
  } catch {
    // Sin conexión o enlace ya usado: se explica en la pantalla de enlace vencido.
  }
  if (!valido) redirect("/bienvenida/vencido");
  redirect(
    tipo === "recovery" ? "/bienvenida/contrasena?modo=nueva" : "/bienvenida/contrasena",
  );
}
