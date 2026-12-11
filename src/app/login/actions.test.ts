import { beforeEach, expect, it, vi } from "vitest";
import { cerrarPorInactividad, logout } from "./actions";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  redirect: vi.fn(),
  revalidar: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { signOut: mocks.signOut } }),
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidar }));
beforeEach(() => vi.resetAllMocks());

it("el cierre por inactividad cierra la sesión y explica el motivo", async () => {
  await cerrarPorInactividad();
  expect(mocks.signOut).toHaveBeenCalledTimes(1);
  expect(mocks.redirect).toHaveBeenCalledWith("/login?motivo=inactividad");
});

it("el cierre manual no muestra el aviso de inactividad", async () => {
  await logout();
  expect(mocks.signOut).toHaveBeenCalledTimes(1);
  expect(mocks.redirect).toHaveBeenCalledWith("/login");
});
