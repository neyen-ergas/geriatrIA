import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";

/**
 * Rutas que no deben tocar la sesión guardada. `/auth/recuperar` recibe el
 * enlace del correo de recuperación: si quien lo abre tenía una sesión vieja
 * que ya no se puede renovar, el SDK la borra y con ella borra también el
 * verificador PKCE del pedido. El intercambio fallaba con «El enlace no es
 * válido» aunque Supabase hubiera aceptado el enlace.
 */
const SIN_RENOVAR = new Set(["/auth/recuperar"]);

/**
 * Renueva la sesión de Supabase y conserva las cookies en la respuesta.
 * La autorización de páginas se realiza en sus layouts del servidor.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (SIN_RENOVAR.has(request.nextUrl.pathname)) return response;

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          response = NextResponse.next({ request });

          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });

          Object.entries(headers).forEach(([name, value]) => {
            response.headers.set(name, value);
          });
        },
      },
    },
  );

  // getClaims valida la firma del JWT. getSession no es suficiente para
  // decisiones de autorización porque confía en el contenido de la cookie.
  await supabase.auth.getClaims();

  return response;
}
