import { createBrowserClient, createServerClient } from "@supabase/ssr";
import { expect, it } from "vitest";

it("el SDK conserva el verificador del correo en cookies y crea sesión en el servidor", async () => {
  const almacen = new Map<string, string>();
  const cookies = {
    getAll: () => Array.from(almacen, ([name, value]) => ({ name, value })),
    setAll: (valores: Array<{ name: string; value: string }>) => {
      for (const { name, value } of valores) {
        if (value) almacen.set(name, value);
        else almacen.delete(name);
      }
    },
  };
  const pedidos: Array<{ url: URL; cuerpo: Record<string, string> }> = [];
  const usuario = { id: "usuario-sintetico", email: "cuenta@example.test" };
  const jwt = [
    { alg: "HS256", typ: "JWT" },
    { sub: usuario.id, exp: Math.floor(Date.now() / 1000) + 3600 },
  ]
    .map(parte => Buffer.from(JSON.stringify(parte)).toString("base64url"))
    .join(".");
  const fetchFalso: typeof fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    pedidos.push({ url, cuerpo: JSON.parse(String(init?.body ?? "{}")) });
    if (url.pathname.endsWith("/recover")) return Response.json({});
    if (url.pathname.endsWith("/token")) {
      return Response.json({
        access_token: `${jwt}.c2ludGV0aWNh`,
        refresh_token: "refresh-sintetico",
        expires_in: 3600,
        token_type: "bearer",
        user: usuario,
      });
    }
    if (url.pathname.endsWith("/user")) return Response.json(usuario);
    throw new Error("Solicitud inesperada en el test");
  };
  const opciones = { cookies, global: { fetch: fetchFalso } };
  const navegador = createBrowserClient("https://prueba.supabase.co", "publicable", {
    ...opciones,
    isSingleton: false,
    auth: { autoRefreshToken: false },
  });
  const envio = await navegador.auth.resetPasswordForEmail(usuario.email, {
    redirectTo: "https://residencia.test/auth/recuperar",
  });
  expect(envio.error).toBeNull();
  const correo = pedidos.find(pedido => pedido.url.pathname.endsWith("/recover"))!;
  const retorno = new URL(correo.url.searchParams.get("redirect_to")!);
  expect(retorno.origin + retorno.pathname).toBe(
    "https://residencia.test/auth/recuperar",
  );
  expect(correo.cuerpo.code_challenge).toBeTruthy();
  expect(almacen.size).toBeGreaterThan(0);

  const servidor = createServerClient(
    "https://prueba.supabase.co",
    "publicable",
    opciones,
  );
  const intercambio = await servidor.auth.exchangeCodeForSession("codigo-sintetico");
  expect(intercambio.error).toBeNull();
  expect(intercambio.data.user?.id).toBe(usuario.id);
  const token = pedidos.find(pedido => pedido.url.pathname.endsWith("/token"))!;
  expect(token.cuerpo.auth_code).toBe("codigo-sintetico");
  expect(token.cuerpo.code_verifier).toBeTruthy();

  const otroPedido = createServerClient(
    "https://prueba.supabase.co",
    "publicable",
    opciones,
  );
  const verificado = await otroPedido.auth.getUser();
  expect(verificado.data.user?.id).toBe(usuario.id);

  const sinCookies = createServerClient("https://prueba.supabase.co", "publicable", {
    global: { fetch: fetchFalso },
    cookies: { getAll: () => [], setAll: () => {} },
  });
  const cantidad = pedidos.length;
  const ajeno = await sinCookies.auth.exchangeCodeForSession("codigo-sintetico");
  expect(ajeno.error).not.toBeNull();
  expect(pedidos).toHaveLength(cantidad);
});

/**
 * Un navegador sintético con cookies y un Supabase falso que ya no renueva las
 * sesiones (refresh_token_not_found), como pasó en Safari.
 */
function navegadorSintetico() {
  const almacen = new Map<string, string>();
  const cookies = {
    getAll: () => Array.from(almacen, ([name, value]) => ({ name, value })),
    setAll: (valores: Array<{ name: string; value: string }>) => {
      for (const { name, value } of valores) {
        if (value) almacen.set(name, value);
        else almacen.delete(name);
      }
    },
  };
  const ahora = Math.floor(Date.now() / 1000);
  const usuario = { id: "usuario-sintetico", email: "cuenta@example.test" };
  const vencido = [
    { alg: "HS256", typ: "JWT" },
    { sub: usuario.id, exp: ahora - 60 },
  ]
    .map(parte => Buffer.from(JSON.stringify(parte)).toString("base64url"))
    .join(".");
  const pedidos: URL[] = [];
  const fetchFalso: typeof fetch = async input => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    pedidos.push(url);
    if (url.pathname.endsWith("/recover")) return Response.json({});
    if (url.searchParams.get("grant_type") === "refresh_token") {
      return Response.json(
        {
          code: 400,
          error_code: "refresh_token_not_found",
          msg: "Invalid Refresh Token: Refresh Token Not Found",
        },
        { status: 400 },
      );
    }
    if (url.pathname.endsWith("/token")) {
      // Una sesión ya vencida, como la que quedó de días atrás.
      return Response.json({
        access_token: `${vencido}.c2ludGV0aWNh`,
        refresh_token: "revocado",
        expires_in: -60,
        expires_at: ahora - 60,
        token_type: "bearer",
        user: usuario,
      });
    }
    throw new Error("Solicitud inesperada en el test");
  };
  const opciones = { cookies, global: { fetch: fetchFalso } };
  const navegador = () =>
    createBrowserClient("https://prueba.supabase.co", "publicable", {
      ...opciones,
      isSingleton: false,
      auth: { autoRefreshToken: false },
    });
  const servidor = () =>
    createServerClient("https://prueba.supabase.co", "publicable", opciones);
  return {
    almacen,
    pedidos,
    navegador,
    servidor,
    pedirCorreo: (cliente = navegador()) =>
      cliente.auth.resetPasswordForEmail(usuario.email, {
        redirectTo: "https://residencia.test/auth/recuperar",
      }),
    verificadores: () =>
      Array.from(almacen.keys()).filter(nombre => nombre.endsWith("-code-verifier")),
    sesion: () =>
      Array.from(almacen).filter(([nombre]) => !nombre.endsWith("-code-verifier")),
    renovaciones: () =>
      pedidos.filter(url => url.searchParams.get("grant_type") === "refresh_token")
        .length,
  };
}

/** Cookies de una sesión de días atrás que Supabase ya no renueva. */
async function sesionVieja(): Promise<Array<[string, string]>> {
  const otro = navegadorSintetico();
  expect((await otro.pedirCorreo()).error).toBeNull();
  const { error } = await otro.servidor().auth.exchangeCodeForSession("codigo-viejo");
  expect(error).toBeNull();
  const sesion = otro.sesion();
  expect(sesion.length).toBeGreaterThan(0);
  return sesion;
}

it("renovar una sesión vieja que ya no sirve borra el verificador del pedido", async () => {
  // La causa del error en Safari: el pedido de hoy dejó su verificador y, al
  // abrir el enlace, el middleware renovaba la sesión vieja. Supabase respondía
  // refresh_token_not_found y el SDK borraba la sesión junto con los
  // verificadores. Por eso el middleware ya no renueva en /auth/recuperar.
  const prueba = navegadorSintetico();
  expect((await prueba.pedirCorreo()).error).toBeNull();
  for (const [nombre, valor] of await sesionVieja()) prueba.almacen.set(nombre, valor);
  expect(prueba.verificadores().length).toBeGreaterThan(0);

  await prueba.servidor().auth.getClaims();
  expect(prueba.renovaciones()).toBe(1);
  expect(prueba.verificadores()).toEqual([]);

  // Sin verificador, el intercambio falla sin llegar a Supabase.
  const cantidad = prueba.pedidos.length;
  const intercambio = await prueba
    .servidor()
    .auth.exchangeCodeForSession("codigo-de-hoy");
  expect(intercambio.error).not.toBeNull();
  expect(prueba.pedidos).toHaveLength(cantidad);
});

it("si se espera la limpieza de la sesión vieja, el verificador del pedido queda", async () => {
  // Lo que hace el formulario de /recuperar antes de pedir el correo.
  const prueba = navegadorSintetico();
  for (const [nombre, valor] of await sesionVieja()) prueba.almacen.set(nombre, valor);
  const cliente = prueba.navegador();
  await cliente.auth.getSession();
  expect(prueba.sesion()).toEqual([]);

  expect((await prueba.pedirCorreo(cliente)).error).toBeNull();
  await new Promise(listo => setTimeout(listo, 0));
  expect(prueba.verificadores().length).toBeGreaterThan(0);

  // Sin sesión vieja, el servidor tampoco tiene nada que renovar.
  const renovaciones = prueba.renovaciones();
  await prueba.servidor().auth.getClaims();
  expect(prueba.renovaciones()).toBe(renovaciones);
  expect(prueba.verificadores().length).toBeGreaterThan(0);
});
