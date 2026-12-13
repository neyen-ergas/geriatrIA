import { renderConPermisos as renderToStaticMarkup } from "@/test/render-con-permisos";
import { beforeEach, expect, it, vi } from "vitest";
import InicioPage from "./page";
const mocks = vi.hoisted(() => ({
  sesion: vi.fn(),
  datos: vi.fn(),
  cuotas: vi.fn(),
  generar: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ requerirSesion: mocks.sesion }));
vi.mock("@/lib/inicio-datos", () => ({ obtenerInicio: mocks.datos }));
vi.mock("@/lib/cuotas-sin-crear", () => ({
  listarCuotasSinCrear: mocks.cuotas,
}));
vi.mock("@/lib/cuotas-automaticas", () => ({
  generarCuotasPendientes: mocks.generar,
}));
beforeEach(() => {
  vi.resetAllMocks();
  mocks.cuotas.mockResolvedValue([]);
});
it("exige sesión antes de leer pendientes", async () => {
  mocks.sesion.mockRejectedValue(new Error("LOGIN"));
  await expect(InicioPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
    "LOGIN",
  );
  expect(mocks.datos).not.toHaveBeenCalled();
  expect(mocks.generar).not.toHaveBeenCalled();
});
it("crea las cuotas del mes antes de buscar las que faltan", async () => {
  mocks.sesion.mockResolvedValue("management");
  mocks.datos.mockResolvedValue([]);
  const orden: string[] = [];
  mocks.generar.mockImplementation(async () => void orden.push("generar"));
  mocks.cuotas.mockImplementation(async () => {
    orden.push("listar");
    return [];
  });
  await InicioPage({ searchParams: Promise.resolve({}) });
  expect(mocks.generar).toHaveBeenCalledWith("management");
  expect(orden).toEqual(["generar", "listar"]);
});
it("distingue grupos vacíos de fallidos y permite abrir cada pendiente", async () => {
  mocks.datos.mockResolvedValue([
    {
      titulo: "Consultas",
      descripcion: "Sin llamar",
      href: "/admision",
      resumen: {
        total: 1255,
        elementos: [
          {
            id: "consulta",
            titulo: "Familia <script>",
            detalle: "000000",
            href: "/admision/consulta",
          },
        ],
      },
    },
    {
      titulo: "Visitas",
      descripcion: "Hoy",
      href: "/admision/agenda",
      resumen: { total: 0, elementos: [] },
    },
    { titulo: "Cuotas", descripcion: "Vencidas", href: "/contabilidad", resumen: null },
  ]);
  const html = renderToStaticMarkup(
    await InicioPage({ searchParams: Promise.resolve({}) }),
  );
  expect(html).toContain("Familia &lt;script&gt;");
  expect(html).toContain('href="/admision/consulta"');
  expect(html).toContain("Mostrando 1 de 1255");
  expect(html).toContain("Nada pendiente por ahora");
  expect(html).toContain("No pudimos cargar este grupo");
});
