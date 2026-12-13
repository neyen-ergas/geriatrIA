import { NextResponse, type NextRequest } from "next/server";
import { rutaInvitacion, rutaNuevaContrasena } from "@/lib/invitacion-cuenta";

/**
 * Destino de los enlaces de los correos de invitación y de recuperación
 * (plantillas en `supabase/templates`). No verifica el token acá: un GET lo
 * puede abrir la vista previa de WhatsApp o el antivirus del correo y gastaría
 * el enlace de un solo uso. Se pasa a la bienvenida, que verifica recién cuando
 * la persona toca «Empezar». Como usa `token_hash` y no PKCE, el enlace sirve
 * en cualquier navegador o dispositivo.
 */
export function GET(request: NextRequest): NextResponse {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const tipo = request.nextUrl.searchParams.get("type");
  const bienvenida =
    tipo === "invite"
      ? rutaInvitacion(tokenHash)
      : tipo === "recovery"
        ? rutaNuevaContrasena(tokenHash)
        : null;
  const destino = bienvenida ?? "/bienvenida/vencido";
  const respuesta = NextResponse.redirect(new URL(destino, request.url));
  respuesta.headers.set("Cache-Control", "private, no-store");
  respuesta.headers.set("Referrer-Policy", "no-referrer");
  return respuesta;
}
