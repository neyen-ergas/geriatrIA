import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({ verifyOtp: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: mocks }),
}));
beforeEach(() => vi.resetAllMocks());

it("una invitación válida lleva a elegir la contraseña con bienvenida", async () => {
  mocks.verifyOtp.mockResolvedValue({ data: { user: {} }, error: null });
  const respuesta = await GET(
    new NextRequest(
      "https://residencia.test/auth/confirmar?token_hash=un-uso&type=invite&next=https://ajeno.test",
    ),
  );
  expect(mocks.verifyOtp).toHaveBeenCalledWith({ type: "invite", token_hash: "un-uso" });
  expect(respuesta.headers.get("location")).toBe(
    "https://residencia.test/restablecer?bienvenida=1",
  );
  expect(respuesta.headers.get("cache-control")).toContain("no-store");
  expect(respuesta.headers.get("referrer-policy")).toBe("no-referrer");
});

it.each([
  ["sin token", "type=invite"],
  ["otro tipo", "token_hash=x&type=email_change"],
  ["sin tipo", "token_hash=x"],
])("rechaza %s sin verificar", async (_caso, consulta) => {
  const respuesta = await GET(
    new NextRequest(`https://residencia.test/auth/confirmar?${consulta}`),
  );
  expect(mocks.verifyOtp).not.toHaveBeenCalled();
  expect(respuesta.headers.get("location")).toBe(
    "https://residencia.test/recuperar?error=enlace",
  );
});

it.each(["vencido", "red"])("si falla (%s) permite pedir otro enlace", async fallo => {
  if (fallo === "red") mocks.verifyOtp.mockRejectedValue(new Error("privado"));
  else mocks.verifyOtp.mockResolvedValue({ data: { user: null }, error: {} });
  const respuesta = await GET(
    new NextRequest("https://residencia.test/auth/confirmar?token_hash=x&type=invite"),
  );
  expect(respuesta.headers.get("location")).toBe(
    "https://residencia.test/recuperar?error=enlace",
  );
});
