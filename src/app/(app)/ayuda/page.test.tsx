import { renderConPermisos as renderToStaticMarkup } from "@/test/render-con-permisos";
import { beforeEach, expect, it, vi } from "vitest";
import AyudaPage from "./page";

const mocks = vi.hoisted(() => ({ sesion: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requerirSesion: mocks.sesion }));
beforeEach(() => vi.resetAllMocks());

it("exige sesión pero ningún permiso en particular", async () => {
  mocks.sesion.mockRejectedValue(new Error("LOGIN"));
  await expect(AyudaPage()).rejects.toThrow("LOGIN");
  expect(mocks.sesion).toHaveBeenCalledWith();
});

it("muestra preguntas, glosario y cómo volver a ver la guía", async () => {
  mocks.sesion.mockResolvedValue("readonly");
  const html = renderToStaticMarkup(await AyudaPage());
  expect(html).toContain("Preguntas frecuentes");
  expect(html).toContain("Reingreso");
  expect(html).toContain("Mostrar los primeros pasos en Inicio");
});
