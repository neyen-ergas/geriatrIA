import { redirect } from "next/navigation";
import Link from "next/link";
import { PantallaAcceso } from "@/components/pantalla-acceso";
import { createClient } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

const ERROR_MESSAGES: Record<string, string> = {
  missing_fields: "Completá el correo y la contraseña.",
  invalid_credentials: "El correo o la contraseña no son correctos.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; motivo?: string }>;
}) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (data?.claims) {
    redirect("/");
  }

  const { error, motivo } = await searchParams;
  const errorMessage = error ? ERROR_MESSAGES[error] : undefined;

  return (
    <PantallaAcceso
      titulo="Ingresar"
      bajada="Entrá con tu correo y la contraseña que elegiste cuando te invitaron."
      pie={
        <Link
          href="/recuperar"
          className="inline-flex min-h-11 items-center font-semibold text-casona-800 underline hover:text-casona-950"
        >
          Olvidé mi contraseña
        </Link>
      }
    >
      {motivo === "inactividad" && !errorMessage && (
        <p
          role="status"
          className="mb-4 rounded-md border border-ocre-300 bg-ocre-50 p-3 text-base text-ocre-950"
        >
          Cerramos tu sesión porque pasaron 30 minutos sin uso. Volvé a ingresar para
          seguir.
        </p>
      )}
      <LoginForm errorMessage={errorMessage} />
    </PantallaAcceso>
  );
}
