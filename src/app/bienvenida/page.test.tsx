import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import BienvenidaPage from "./page";

const mocks = vi.hoisted(() => ({ verifyOtp: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: mocks }),
}));
vi.mock("next/navigation", () => ({
  redirect: (ruta: string) => {
    throw new Error(ruta);
  },
}));
beforeEach(() => vi.resetAllMocks());

const TOKEN = "ab12".repeat(14);

it("abrir el enlace no gasta la invitación: muestra el paso 1 y el botón", async () => {
  const html = renderToStaticMarkup(
    await BienvenidaPage({
      searchParams: Promise.resolve({ token_hash: TOKEN, type: "invite" }),
    }),
  );
  expect(mocks.verifyOtp).not.toHaveBeenCalled();
  expect(html).toContain("Paso 1 de 3");
  expect(html).toContain("Empezar");
  expect(html).toContain(`value="${TOKEN}"`);
});

it.each([{ token_hash: TOKEN }, { token_hash: "x", type: "invite" }, { type: "invite" }])(
  "con un enlace incompleto o raro lleva a la explicación (%o)",
  async consulta => {
    await expect(
      BienvenidaPage({ searchParams: Promise.resolve(consulta) }),
    ).rejects.toThrow("/bienvenida/vencido");
  },
);
