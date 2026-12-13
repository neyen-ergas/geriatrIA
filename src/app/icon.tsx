import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

// Los colores de la marca en hex, tomados de `globals.css`: el generador de
// imágenes no entiende oklch ni las clases de Tailwind.
const CASONA_950 = "#031d13"; // oklch(0.205 0.038 165)
const CASONA_300 = "#8ac2a1"; // oklch(0.765 0.075 158)
const OCRE_300 = "#f4c063"; // oklch(0.835 0.125 80)

/**
 * Favicon: la misma puerta de `MarcaGeriatria`, más ancha y con juntas más
 * gruesas y sin el abanico, para que se lea a 16px en la pestaña.
 */
export default function Icon() {
  return new ImageResponse(
    <svg width="32" height="32" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
      <rect width="40" height="40" rx="7" fill={CASONA_950} />
      <path d="M9 32V17A11 11 0 0 1 31 17V32Z" fill={OCRE_300} />
      <rect x="9" y="17" width="22" height="3" fill={CASONA_950} />
      <rect x="18.75" y="20" width="2.5" height="12" fill={CASONA_950} />
      <rect x="5" y="32" width="30" height="4" rx="1" fill={CASONA_300} />
    </svg>,
    size,
  );
}
