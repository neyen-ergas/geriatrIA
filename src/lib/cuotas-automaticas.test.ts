import { beforeEach, expect, it, vi } from "vitest";
import { createClient } from "@/lib/supabase/server";
import { generarCuotasPendientes } from "./cuotas-automaticas";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const rpc = vi.fn();

beforeEach(() => {
  rpc.mockReset();
  rpc.mockResolvedValue({ data: 1, error: null });
  vi.mocked(createClient).mockResolvedValue({ rpc } as never);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

it("genera las cuotas del mes para quien puede cargar datos", async () => {
  await generarCuotasPendientes("management");
  expect(rpc).toHaveBeenCalledWith("generate_due_monthly_charges");
});

it("no intenta generar cuotas con un acceso de solo lectura", async () => {
  await generarCuotasPendientes("readonly");
  expect(rpc).not.toHaveBeenCalled();
});

it("un error de la base no rompe la pantalla", async () => {
  rpc.mockResolvedValue({ data: null, error: { code: "42501" } });
  await expect(generarCuotasPendientes("admin")).resolves.toBeUndefined();
  rpc.mockRejectedValue(new Error("sin red"));
  await expect(generarCuotasPendientes("admin")).resolves.toBeUndefined();
});
