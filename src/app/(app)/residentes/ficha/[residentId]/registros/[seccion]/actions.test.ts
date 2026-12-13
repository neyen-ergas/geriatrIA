import { beforeEach, expect, it, vi } from "vitest";
import { guardarRegistro, archivarRegistro } from "./actions";
const mocks = vi.hoisted(() => ({
  sesion: vi.fn(),
  cliente: vi.fn(),
  rpc: vi.fn(),
  download: vi.fn(),
  remove: vi.fn(),
  registro: vi.fn(),
  claims: vi.fn(),
  revalidar: vi.fn(),
  redirect: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ requerirSesion: mocks.sesion }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.cliente }));
vi.mock("@/lib/registros-residente-datos", () => ({
  obtenerRegistroResidente: mocks.registro,
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidar }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
const persona = "88000000-0000-4000-8000-000000000010",
  id = "88000000-0000-4000-8000-000000000020";
const version = "2026-09-14T12:00:00.123456Z",
  inicial = { valores: {}, errores: {}, mensaje: null };
beforeEach(() => {
  vi.resetAllMocks();
  mocks.cliente.mockResolvedValue({
    rpc: mocks.rpc,
    auth: { getClaims: mocks.claims },
    storage: { from: () => ({ download: mocks.download, remove: mocks.remove }) },
  });
  mocks.rpc.mockResolvedValue({ data: id, error: null });
  mocks.download.mockResolvedValue({
    data: new Blob(["%PDF-ficticio"]),
    error: null,
  });
  mocks.remove.mockResolvedValue({ error: null });
  mocks.claims.mockResolvedValue({
    data: { claims: { sub: "88000000-0000-4000-8000-000000000001" } },
    error: null,
  });
  mocks.redirect.mockImplementation(() => {
    throw new Error("REDIRECT");
  });
});
it.each([guardarRegistro, archivarRegistro])(
  "exige permiso antes de acceder a datos",
  async accion => {
    mocks.sesion.mockRejectedValue(new Error("SIN_PERMISO"));
    await expect(
      accion(persona, "cuidados", id, version, inicial, new FormData()),
    ).rejects.toThrow("SIN_PERMISO");
    expect(mocks.cliente).not.toHaveBeenCalled();
  },
);
it("descarta metadatos forjados y conserva versión completa", async () => {
  const datos = new FormData();
  datos.set("category", "care");
  datos.set("details", "Ficticio");
  datos.set("created_by", "otro");
  await expect(
    guardarRegistro(persona, "cuidados", id, version, inicial, datos),
  ).rejects.toThrow("REDIRECT");
  expect(mocks.rpc).toHaveBeenCalledWith(
    "save_resident_record",
    expect.objectContaining({
      p_expected_updated_at: version,
      p_values: { category: "care", details: "Ficticio" },
    }),
  );
});
const usuario = "88000000-0000-4000-8000-000000000001";
const rutaPropia = `${usuario}/${persona}/88000000-0000-4000-8000-000000000099.pdf`;
function documento(ruta?: string): FormData {
  const datos = new FormData();
  datos.set("title", "Ficticio");
  datos.set("document_type", "Prueba");
  if (ruta) datos.set("archivo_ruta", ruta);
  return datos;
}
it("registra un documento sin archivo para adjuntarlo después", async () => {
  await expect(
    guardarRegistro(persona, "documentos", id, null, inicial, documento()),
  ).rejects.toThrow("REDIRECT");
  expect(mocks.rpc).toHaveBeenCalledWith(
    "save_resident_record",
    expect.objectContaining({
      p_values: expect.objectContaining({ file_path: null }),
    }),
  );
  expect(mocks.download).not.toHaveBeenCalled();
});
it("vincula el archivo cargado en la carpeta propia después de leerlo", async () => {
  await expect(
    guardarRegistro(persona, "documentos", id, null, inicial, documento(rutaPropia)),
  ).rejects.toThrow("REDIRECT");
  expect(mocks.download).toHaveBeenCalledWith(rutaPropia);
  expect(mocks.rpc).toHaveBeenCalledWith(
    "save_resident_record",
    expect.objectContaining({
      p_values: expect.objectContaining({ file_path: rutaPropia }),
    }),
  );
});
it("rechaza rutas de otra carpeta sin leerlas", async () => {
  const ajena = `88000000-0000-4000-8000-000000000002/${persona}/88000000-0000-4000-8000-000000000099.pdf`;
  const resultado = await guardarRegistro(
    persona,
    "documentos",
    id,
    null,
    inicial,
    documento(ajena),
  );
  expect(resultado.errores.archivo).toBeTruthy();
  expect(mocks.download).not.toHaveBeenCalled();
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("borra y rechaza un archivo cuyo contenido no coincide con su formato", async () => {
  mocks.download.mockResolvedValue({ data: new Blob(["falso"]), error: null });
  const resultado = await guardarRegistro(
    persona,
    "documentos",
    id,
    null,
    inicial,
    documento(rutaPropia),
  );
  expect(resultado.errores.archivo).toContain("PDF");
  expect(mocks.remove).toHaveBeenCalledWith([rutaPropia]);
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("editar sin archivo nuevo conserva la ruta guardada en la base", async () => {
  mocks.registro.mockResolvedValue({ file_path: "original.pdf" });
  const datos = documento();
  datos.set("file_path", "otra.pdf");
  await expect(
    guardarRegistro(persona, "documentos", id, version, inicial, datos),
  ).rejects.toThrow("REDIRECT");
  expect(mocks.rpc).toHaveBeenCalledWith(
    "save_resident_record",
    expect.objectContaining({
      p_values: expect.objectContaining({ file_path: "original.pdf" }),
    }),
  );
  expect(mocks.download).not.toHaveBeenCalled();
});
it("editar con archivo nuevo lo adjunta o reemplaza", async () => {
  mocks.registro.mockResolvedValue({ file_path: null });
  await expect(
    guardarRegistro(persona, "documentos", id, version, inicial, documento(rutaPropia)),
  ).rejects.toThrow("REDIRECT");
  expect(mocks.rpc).toHaveBeenCalledWith(
    "save_resident_record",
    expect.objectContaining({
      p_values: expect.objectContaining({ file_path: rutaPropia }),
    }),
  );
});
it("archivar exige motivo y no reintenta una versión vieja", async () => {
  expect(
    (await archivarRegistro(persona, "cuidados", id, version, inicial, new FormData()))
      .errores.motivo,
  ).toBeTruthy();
  const datos = new FormData();
  datos.set("motivo", "Motivo ficticio");
  mocks.rpc.mockResolvedValue({
    data: null,
    error: { code: "40001", message: "DATO PRIVADO" },
  });
  const estado = await archivarRegistro(persona, "cuidados", id, version, inicial, datos);
  expect(estado.mensaje).toContain("cambió");
  expect(estado.mensaje).not.toContain("DATO PRIVADO");
  expect(mocks.rpc).toHaveBeenCalledTimes(1);
  expect(mocks.redirect).not.toHaveBeenCalled();
});
