// Edge Function de Supabase (Deno). Es la única pieza que usa la clave de
// servicio, y solo para invitar: el CRM sigue sin tenerla (ver docs/cuentas-empleados.md).
//
// 1. Verifica con el JWT de quien llama que tenga el permiso `administration`.
// 2. Crea la invitación con `generateLink`: no manda ningún correo, así que no
//    depende de un SMTP propio. Devuelve el token para que el Administrador
//    comparta el enlace por WhatsApp o como prefiera.
// 3. Asigna el perfil con `set_user_access` usando la sesión del Administrador,
//    así quedan las mismas reglas y la misma auditoría que en la pantalla.
import { createClient } from "npm:@supabase/supabase-js@2";

type Codigo =
  | "invitada"
  | "datos_invalidos"
  | "sin_permiso"
  | "correo_existente"
  | "perfil_pendiente"
  | "fallo";

const ROLES = ["admin", "management", "readonly"];
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function responder(codigo: Codigo, estado: number, tokenHash?: string): Response {
  return new Response(JSON.stringify(tokenHash ? { codigo, tokenHash } : { codigo }), {
    status: estado,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

Deno.serve(async pedido => {
  if (pedido.method !== "POST") return responder("datos_invalidos", 405);
  const autorizacion = pedido.headers.get("Authorization");
  if (!autorizacion) return responder("sin_permiso", 401);

  let correo = "";
  let rol = "";
  try {
    const cuerpo = (await pedido.json()) as { correo?: unknown; rol?: unknown };
    correo = String(cuerpo.correo ?? "")
      .trim()
      .toLowerCase();
    rol = String(cuerpo.rol ?? "");
  } catch {
    return responder("datos_invalidos", 400);
  }
  if (!CORREO.test(correo) || correo.length > 254 || !ROLES.includes(rol)) {
    return responder("datos_invalidos", 400);
  }

  const url = Deno.env.get("SUPABASE_URL")!;
  const sesion = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: autorizacion } },
    auth: { persistSession: false },
  });
  const { data: permitido, error: errorPermiso } = await sesion.rpc("has_permission", {
    p_permission: "administration",
  });
  if (errorPermiso || permitido !== true) return responder("sin_permiso", 403);

  const servicio = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  // Si la persona ya fue invitada y todavía no entró, Auth genera un enlace nuevo
  // para la misma cuenta; si ya tiene contraseña, responde que el correo existe.
  const { data: invitacion, error: errorInvitacion } =
    await servicio.auth.admin.generateLink({ type: "invite", email: correo });
  const tokenHash = invitacion?.properties?.hashed_token;
  if (errorInvitacion || !invitacion?.user || !tokenHash) {
    const existe =
      errorInvitacion?.status === 422 ||
      (errorInvitacion as { code?: string } | null)?.code === "email_exists";
    console.error("invitar-cuenta: no se pudo invitar", errorInvitacion?.code ?? "");
    return responder(existe ? "correo_existente" : "fallo", existe ? 409 : 502);
  }

  const { error: errorPerfil } = await sesion.rpc("set_user_access", {
    p_user_id: invitacion.user.id,
    p_role: rol,
    p_enabled: true,
  });
  if (errorPerfil) {
    console.error("invitar-cuenta: invitación creada sin perfil", errorPerfil.code);
    return responder("perfil_pendiente", 200, tokenHash);
  }
  return responder("invitada", 200, tokenHash);
});
