import { esRol, type Rol } from "@/lib/permisos";

export type DatosInvitacion = { correo: string; rol: Rol };

/**
 * Códigos que devuelve la Edge Function `invitar-cuenta`. El contrato está
 * duplicado en `supabase/functions/invitar-cuenta/index.ts`: si se agrega uno,
 * hay que agregarlo en los dos lados.
 */
export type CodigoInvitacion =
  "datos_invalidos" | "sin_permiso" | "correo_existente" | "perfil_pendiente" | "fallo";

// Alcanza para frenar errores de tipeo; la validación definitiva la hace Supabase.
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validarInvitacion(
  datos: FormData,
): { ok: true; valores: DatosInvitacion } | { ok: false; error: string } {
  const correo = String(datos.get("correo") ?? "")
    .trim()
    .toLowerCase();
  const rol = datos.get("rol");
  if (!CORREO.test(correo) || correo.length > 254) {
    return {
      ok: false,
      error: "Escribí un correo válido, por ejemplo nombre@gmail.com.",
    };
  }
  if (!esRol(rol)) return { ok: false, error: "Elegí qué perfil va a tener la persona." };
  return { ok: true, valores: { correo, rol } };
}

const MENSAJES: Record<CodigoInvitacion, string> = {
  datos_invalidos: "Revisá el correo y el perfil elegidos.",
  sin_permiso: "Solo un Administrador puede invitar personas.",
  correo_existente:
    "Ese correo ya tiene una cuenta. Buscala en la lista de abajo para cambiar su perfil o habilitarla.",
  perfil_pendiente:
    "Creamos la invitación, pero no se pudo guardar el perfil. Asignáselo en la lista de abajo.",
  fallo: "No se pudo crear la invitación. Esperá unos minutos y volvé a intentar.",
};

export function mensajeInvitacion(codigo: unknown): string {
  return typeof codigo === "string" && Object.hasOwn(MENSAJES, codigo)
    ? MENSAJES[codigo as CodigoInvitacion]
    : MENSAJES.fallo;
}

/** Los tokens de invitación de Supabase son hexadecimales. */
export function esTokenInvitacion(tokenHash: unknown): tokenHash is string {
  return typeof tokenHash === "string" && /^[0-9a-f]{20,128}$/i.test(tokenHash);
}

/**
 * Ruta del enlace de invitación. La arma el CRM con el token que devuelve la
 * función; la pantalla le agrega el origen de la instalación. El enlace abre la
 * bienvenida, que verifica el token recién cuando la persona toca «Empezar»:
 * así la vista previa que arma WhatsApp no gasta un enlace de un solo uso.
 */
export function rutaInvitacion(tokenHash: unknown): string | null {
  if (!esTokenInvitacion(tokenHash)) return null;
  return `/bienvenida?token_hash=${tokenHash}&type=invite`;
}
