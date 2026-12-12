// Encabezados de seguridad para todas las respuestas. Ver docs/seguridad.md.
// Next.js inserta scripts y estilos en línea, por eso la CSP los permite; lo que
// sí corta es cargar código de otros sitios, embeber la app en otra página y
// mandar formularios o datos a orígenes que no sean la app y su Supabase.
const supabase = origenSupabase(process.env.NEXT_PUBLIC_SUPABASE_URL);
const desarrollo = process.env.NODE_ENV === "development";

const politicaContenido = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${desarrollo ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' ${supabase.http} ${supabase.ws}`,
  "frame-src 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const encabezados = [
  { key: "Content-Security-Policy", value: politicaContenido },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

/** Origen del proyecto de Supabase; sin variable, cualquier proyecto de supabase.co. */
function origenSupabase(url) {
  try {
    const { host, protocol } = new URL(url ?? "");
    if (protocol === "https:") return { http: `https://${host}`, ws: `wss://${host}` };
    if (protocol === "http:") return { http: `http://${host}`, ws: `ws://${host}` };
  } catch {
    // Sin una dirección válida se usa el comodín de abajo.
  }
  return { http: "https://*.supabase.co", ws: "wss://*.supabase.co" };
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: encabezados }];
  },
};

export default nextConfig;
