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

it("el enlace de contraseña nueva usa los mismos pasos con sus propios textos", async () => {
  const html = renderToStaticMarkup(
    await BienvenidaPage({
      searchParams: Promise.resolve({ token_hash: TOKEN, type: "recovery" }),
    }),
  );
  expect(mocks.verifyOtp).not.toHaveBeenCalled();
  expect(html).toContain("Vamos a elegir tu contraseña nueva");
  expect(html).toContain('name="type" value="recovery"');
  expect(html).not.toContain("Te damos la bienvenida");
});

it("no acepta otros tipos de enlace", async () => {
  await expect(
    BienvenidaPage({
      searchParams: Promise.resolve({ token_hash: TOKEN, type: "magiclink" }),
    }),
  ).rejects.toThrow("/bienvenida/vencido");
});
