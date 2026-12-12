// Edge Function de Supabase (Deno). Arma un enlace para que una persona que ya
// tiene cuenta elija una contraseña nueva, sin mandar correo: el Administrador
// se lo pasa por WhatsApp, igual que la invitación (ver docs/invitaciones.md).
//
// 1. Verifica con el JWT de quien llama que tenga el permiso `administration`.
// 2. Busca el correo de la cuenta y crea el enlace con `generateLink` de tipo
//    `recovery`. No cambia la contraseña actual: sigue sirviendo hasta que la
//    persona use el enlace y elija otra.
// 3. Devuelve solo el token; el CRM arma el enlace con el origen de la instalación.
import { createClient } from "npm:@supabase/supabase-js@2";

type Codigo = "creado" | "datos_invalidos" | "sin_permiso" | "sin_cuenta" | "fallo";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

  let usuarioId = "";
  try {
    const cuerpo = (await pedido.json()) as { usuarioId?: unknown };
    usuarioId = String(cuerpo.usuarioId ?? "");
  } catch {
    return responder("datos_invalidos", 400);
  }
  if (!UUID.test(usuarioId)) return responder("datos_invalidos", 400);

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
  const { data: cuenta, error: errorCuenta } =
    await servicio.auth.admin.getUserById(usuarioId);
  const correo = cuenta?.user?.email;
  if (errorCuenta || !correo) return responder("sin_cuenta", 404);

  const { data: enlace, error: errorEnlace } = await servicio.auth.admin.generateLink({
    type: "recovery",
    email: correo,
  });
  const tokenHash = enlace?.properties?.hashed_token;
  if (errorEnlace || !tokenHash) {
    console.error(
      "nueva-contrasena: no se pudo crear el enlace",
      errorEnlace?.code ?? "",
    );
    return responder("fallo", 502);
  }
  console.log("nueva-contrasena: enlace creado", { usuarioId });
  return responder("creado", 200, tokenHash);
});
