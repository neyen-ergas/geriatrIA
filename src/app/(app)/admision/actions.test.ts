import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  agendarVisita,
  borrarConsulta,
  cambiarEstado,
  cancelarVisita,
  guardarNotas,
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

const VERSION = "2026-09-06T10:00:00.123456+00:00";
const INICIAL = { ok: false, error: null };
const ACCIONES = [cambiarEstado, agendarVisita, cancelarVisita, guardarNotas];

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-09-06T15:00:00Z"));
  mocks.sesion.mockResolvedValue(undefined);
  mocks.cliente.mockReturnValue({ rpc: mocks.rpc });
  mocks.rpc.mockResolvedValue({
    data: "00000000-0000-4000-8000-000000000001",
    error: null,
  });
});

afterEach(() => vi.useRealTimers());

describe("Server Actions de Admisión", () => {
  it.each(ACCIONES)(
    "%s maneja una conexión interrumpida sin filtrar ni repetir la escritura",
    async accion => {
      const datos = formulario();
      if (accion === cancelarVisita) datos.set("estado_esperado", "visita_agendada");
      mocks.rpc.mockRejectedValue(new Error("Detalle interno con dato privado"));
      const resultado = await accion(INICIAL, datos);
      expect(resultado.ok).toBe(false);
      expect(resultado.error).toContain("Recargá");
      expect(resultado.error).not.toContain("dato privado");
      expect(mocks.rpc).toHaveBeenCalledTimes(1);
      expect(mocks.revalidar).not.toHaveBeenCalled();
    },
  );

  it("devuelve un error seguro si no puede crear el cliente", async () => {
    mocks.cliente.mockRejectedValue(new Error("Configuración interna"));
    expect(await guardarNotas(INICIAL, formulario())).toMatchObject({
      ok: false,
      error: expect.stringContaining("Recargá"),
    });
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.revalidar).not.toHaveBeenCalled();
  });
  it.each(ACCIONES)("%s exige sesión antes de acceder a la base", async accion => {
    mocks.sesion.mockRejectedValue(new Error("sin sesión"));
    await expect(accion(INICIAL, formulario())).rejects.toThrow("sin sesión");
    expect(mocks.cliente).not.toHaveBeenCalled();
  });

  it("rechaza una transición prohibida antes de abrir el cliente", async () => {
    const datos = formulario();
    datos.set("estado", "ingreso");
    expect((await cambiarEstado(INICIAL, datos)).ok).toBe(false);
    expect(mocks.cliente).not.toHaveBeenCalled();
  });

  it("envía la versión vista y solo revalida después de confirmar la escritura", async () => {
    expect(await cambiarEstado(INICIAL, formulario())).toEqual({
      ok: true,
      error: null,
    });
    expect(mocks.rpc).toHaveBeenCalledWith(
      "update_consulta",
      expect.objectContaining({
        p_expected_updated_at: VERSION,
        p_expected_state: "nuevo",
        p_action: "change_state",
      }),
    );
    expect(mocks.revalidar).toHaveBeenCalledWith("/admision");
    expect(mocks.revalidar).toHaveBeenCalledWith("/admision/agenda");
    expect(mocks.revalidar).toHaveBeenCalledWith(`/admision/${formulario().get("id")}`);
  });

  it.each(ACCIONES)(
    "%s no reintenta ni confirma una escritura desactualizada",
    async accion => {
      const datos = formulario();
      if (accion === cancelarVisita) datos.set("estado_esperado", "visita_agendada");
      mocks.rpc.mockResolvedValue({ data: null, error: { code: "40001" } });

      expect(await accion(INICIAL, datos)).toMatchObject({
        ok: false,
        error: expect.stringContaining("Recargala"),
      });
      expect(mocks.rpc).toHaveBeenCalledTimes(1);
      expect(mocks.revalidar).not.toHaveBeenCalled();
    },
  );

  it.each([
    { data: null, error: null },
    { data: null, error: { code: "P0002" } },
  ])("no informa éxito cuando no se modificó una consulta", async respuesta => {
    mocks.rpc.mockResolvedValue(respuesta);
    expect((await guardarNotas(INICIAL, formulario())).ok).toBe(false);
    expect(mocks.revalidar).not.toHaveBeenCalled();
  });
});

describe("Borrar una consulta", () => {
  it("exige permiso de Administrador antes de abrir el cliente", async () => {
    mocks.sesion.mockRejectedValue(new Error("sin permiso"));
    await expect(borrarConsulta(INICIAL, formulario())).rejects.toThrow("sin permiso");
    expect(mocks.sesion).toHaveBeenCalledWith("administration");
    expect(mocks.cliente).not.toHaveBeenCalled();
  });

  it("borra con la versión vista y actualiza el tablero", async () => {
    expect(await borrarConsulta(INICIAL, formulario())).toEqual({
      ok: true,
      error: null,
    });
    expect(mocks.rpc).toHaveBeenCalledWith("delete_consulta", {
      p_id: "00000000-0000-4000-8000-000000000001",
      p_expected_updated_at: VERSION,
    });
    expect(mocks.revalidar).toHaveBeenCalledWith("/admision");
  });

  it("explica que una consulta que ya ingresó no se borra", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { code: "23503" } });
    expect(await borrarConsulta(INICIAL, formulario())).toEqual({
      ok: false,
      error: "Esta consulta ya ingresó como residente y no se puede borrar.",
    });
    expect(mocks.revalidar).not.toHaveBeenCalled();
  });

  it("no informa éxito si se perdió la respuesta", async () => {
    mocks.rpc.mockRejectedValue(new Error("red"));
    expect((await borrarConsulta(INICIAL, formulario())).error).toContain("Recargá");
  });

  it("rechaza un formulario sin versión", async () => {
    const datos = formulario();
    datos.delete("actualizado_en");
    expect((await borrarConsulta(INICIAL, datos)).ok).toBe(false);
    expect(mocks.cliente).not.toHaveBeenCalled();
  });
});

function formulario(): FormData {
  const datos = new FormData();
  datos.set("id", "00000000-0000-4000-8000-000000000001");
  datos.set("actualizado_en", VERSION);
  datos.set("estado_esperado", "nuevo");
  datos.set("estado", "contactado");
  datos.set("visita_fecha", "2026-09-07");
  datos.set("visita_franja", "manana");
  return datos;
}
