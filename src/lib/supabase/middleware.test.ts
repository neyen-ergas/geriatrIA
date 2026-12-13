import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { updateSession } from "./middleware";

const mocks = vi.hoisted(() => ({
  createServerClient: vi.fn(),
  getClaims: vi.fn(),
}));
vi.mock("@supabase/ssr", () => ({ createServerClient: mocks.createServerClient }));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getClaims.mockResolvedValue({ data: null, error: null });
  mocks.createServerClient.mockReturnValue({ auth: { getClaims: mocks.getClaims } });
});

it("no toca la sesión al abrir el enlace del correo de recuperación", async () => {
  // Renovar una sesión vieja borraría el verificador PKCE del pedido.
  const respuesta = await updateSession(
    new NextRequest("https://residencia.test/auth/recuperar?code=un-uso"),
  );
  expect(mocks.createServerClient).not.toHaveBeenCalled();
  expect(mocks.getClaims).not.toHaveBeenCalled();
  expect(respuesta.status).toBe(200);
});

it.each(["/", "/residentes", "/restablecer", "/auth/confirmar"])(
  "renueva la sesión en %s",
  async ruta => {
    await updateSession(new NextRequest(`https://residencia.test${ruta}`));
    expect(mocks.getClaims).toHaveBeenCalledOnce();
  },
);
