import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { corregirBaja, deshacerBaja } from "./actions";

const mocks = vi.hoisted(() => ({
  sesion: vi.fn(),
  cliente: vi.fn(),
  tabla: vi.fn(),
  actualizar: vi.fn(),
  eq: vi.fn(),
  not: vi.fn(),
  unico: vi.fn(),
  revalidar: vi.fn(),
  redirigir: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ requerirSesion: mocks.sesion }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.cliente }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidar }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirigir }));

const BAJA = {
  admissionId: "ingreso",
  admittedAt: "2026-01-10",
  version: "2026-03-01T12:00:00.123456+00:00",
};
const INICIAL = { errores: {}, mensaje: null, valores: {} };

function formulario(fecha = "2026-02-20", motivo = "Fallecimiento"): FormData {
  const datos = new FormData();
  datos.set("discharged_at", fecha);
  datos.set("discharge_reason", motivo);
  return datos;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-03-05T15:00:00Z"));
  mocks.sesion.mockResolvedValue(undefined);
  const consulta = {
    update: mocks.actualizar,
    eq: mocks.eq,
    not: mocks.not,
    select: vi.fn().mockReturnThis(),
    maybeSingle: mocks.unico,
  };
  mocks.actualizar.mockReturnValue(consulta);
  mocks.eq.mockReturnValue(consulta);
  mocks.not.mockReturnValue(consulta);
  mocks.tabla.mockReturnValue(consulta);
  mocks.cliente.mockResolvedValue({ from: mocks.tabla });
});
afterEach(() => vi.useRealTimers());

describe("corregir una baja", () => {
  it("guarda fecha y motivo solo si la estadía no cambió y sigue cerrada", async () => {
    mocks.unico.mockResolvedValue({ data: { id: "ingreso" }, error: null });
    await corregirBaja(BAJA, INICIAL, formulario());
    expect(mocks.tabla).toHaveBeenCalledWith("admissions");
    expect(mocks.actualizar).toHaveBeenCalledWith({
      discharged_at: "2026-02-20",
      discharge_reason: "Fallecimiento",
    });
    expect(mocks.eq).toHaveBeenCalledWith("id", "ingreso");
    expect(mocks.eq).toHaveBeenCalledWith("updated_at", BAJA.version);
    expect(mocks.not).toHaveBeenCalledWith("discharged_at", "is", null);
    expect(mocks.redirigir).toHaveBeenCalledWith("/residentes?estado=bajas&corregida=1");
  });

  it("valida antes de escribir: la baja no puede ser anterior al ingreso", async () => {
    const estado = await corregirBaja(BAJA, INICIAL, formulario("2026-01-01"));
    expect(estado.errores.discharged_at).toContain("anterior al ingreso");
    expect(mocks.cliente).not.toHaveBeenCalled();
  });

  it("avisa si otra persona la cambió mientras tanto", async () => {
    mocks.unico.mockResolvedValue({ data: null, error: null });
    const estado = await corregirBaja(BAJA, INICIAL, formulario());
    expect(estado.mensaje).toContain("Recargala");
    expect(mocks.redirigir).not.toHaveBeenCalled();
  });

  it("traduce la superposición con otra estadía", async () => {
    mocks.unico.mockResolvedValue({
      data: null,
      error: { code: "23P01", message: "admissions_stays_overlap" },
    });
    const estado = await corregirBaja(BAJA, INICIAL, formulario());
    expect(estado.mensaje).toContain("superponen");
  });

  it("exige sesión con permiso de gestión", async () => {
    mocks.sesion.mockRejectedValue(new Error("sin permiso"));
    await expect(corregirBaja(BAJA, INICIAL, formulario())).rejects.toThrow(
      "sin permiso",
    );
    expect(mocks.sesion).toHaveBeenCalledWith("operational.write");
  });
});

describe("deshacer una baja", () => {
  it("reabre la estadía y borra fecha y motivo", async () => {
    mocks.unico.mockResolvedValue({ data: { id: "ingreso" }, error: null });
    await deshacerBaja(BAJA, { mensaje: null }, new FormData());
    expect(mocks.actualizar).toHaveBeenCalledWith({
      discharged_at: null,
      discharge_reason: null,
    });
    expect(mocks.eq).toHaveBeenCalledWith("updated_at", BAJA.version);
    expect(mocks.redirigir).toHaveBeenCalledWith("/residentes?reabierta=1");
  });

  it.each([
    ["23505", "otra estadía activa"],
    ["23P01", "estadía posterior"],
  ])("explica por qué no se puede reabrir (%s)", async (code, texto) => {
    mocks.unico.mockResolvedValue({ data: null, error: { code, message: "" } });
    const estado = await deshacerBaja(BAJA, { mensaje: null }, new FormData());
    expect(estado.mensaje).toContain(texto);
    expect(mocks.redirigir).not.toHaveBeenCalled();
  });

  it("no reabre si la baja cambió desde que se abrió la página", async () => {
    mocks.unico.mockResolvedValue({ data: null, error: null });
    const estado = await deshacerBaja(BAJA, { mensaje: null }, new FormData());
    expect(estado.mensaje).toContain("Recargala");
  });
});
