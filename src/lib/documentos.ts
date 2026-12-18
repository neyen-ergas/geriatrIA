/**
 * Reglas compartidas de los archivos de documentos de la ficha. El navegador
 * los carga directo al almacenamiento (así no pasan por el límite de tamaño de
 * Vercel) y el servidor vuelve a leerlos antes de registrar el documento.
 */
export const BUCKET_DOCUMENTOS = "resident-documents";
export const MAX_DOCUMENTO_BYTES = 10 * 1024 * 1024;
export const TIPOS_DOCUMENTO =
  "image/jpeg,image/png,image/heic,image/heif,application/pdf,.heic,.heif";

export type ExtensionDocumento = "jpg" | "png" | "pdf" | "heic";

export const CONTENIDO_DOCUMENTO: Record<ExtensionDocumento, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  pdf: "application/pdf",
  heic: "image/heic",
};

const MARCAS_HEIC = new Set([
  "heic",
  "heix",
  "hevc",
  "hevx",
  "heim",
  "heis",
  "mif1",
  "msf1",
]);

/** Reconoce el formato por los primeros bytes, sin confiar en el nombre. */
export function extensionDocumento(bytes: Uint8Array): ExtensionDocumento | null {
  const coincide = (firma: number[], desde = 0) =>
    firma.every((byte, indice) => bytes[desde + indice] === byte);
  if (coincide([255, 216, 255])) return "jpg";
  if (coincide([137, 80, 78, 71, 13, 10, 26, 10])) return "png";
  if (coincide([37, 80, 68, 70, 45])) return "pdf";
  if (coincide([102, 116, 121, 112], 4)) {
    const marca = String.fromCharCode(...bytes.slice(8, 12));
    if (MARCAS_HEIC.has(marca)) return "heic";
  }
  return null;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** La ruta tiene que ser la carpeta de quien carga y de esa persona. */
export function rutaDocumentoValida(
  ruta: string,
  usuarioId: string,
  residenteId: string,
): boolean {
  const partes = ruta.split("/");
  return (
    partes.length === 3 &&
    partes[0] === usuarioId &&
    partes[1] === residenteId &&
    new RegExp(`^${UUID}\\.(jpg|png|pdf|heic)$`, "i").test(partes[2])
  );
}

/** Extensión de una ruta guardada, para descargar el archivo con su nombre. */
export function extensionDeRuta(ruta: string): ExtensionDocumento | null {
  const extension = ruta.split(".").pop()?.toLowerCase();
  return extension === "jpg" ||
    extension === "png" ||
    extension === "pdf" ||
    extension === "heic"
    ? extension
    : null;
}

export const MENSAJE_TAMANIO =
  "El archivo no puede superar los 10 MB. Si es un PDF escaneado, escanealo con menos resolución.";
export const MENSAJE_FORMATO =
  "El archivo tiene que ser una foto (JPG, PNG o HEIC) o un PDF.";
