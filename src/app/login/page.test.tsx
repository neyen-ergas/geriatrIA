import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import LoginPage from "./page";

const mocks = vi.hoisted(() => ({ getClaims: vi.fn(), redirect: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims: mocks.getClaims } }),
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("./login-form", () => ({ LoginForm: () => null }));
beforeEach(() => {
  vi.resetAllMocks();
  mocks.getClaims.mockResolvedValue({ data: null });
});

it("explica que la sesión se cerró por inactividad", async () => {
  const html = renderToStaticMarkup(
    await LoginPage({ searchParams: Promise.resolve({ motivo: "inactividad" }) }),
  );
  expect(html).toContain("pasaron 30 minutos sin uso");
});

it("no muestra el aviso en un ingreso común", async () => {
  const html = renderToStaticMarkup(
    await LoginPage({ searchParams: Promise.resolve({}) }),
  );
  expect(html).not.toContain("sin uso");
});
