import { describe, expect, it } from "vitest";
import { extensionDeRuta, extensionDocumento, rutaDocumentoValida } from "./documentos";

const bytes = (texto: string, prefijo: number[] = []) =>
  new Uint8Array([...prefijo, ...Array.from(texto, letra => letra.charCodeAt(0))]);

describe("documentos", () => {
  it("reconoce el formato por el contenido", () => {
    expect(extensionDocumento(new Uint8Array([255, 216, 255, 224]))).toBe("jpg");
    expect(extensionDocumento(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(
      "png",
    );
    expect(extensionDocumento(bytes("%PDF-1.7"))).toBe("pdf");
    expect(extensionDocumento(bytes("ftypheic", [0, 0, 0, 24]))).toBe("heic");
    expect(extensionDocumento(bytes("ftypmif1", [0, 0, 0, 24]))).toBe("heic");
    expect(extensionDocumento(bytes("ftypisom", [0, 0, 0, 24]))).toBeNull();
    expect(extensionDocumento(bytes("falso"))).toBeNull();
  });

  it("solo acepta rutas de la carpeta propia y de esa persona", () => {
    const usuario = "88000000-0000-4000-8000-000000000001";
    const persona = "88000000-0000-4000-8000-000000000010";
    const archivo = "88000000-0000-4000-8000-000000000099";
    expect(
      rutaDocumentoValida(`${usuario}/${persona}/${archivo}.heic`, usuario, persona),
    ).toBe(true);
    expect(
      rutaDocumentoValida(`${persona}/${usuario}/${archivo}.pdf`, usuario, persona),
    ).toBe(false);
    expect(
      rutaDocumentoValida(`${usuario}/${persona}/${archivo}.exe`, usuario, persona),
    ).toBe(false);
    expect(
      rutaDocumentoValida(`${usuario}/${persona}/x/${archivo}.pdf`, usuario, persona),
    ).toBe(false);
  });

  it("lee la extensión de una ruta guardada", () => {
    expect(extensionDeRuta("a/b/c.PDF")).toBe("pdf");
    expect(extensionDeRuta("a/b/c.heic")).toBe("heic");
    expect(extensionDeRuta("a/b/c.gif")).toBeNull();
  });
});
