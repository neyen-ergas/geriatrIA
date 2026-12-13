import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { createClient as crearClienteSesion } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import {
  contarPorEstado,
  listarConsultas,
  listarTablero,
  TARJETAS_POR_COLUMNA,
} from "./admision-datos";
import { listarVinculosConsultas } from "@/lib/conversion-consulta-datos";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/conversion-consulta-datos", () => ({
  listarVinculosConsultas: vi.fn(async () => ({})),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

// El cliente real de Supabase habla con una API sintética con límite de filas.
// Todas las fechas coinciden para que el orden necesite desempatar por id.
const filas = Array.from({ length: 1255 }, (_, indice) => ({
  id: String(indice + 1).padStart(8, "0"),
  creado_en: "2026-09-08T10:00:00Z",
  estado: indice < 1205 ? "nuevo" : "contactado",
}));
const solicitudes: { metodo: string; url: URL; preferencia: string | null }[] = [];
let fallar = false;
let omitirConteo = false;

beforeEach(() => {
  solicitudes.length = 0;
  fallar = false;
  omitirConteo = false;
  vi.mocked(crearClienteSesion).mockResolvedValue(
    createClient<Database>("https://supabase.invalid", "clave-ficticia", {
      global: { fetch: responder },
      auth: { persistSession: false },
    }),
  );
});

describe("lecturas de Admisión con más de 1.000 consultas", () => {
  it("agrega el ingreso vinculado leyendo solo los ids de la página", async () => {
    vi.mocked(listarVinculosConsultas).mockResolvedValueOnce({ "00001255": "ingreso" });
    const consultas = await listarConsultas();
    expect(consultas[0].ingreso_id).toBe("ingreso");
    expect(consultas[1].ingreso_id).toBeNull();
    expect(listarVinculosConsultas).toHaveBeenLastCalledWith(consultas.map(c => c.id));
  });

  it("cuenta en la base sin descargar las filas ni truncar los totales", async () => {
    expect(await contarPorEstado()).toEqual({
      nuevo: 1205,
      contactado: 50,
      visita_agendada: 0,
      ingreso: 0,
      descartada: 0,
    });
    expect(solicitudes).toHaveLength(5);
    expect(
      solicitudes.every(
        s => s.metodo === "HEAD" && s.preferencia?.includes("count=exact"),
      ),
    ).toBe(true);
  });

  it("recorre todas las páginas sin repetir ni perder consultas empatadas", async () => {
    const ids: string[] = [];
    for (let pagina = 1; pagina <= 26; pagina++) {
      const consultas = await listarConsultas(undefined, pagina);
      expect(consultas.length).toBeLessThanOrEqual(50);
      ids.push(...consultas.map(c => c.id));
    }
    expect(ids).toEqual(filas.map(f => f.id).reverse());
    expect(new Set(ids).size).toBe(1255);
    expect(
      solicitudes.every(
        s => s.url.searchParams.get("order") === "creado_en.desc,id.desc",
      ),
    ).toBe(true);
  });

  it("mantiene el filtro y alcanza la última página más allá de 1.000 filas", async () => {
    const consultas = await listarConsultas("nuevo", 25);
    expect(consultas).toHaveLength(5);
    expect(consultas.every(c => c.estado === "nuevo")).toBe(true);
    expect(consultas.map(c => c.id)).toEqual(
      filas
        .slice(0, 5)
        .map(f => f.id)
        .reverse(),
    );
  });

  it("arma el tablero con las primeras tarjetas de cada etapa y su total real", async () => {
    vi.mocked(listarVinculosConsultas).mockImplementation(async ids =>
      ids.includes("00001255")
        ? ({ "00001255": "ingreso" } as Record<string, string>)
        : {},
    );
    const tablero = await listarTablero();
    expect(tablero.nuevo.total).toBe(1205);
    expect(tablero.nuevo.consultas).toHaveLength(TARJETAS_POR_COLUMNA);
    expect(tablero.contactado.total).toBe(50);
    expect(tablero.contactado.consultas[0]).toMatchObject({
      id: "00001255",
      ingreso_id: "ingreso",
    });
    expect(tablero.visita_agendada).toEqual({ consultas: [], total: 0 });
    // Los vínculos con ingresos se piden de a tandas para no alargar la URL.
    for (const [ids] of vi.mocked(listarVinculosConsultas).mock.calls) {
      expect(ids.length).toBeLessThanOrEqual(50);
    }
  });

  it("no muestra un tablero a medias si falla una columna", async () => {
    fallar = true;
    await expect(listarTablero()).rejects.toThrow(
      /^No se pudieron leer las consultas\.$/,
    );
  });

  it("no presenta un error de conteo como un cero válido", async () => {
    fallar = true;
    await expect(contarPorEstado()).rejects.toThrow(
      "No se pudieron contar las consultas.",
    );
  });

  it("rechaza una respuesta sin conteo exacto", async () => {
    omitirConteo = true;
    await expect(contarPorEstado()).rejects.toThrow();
  });

  it("no propaga detalles técnicos al fallar la lectura de filas", async () => {
    fallar = true;
    await expect(listarConsultas()).rejects.toThrow(
      /^No se pudieron leer las consultas\.$/,
    );
  });

  it("rechaza páginas inválidas antes de consultar", async () => {
    await expect(listarConsultas(undefined, 0)).rejects.toThrow();
    expect(solicitudes).toHaveLength(0);
  });
});

async function responder(
  entrada: RequestInfo | URL,
  opciones?: RequestInit,
): Promise<Response> {
  const url = new URL(String(entrada));
  const metodo = opciones?.method ?? "GET";
  const cabeceras = new Headers(opciones?.headers);
  solicitudes.push({ metodo, url, preferencia: cabeceras.get("Prefer") });
  if (fallar) {
    return new Response(
      JSON.stringify({
        code: "42501",
        message: "Detalle interno con dato privado",
      }),
      { status: 403, headers: { "Content-Type": "application/json" } },
    );
  }
  const estado = url.searchParams.get("estado")?.replace(/^eq\./, "");
  let resultado = filas.filter(f => !estado || f.estado === estado);
  const total = resultado.length;
  if (url.searchParams.get("order")?.includes("id.desc")) {
    resultado = [...resultado].sort((a, b) => b.id.localeCompare(a.id));
  }
  const inicio = Number(url.searchParams.get("offset") ?? 0);
  const limite = Math.min(1000, Number(url.searchParams.get("limit") ?? 1000));
  resultado = resultado.slice(inicio, inicio + limite);
  return new Response(metodo === "HEAD" ? null : JSON.stringify(resultado), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      ...(!omitirConteo ? { "Content-Range": `0-0/${total}` } : {}),
    },
  });
}
