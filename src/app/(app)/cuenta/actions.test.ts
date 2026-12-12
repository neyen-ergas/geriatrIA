import { beforeEach, expect, it, vi } from "vitest";
import { cambiarContrasena } from "./actions";

const mocks = vi.hoisted(() => ({
  requerirSesion: vi.fn(),
  getUser: vi.fn(),
  updateUser: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  crearVerificador: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ requerirSesion: mocks.requerirSesion }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: mocks.getUser, updateUser: mocks.updateUser },
  }),
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.crearVerificador }));

function formulario(
  actual = "clave-actual-sintetica",
  contrasena = "clave-nueva-sintetica",
  confirmacion = contrasena,
) {
  const datos = new FormData();
  datos.set("actual", actual);
  datos.set("contrasena", contrasena);
  datos.set("confirmacion", confirmacion);
  return datos;
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requerirSesion.mockResolvedValue("readonly");
  mocks.getUser.mockResolvedValue({
    data: { user: { id: "cuenta", email: "persona@ejemplo.test" } },
    error: null,
  });
  mocks.updateUser.mockResolvedValue({ error: null });
  mocks.signInWithPassword.mockResolvedValue({
    data: { user: { id: "cuenta" } },
    error: null,
  });
  mocks.signOut.mockResolvedValue({ error: null });
  mocks.crearVerificador.mockReturnValue({
    auth: { signInWithPassword: mocks.signInWithPassword, signOut: mocks.signOut },
  });
});

it("sin sesión corta antes de leer el formulario", async () => {
  mocks.requerirSesion.mockRejectedValue(new Error("/login"));
  await expect(cambiarContrasena({}, formulario())).rejects.toThrow("/login");
  expect(mocks.signInWithPassword).not.toHaveBeenCalled();
  expect(mocks.updateUser).not.toHaveBeenCalled();
});

it("cualquier perfil puede cambiar su propia contraseña", async () => {
  expect(await cambiarContrasena({}, formulario())).toEqual({ actualizada: true });
  expect(mocks.requerirSesion).toHaveBeenCalledWith();
  expect(mocks.signInWithPassword).toHaveBeenCalledWith({
    email: "persona@ejemplo.test",
    password: "clave-actual-sintetica",
  });
  expect(mocks.updateUser).toHaveBeenCalledWith({ password: "clave-nueva-sintetica" });
});

it("la comprobación no guarda sesión ni toca cookies", async () => {
  await cambiarContrasena({}, formulario());
  const opciones = mocks.crearVerificador.mock.calls[0]?.[2];
  expect(opciones.auth).toMatchObject({ persistSession: false, autoRefreshToken: false });
  expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
});

it("usa el correo de la sesión, no uno del formulario", async () => {
  const datos = formulario();
  datos.set("email", "otra@ejemplo.test");
  await cambiarContrasena({}, datos);
  expect(mocks.signInWithPassword.mock.calls[0]?.[0].email).toBe("persona@ejemplo.test");
});

it("con la contraseña actual incorrecta no cambia nada", async () => {
  mocks.signInWithPassword.mockResolvedValue({
    data: { user: null },
    error: { status: 400, code: "invalid_credentials", message: "detalle privado" },
  });
  const resultado = await cambiarContrasena({}, formulario());
  expect(resultado.error).toBe("La contraseña actual no es correcta.");
  expect(mocks.updateUser).not.toHaveBeenCalled();
  expect(JSON.stringify(resultado)).not.toContain("detalle privado");
});

it("si la comprobación devuelve otra cuenta no cambia nada", async () => {
  mocks.signInWithPassword.mockResolvedValue({
    data: { user: { id: "otra" } },
    error: null,
  });
  const resultado = await cambiarContrasena({}, formulario());
  expect(resultado.error).toContain("No se pudo comprobar");
  expect(mocks.updateUser).not.toHaveBeenCalled();
});

it.each([
  ["", "clave-nueva-sintetica", "clave-nueva-sintetica", "contraseña actual"],
  ["clave-actual-sintetica", "corta", "corta", "12 caracteres"],
  ["clave-actual-sintetica", "clave-nueva-sintetica", "otra-clave-nueva", "no coinciden"],
  [
    "clave-actual-sintetica",
    "clave-actual-sintetica",
    "clave-actual-sintetica",
    "diferente",
  ],
])("valida antes de consultar: %s / %s", async (actual, nueva, repetida, mensaje) => {
  const resultado = await cambiarContrasena({}, formulario(actual, nueva, repetida));
  expect(resultado.error).toContain(mensaje);
  expect(mocks.signInWithPassword).not.toHaveBeenCalled();
  expect(mocks.updateUser).not.toHaveBeenCalled();
});

it("avisa si hay demasiados intentos", async () => {
  mocks.signInWithPassword.mockResolvedValue({
    data: { user: null },
    error: { status: 429 },
  });
  const resultado = await cambiarContrasena({}, formulario());
  expect(resultado.error).toContain("Esperá");
});

it("no reintenta un cambio con respuesta incierta", async () => {
  mocks.updateUser.mockRejectedValue(new Error("detalle privado"));
  const resultado = await cambiarContrasena({}, formulario());
  expect(resultado.error).toContain("No se pudo confirmar");
  expect(mocks.updateUser).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(resultado)).not.toContain("detalle privado");
});

it.each([
  [{ code: "same_password" }, "diferente"],
  [{ code: "weak_password" }, "más segura"],
  [{ status: 429 }, "Esperá"],
  [{ message: "detalle privado" }, "No se pudo cambiar"],
])("traduce los errores del cambio: %j", async (error, mensaje) => {
  mocks.updateUser.mockResolvedValue({ error });
  const resultado = await cambiarContrasena({}, formulario());
  expect(resultado.error).toContain(mensaje);
  expect(resultado.actualizada).toBeUndefined();
  expect(JSON.stringify(resultado)).not.toContain("detalle privado");
});
