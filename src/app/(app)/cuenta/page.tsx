import type { Metadata } from "next";
import { Card } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { ETIQUETAS_ROL } from "@/lib/permisos";
import { createClient } from "@/lib/supabase/server";
import { FormularioCambioContrasena } from "./formulario-contrasena";

export const metadata: Metadata = {
  title: "Mi cuenta · geriatrIA",
  referrer: "no-referrer",
};

export default async function CuentaPage(): Promise<React.ReactElement> {
  const rol = await requerirSesion();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const correo = typeof data?.claims?.email === "string" ? data.claims.email : null;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-piedra-950">Mi cuenta</h1>
        <p className="mt-2 max-w-2xl text-base text-piedra-700">
          Tus datos de ingreso y el cambio de contraseña.
        </p>
      </header>

      <Card className="p-5 sm:p-6">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-base text-piedra-600">Usuario</dt>
            <dd className="text-lg font-semibold break-all text-piedra-950">
              {correo ?? "Sin correo"}
            </dd>
          </div>
          <div>
            <dt className="text-base text-piedra-600">Perfil</dt>
            <dd className="text-lg font-semibold text-piedra-950">
              {ETIQUETAS_ROL[rol]}
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-base text-piedra-600">
          Para cambiar el perfil o el correo, pedíselo a un Administrador.
        </p>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 text-xl font-bold text-piedra-950">Cambiar contraseña</h2>
        <FormularioCambioContrasena />
      </Card>
    </div>
  );
}
