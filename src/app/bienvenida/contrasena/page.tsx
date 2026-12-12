import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PantallaBienvenida } from "@/components/pantalla-bienvenida";
import { createClient } from "@/lib/supabase/server";
import { FormularioContrasenaBienvenida } from "./formulario";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Elegí tu contraseña · geriatrIA",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * Paso 2. Solo se llega con la sesión que abrió el enlace en el paso 1.
 * `modo=nueva` es el enlace de contraseña nueva para quien ya tiene cuenta.
 */
export default async function ContrasenaBienvenidaPage({
  searchParams,
}: {
  searchParams: Promise<{ modo?: string }>;
}): Promise<React.ReactElement> {
  const nueva = (await searchParams).modo === "nueva";
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) redirect("/bienvenida/vencido");
  return (
    <PantallaBienvenida
      paso={2}
      titulo={nueva ? "Elegí tu contraseña nueva" : "Elegí tu contraseña"}
      bajada={
        nueva
          ? "Desde ahora vas a entrar con esta. La anterior deja de servir."
          : "Es la clave con la que vas a entrar siempre. Elegila vos."
      }
    >
      <div className="rounded-md border border-casona-200 bg-casona-50 p-4">
        <p className="text-lg text-piedra-800">Tu usuario es tu correo:</p>
        <p className="mt-1 text-xl font-bold break-all text-piedra-950">{user.email}</p>
      </div>
      <FormularioContrasenaBienvenida
        destino={nueva ? "/bienvenida/listo?modo=nueva" : "/bienvenida/listo"}
      />
    </PantallaBienvenida>
  );
}
