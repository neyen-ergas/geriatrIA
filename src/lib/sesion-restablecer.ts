/**
 * /restablecer cambia la contraseña sin pedir la actual. Eso tiene sentido solo
 * si la sesión nació de un enlace de recuperación o de una invitación: si se
 * abrió con contraseña, cualquiera frente a una computadora con la sesión
 * abierta podría quedarse con la cuenta. Para ese caso está Mi cuenta, que
 * confirma la contraseña actual.
 *
 * Supabase anota en el JWT (`amr`) cómo se abrió la sesión. Se rechaza solo
 * cuando todos los métodos son contraseña, así un cambio de nombre del método
 * de recuperación (`recovery`, `invite`, `otp`) no deja a nadie afuera.
 */
export function sesionPermiteRestablecer(claims: unknown): boolean {
  if (typeof claims !== "object" || claims === null) return false;
  const amr = (claims as { amr?: unknown }).amr;
  if (!Array.isArray(amr) || amr.length === 0) return true;
  return amr.some(entrada => metodo(entrada) !== "password");
}

function metodo(entrada: unknown): unknown {
  return typeof entrada === "object" && entrada !== null
    ? (entrada as { method?: unknown }).method
    : entrada;
}
