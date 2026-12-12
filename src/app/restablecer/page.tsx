import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PantallaAcceso } from "@/components/pantalla-acceso";
import { sesionPermiteRestablecer } from "@/lib/sesion-restablecer";
import { createClient } from "@/lib/supabase/server";
import { FormularioContrasena } from "./formulario";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Nueva contraseña · geriatrIA",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function RestablecerPage({
  searchParams,
}: {
  searchParams: Promise<{ bienvenida?: string }>;
}): Promise<React.ReactElement> {
  // La invitación de un Administrador llega acá con ?bienvenida=1 la primera vez.
  const bienvenida = (await searchParams).bienvenida === "1";
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) redirect("/recuperar?error=sesion");
  // Una sesión abierta con contraseña cambia la clave en Mi cuenta, que pide la actual.
  const { data } = await supabase.auth.getClaims();
  if (!sesionPermiteRestablecer(data?.claims)) redirect("/cuenta");
  return (
    <PantallaAcceso
      titulo={bienvenida ? "Te damos la bienvenida" : "Elegí una contraseña nueva"}
      bajada={
        bienvenida ? (
          <>
            Elegí la contraseña con la que vas a entrar.{" "}
            <span className="break-all">Tu usuario es {user.email}</span>
          </>
        ) : (
          <span className="break-all">Para {user.email}</span>
        )
      }
      pie={undefined}
    >
      <FormularioContrasena bienvenida={bienvenida} />
    </PantallaAcceso>
  );
}
