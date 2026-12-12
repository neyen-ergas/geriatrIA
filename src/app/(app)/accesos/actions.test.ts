import { beforeEach, describe, expect, it, vi } from "vitest";
import { guardarAcceso, invitarCuenta } from "./actions";

const mocks = vi.hoisted(() => ({
  sesion: vi.fn(),
  cliente: vi.fn(),
  rpc: vi.fn(),
  revalidar: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ requerirSesion: mocks.sesion }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.cliente }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidar }));
const INICIAL = { ok: false, error: null };
beforeEach(() => {
  vi.resetAllMocks();
  mocks.cliente.mockResolvedValue({ rpc: mocks.rpc });
  mocks.rpc.mockResolvedValue({ error: null });
});
it("exige administración antes de procesar el formulario", async () => {
  mocks.sesion.mockRejectedValue(new Error("DENEGADO"));
  await expect(guardarAcceso("cuenta", null, INICIAL, new FormData())).rejects.toThrow(
    "DENEGADO",
  );
  expect(mocks.sesion).toHaveBeenCalledWith("administration");
  expect(mocks.cliente).not.toHaveBeenCalled();
});
it("conserva versión exacta, valida perfil y actualiza la navegación", async () => {
  const datos = new FormData();
  datos.set("rol", "management");
  datos.set("habilitado", "si");
  const version = "2026-09-13T12:00:00.123456Z";
  expect((await guardarAcceso("cuenta", version, INICIAL, datos)).ok).toBe(true);
  expect(mocks.rpc).toHaveBeenCalledWith("set_user_access", {
    p_user_id: "cuenta",
    p_role: "management",
    p_enabled: true,
    p_expected_updated_at: version,
  });
  expect(mocks.revalidar).toHaveBeenCalledWith("/", "layout");
  datos.set("rol", "inventado");
  expect((await guardarAcceso("cuenta", version, INICIAL, datos)).ok).toBe(false);
  expect(mocks.rpc).toHaveBeenCalledTimes(1);
});
it.each([
  ["40001", "access_changed", "Volvé a cargar"],
  ["23514", "last_admin_required", "al menos un Administrador"],
  ["23514", "employee_inactive", "debe permanecer suspendida"],
  ["42501", "DATO PRIVADO", "Revisá tus permisos"],
])("traduce el rechazo %s sin reintentar", async (code, message, esperado) => {
  mocks.rpc.mockResolvedValue({ error: { code, message } });
  const datos = new FormData();
  datos.set("rol", "readonly");
  datos.set("habilitado", "no");
  const resultado = await guardarAcceso("cuenta", null, INICIAL, datos);
  expect(resultado.error).toContain(esperado);
  expect(resultado.error).not.toContain("DATO PRIVADO");
  expect(mocks.rpc).toHaveBeenCalledTimes(1);
  expect(mocks.revalidar).not.toHaveBeenCalled();
});

describe("invitarCuenta", () => {
  const INICIAL_INVITACION = { error: null, enviadaA: null, enlace: null };
  const TOKEN = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  const invocar = vi.fn();
  function datos(correo = "Ana@Ejemplo.com", rol = "readonly") {
    const formulario = new FormData();
    formulario.set("correo", correo);
    formulario.set("rol", rol);
    return formulario;
  }
  beforeEach(() => {
    invocar.mockReset();
    mocks.cliente.mockResolvedValue({ functions: { invoke: invocar } });
    invocar.mockResolvedValue({
      data: { codigo: "invitada", tokenHash: TOKEN },
      error: null,
    });
  });

  it("exige administración antes de llamar a la función", async () => {
    mocks.sesion.mockRejectedValue(new Error("DENEGADO"));
    await expect(invitarCuenta(INICIAL_INVITACION, datos())).rejects.toThrow("DENEGADO");
    expect(mocks.sesion).toHaveBeenCalledWith("administration");
    expect(invocar).not.toHaveBeenCalled();
  });

  it("valida antes de invitar", async () => {
    const resultado = await invitarCuenta(INICIAL_INVITACION, datos("ana"));
    expect(resultado.error).toContain("correo válido");
    expect(invocar).not.toHaveBeenCalled();
  });

  it("invita con el correo normalizado y devuelve el enlace para compartir", async () => {
    const resultado = await invitarCuenta(INICIAL_INVITACION, datos());
    expect(invocar).toHaveBeenCalledWith("invitar-cuenta", {
      body: { correo: "ana@ejemplo.com", rol: "readonly" },
    });
    expect(resultado).toEqual({
      error: null,
      enviadaA: "ana@ejemplo.com",
      enlace: `/auth/confirmar?token_hash=${TOKEN}&type=invite`,
    });
    expect(mocks.revalidar).toHaveBeenCalledWith("/accesos");
  });

  it("no arma un enlace con un token que no sea de Supabase", async () => {
    invocar.mockResolvedValue({
      data: { codigo: "invitada", tokenHash: "x&type=recovery" },
      error: null,
    });
    const resultado = await invitarCuenta(INICIAL_INVITACION, datos());
    expect(resultado.enlace).toBeNull();
    expect(resultado.error).toContain("No se pudo crear la invitación");
  });

  it("traduce el código que devuelve la función", async () => {
    invocar.mockResolvedValue({
      data: null,
      error: {
        context: new Response(JSON.stringify({ codigo: "correo_existente" }), {
          status: 409,
        }),
      },
    });
    const resultado = await invitarCuenta(INICIAL_INVITACION, datos());
    expect(resultado.error).toContain("ya tiene una cuenta");
    expect(mocks.revalidar).not.toHaveBeenCalled();
  });

  it("no muestra detalles internos si la función falla sin código", async () => {
    invocar.mockResolvedValue({ data: null, error: new Error("DATO PRIVADO") });
    const resultado = await invitarCuenta(INICIAL_INVITACION, datos());
    expect(resultado.error).toContain("No se pudo crear la invitación");
    expect(resultado.error).not.toContain("DATO PRIVADO");
  });

  it("avisa si la invitación salió pero falta el perfil", async () => {
    invocar.mockResolvedValue({
      data: { codigo: "perfil_pendiente", tokenHash: TOKEN },
      error: null,
    });
    const resultado = await invitarCuenta(INICIAL_INVITACION, datos());
    expect(resultado.error).toContain("Asignáselo");
    expect(resultado.enlace).toContain(TOKEN);
    expect(mocks.revalidar).toHaveBeenCalledWith("/accesos");
  });
});
