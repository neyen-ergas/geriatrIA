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

/**
 * Los tokens de los enlaces de Supabase son hexadecimales. Los del correo de
 * recuperación pedido desde `/recuperar` llevan además el prefijo `pkce_`,
 * porque el pedido usa PKCE; `verifyOtp` los acepta igual con ese prefijo.
 */
export function esTokenInvitacion(tokenHash: unknown): tokenHash is string {
  return typeof tokenHash === "string" && /^(pkce_)?[0-9a-f]{20,128}$/i.test(tokenHash);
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

/**
 * Los dos enlaces que se mandan por WhatsApp: el de invitación (`invite`) y el
 * de contraseña nueva para quien ya tiene cuenta (`recovery`). Los dos pasan por
 * la misma bienvenida, que cambia los textos según el tipo.
 */
export type TipoEnlace = "invite" | "recovery";

export function esTipoEnlace(tipo: unknown): tipo is TipoEnlace {
  return tipo === "invite" || tipo === "recovery";
}

/** Ruta del enlace de contraseña nueva. Igual que la invitación, no se gasta al abrirla. */
export function rutaNuevaContrasena(tokenHash: unknown): string | null {
  if (!esTokenInvitacion(tokenHash)) return null;
  return `/bienvenida?token_hash=${tokenHash}&type=recovery`;
}

/**
 * Códigos que devuelve la Edge Function `nueva-contrasena`. El contrato está
 * duplicado en `supabase/functions/nueva-contrasena/index.ts`.
 */
export type CodigoNuevaContrasena =
  "datos_invalidos" | "sin_permiso" | "sin_cuenta" | "suspendida" | "fallo";

const MENSAJES_NUEVA_CONTRASENA: Record<CodigoNuevaContrasena, string> = {
  datos_invalidos: "No encontramos esa cuenta. Volvé a cargar la página.",
  sin_permiso: "Solo un Administrador puede crear este enlace.",
  sin_cuenta: "Esa cuenta no tiene correo. No se puede crear el enlace.",
  suspendida:
    "Esta cuenta está suspendida. Primero habilitá el acceso y después creá el enlace.",
  fallo: "No se pudo crear el enlace. Esperá unos minutos y volvé a intentar.",
};

export function mensajeNuevaContrasena(codigo: unknown): string {
  return typeof codigo === "string" && Object.hasOwn(MENSAJES_NUEVA_CONTRASENA, codigo)
    ? MENSAJES_NUEVA_CONTRASENA[codigo as CodigoNuevaContrasena]
    : MENSAJES_NUEVA_CONTRASENA.fallo;
}
