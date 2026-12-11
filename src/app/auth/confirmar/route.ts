import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Las invitaciones que manda un Administrador no admiten PKCE, así que el correo
// trae un token_hash que se verifica acá. Solo se aceptan invitaciones.
const TIPOS: readonly EmailOtpType[] = ["invite"];

export async function GET(request: NextRequest): Promise<NextResponse> {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const tipo = request.nextUrl.searchParams.get("type");
  let destino = "/recuperar?error=enlace";
  if (tokenHash && TIPOS.includes(tipo as EmailOtpType)) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.auth.verifyOtp({
        type: tipo as EmailOtpType,
        token_hash: tokenHash,
      });
      if (!error && data.user) destino = "/restablecer?bienvenida=1";
    } catch {
      // Un enlace vencido o ya usado lleva a pedir uno nuevo por recuperación.
    }
  }
  const respuesta = NextResponse.redirect(new URL(destino, request.url));
  respuesta.headers.set("Cache-Control", "private, no-store");
  respuesta.headers.set("Referrer-Policy", "no-referrer");
  return respuesta;
}
