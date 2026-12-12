import type { Metadata } from "next";
import { Aviso, EnlaceVolver } from "@/components/ui";
import { PantallaAcceso } from "@/components/pantalla-acceso";
import { FormularioRecuperacion } from "./formulario";

export const metadata: Metadata = {
  title: "Recuperar acceso · geriatrIA",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function RecuperarPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}): Promise<React.ReactElement> {
  const { error } = await searchParams;
  return (
    <PantallaAcceso
      titulo="Recuperar acceso"
      bajada="Te enviamos un enlace para que elijas una contraseña nueva."
      pie={<EnlaceVolver href="/login">Volver al ingreso</EnlaceVolver>}
    >
      <p className="text-base leading-relaxed text-piedra-700">
        Ingresá tu correo institucional. Abrí el enlace que recibas en este mismo
        navegador.
      </p>
      <p className="mt-3 text-base text-piedra-700">
        ¿No te llega el correo? Pedile a quien administra geriatrIA en la residencia que
        te mande un enlace por WhatsApp.
      </p>
      {error && (
        <Aviso
          tono="error"
          titulo="El enlace no es válido, venció o se abrió en otro navegador."
          className="mt-4"
        >
          Pedí uno nuevo desde esta página.
        </Aviso>
      )}
      <FormularioRecuperacion />
    </PantallaAcceso>
  );
}
