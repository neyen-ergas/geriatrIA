import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  borrarCuenta,
  crearEnlaceContrasena,
  guardarAcceso,
  invitarCuenta,
} from "./actions";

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
      enlace: `/bienvenida?token_hash=${TOKEN}&type=invite`,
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

describe("crearEnlaceContrasena", () => {
  const INICIAL_ENLACE = { error: null, enlace: null };
  const TOKEN = "b".repeat(56);
  const ID = "6f1c2a3b-4d5e-4f60-8a9b-0c1d2e3f4a5b";
  const invocar = vi.fn();
  const accesos = vi.fn();
  const crear = () => crearEnlaceContrasena(ID, INICIAL_ENLACE, new FormData());
  beforeEach(() => {
    invocar.mockReset();
    accesos.mockReset();
    mocks.cliente.mockResolvedValue({ rpc: accesos, functions: { invoke: invocar } });
    accesos.mockResolvedValue({ data: [{ user_id: ID, enabled: true }], error: null });
    invocar.mockResolvedValue({
      data: { codigo: "creado", tokenHash: TOKEN },
      error: null,
    });
  });

  it("exige administración antes de crear el enlace", async () => {
    mocks.sesion.mockRejectedValue(new Error("DENEGADO"));
    await expect(crear()).rejects.toThrow("DENEGADO");
    expect(mocks.sesion).toHaveBeenCalledWith("administration");
    expect(invocar).not.toHaveBeenCalled();
  });

  it("devuelve la ruta de contraseña nueva para mandar por WhatsApp", async () => {
    expect(await crear()).toEqual({
      error: null,
      enlace: `/bienvenida?token_hash=${TOKEN}&type=recovery`,
    });
    expect(accesos).toHaveBeenCalledWith("list_user_access");
    expect(invocar).toHaveBeenCalledWith("nueva-contrasena", { body: { usuarioId: ID } });
  });

  it("no crea enlaces para una cuenta suspendida", async () => {
    accesos.mockResolvedValue({ data: [{ user_id: ID, enabled: false }], error: null });
    const resultado = await crear();
    expect(resultado.error).toContain("suspendida");
    expect(invocar).not.toHaveBeenCalled();
  });

  it("no crea enlaces para una cuenta que no está en la lista", async () => {
    accesos.mockResolvedValue({ data: [], error: null });
    const resultado = await crear();
    expect(resultado.enlace).toBeNull();
    expect(invocar).not.toHaveBeenCalled();
  });

  it("traduce el código de la función sin mostrar detalles internos", async () => {
    invocar.mockResolvedValue({
      data: null,
      error: {
        context: new Response(JSON.stringify({ codigo: "sin_permiso" }), { status: 403 }),
      },
    });
    expect((await crear()).error).toContain("Solo un Administrador");
    invocar.mockResolvedValue({ data: null, error: new Error("DATO PRIVADO") });
    const resultado = await crear();
    expect(resultado.error).toContain("No se pudo crear el enlace");
    expect(resultado.error).not.toContain("DATO PRIVADO");
  });

  it("no arma un enlace con un token que no sea de Supabase", async () => {
    invocar.mockResolvedValue({
      data: { codigo: "creado", tokenHash: "x&y" },
      error: null,
    });
    expect(await crear()).toEqual({
      error: expect.stringContaining("No se pudo crear el enlace"),
      enlace: null,
    });
  });
});

describe("borrar una cuenta para siempre", () => {
  it("exige administración y no llama a la base sin permiso", async () => {
    mocks.sesion.mockRejectedValue(new Error("DENEGADO"));
    await expect(
      borrarCuenta("cuenta", "v1", { error: null }, new FormData()),
    ).rejects.toThrow("DENEGADO");
    expect(mocks.sesion).toHaveBeenCalledWith("administration");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("borra con la versión que vio la persona y refresca la navegación", async () => {
    const version = "2026-12-13T12:00:00.123456Z";
    expect(
      await borrarCuenta("cuenta", version, { error: null }, new FormData()),
    ).toEqual({
      error: null,
    });
    expect(mocks.rpc).toHaveBeenCalledWith("delete_user_account", {
      p_user_id: "cuenta",
      p_expected_updated_at: version,
    });
    expect(mocks.revalidar).toHaveBeenCalledWith("/", "layout");
  });

  it("explica por qué no se borra una cuenta con datos cargados", async () => {
    mocks.rpc.mockResolvedValue({
      error: { code: "23503", message: "account_has_history" },
    });
    const resultado = await borrarCuenta("cuenta", null, { error: null }, new FormData());
    expect(resultado.error).toContain("ya cargó datos");
    expect(mocks.revalidar).not.toHaveBeenCalled();
  });
});
