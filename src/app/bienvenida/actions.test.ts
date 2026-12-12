import { beforeEach, expect, it, vi } from "vitest";
import { empezarBienvenida } from "./actions";

const mocks = vi.hoisted(() => ({ verifyOtp: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: mocks }),
}));
vi.mock("next/navigation", () => ({
  redirect: (ruta: string) => {
    throw new Error(ruta);
  },
}));

const TOKEN = "ab12".repeat(14);

function formulario(tokenHash: string, tipo = "invite") {
  const datos = new FormData();
  datos.set("token_hash", tokenHash);
  datos.set("type", tipo);
  return datos;
}

beforeEach(() => vi.resetAllMocks());

it("verifica la invitación al tocar Empezar y pasa a elegir la contraseña", async () => {
  mocks.verifyOtp.mockResolvedValue({ data: { user: { id: "cuenta" } }, error: null });
  await expect(empezarBienvenida(formulario(TOKEN))).rejects.toThrow(
    "/bienvenida/contrasena",
  );
  expect(mocks.verifyOtp).toHaveBeenCalledWith({ type: "invite", token_hash: TOKEN });
});

it("el enlace de contraseña nueva verifica como recuperación y sigue en modo nueva", async () => {
  mocks.verifyOtp.mockResolvedValue({ data: { user: { id: "cuenta" } }, error: null });
  await expect(empezarBienvenida(formulario(TOKEN, "recovery"))).rejects.toThrow(
    "/bienvenida/contrasena?modo=nueva",
  );
  expect(mocks.verifyOtp).toHaveBeenCalledWith({ type: "recovery", token_hash: TOKEN });
});

it.each([
  ["otro tipo", formulario(TOKEN, "magiclink")],
  ["token que no es de Supabase", formulario("x&type=recovery")],
  ["sin datos", new FormData()],
])("con %s no verifica y explica que el enlace no sirve", async (_caso, datos) => {
  await expect(empezarBienvenida(datos)).rejects.toThrow("/bienvenida/vencido");
  expect(mocks.verifyOtp).not.toHaveBeenCalled();
});

it.each(["vencido", "red"])("si la verificación falla (%s) lo explica", async fallo => {
  if (fallo === "red") mocks.verifyOtp.mockRejectedValue(new Error("privado"));
  else mocks.verifyOtp.mockResolvedValue({ data: { user: null }, error: {} });
  await expect(empezarBienvenida(formulario(TOKEN))).rejects.toThrow(
    "/bienvenida/vencido",
  );
});
