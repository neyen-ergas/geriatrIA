import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { PantallaBienvenida } from "@/components/pantalla-bienvenida";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Listo · geriatrIA",
  robots: { index: false, follow: false },
};

/**
 * Paso 3. La sesión ya está abierta: entrar lleva a Inicio con el recorrido. Con
 * `modo=nueva` (contraseña nueva) va a Inicio sin recorrido, porque ya lo conoce.
 */
export default async function ListoBienvenidaPage({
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
  if (error || !user) redirect("/login");
  return (
    <PantallaBienvenida
      paso={3}
      titulo={
        nueva ? "¡Listo! Ya tenés tu contraseña nueva" : "¡Listo! Ya tenés tu cuenta"
      }
    >
      <div className="flex items-start gap-3">
        <CircleCheck
          className="mt-1 h-8 w-8 shrink-0 text-casona-700"
          aria-hidden="true"
        />
        <p className="text-xl text-piedra-900">
          La próxima vez que entres a geriatrIA te va a pedir estas dos cosas:
        </p>
      </div>
      <dl className="mt-5 space-y-4 rounded-md border border-casona-200 bg-casona-50 p-4">
        <div>
          <dt className="text-lg text-piedra-800">Tu usuario (tu correo)</dt>
          <dd className="text-xl font-bold break-all text-piedra-950">{user.email}</dd>
        </div>
        <div>
          <dt className="text-lg text-piedra-800">Tu contraseña</dt>
          <dd className="text-xl font-bold text-piedra-950">
            {nueva ? "La nueva, la que acabás de elegir" : "La que acabás de elegir"}
          </dd>
        </div>
      </dl>
      <p className="mt-5 text-lg text-piedra-700">
        Si un día te la olvidás, pedile a quien administra geriatrIA en la residencia que
        te mande un enlace nuevo por WhatsApp.
      </p>
      <Link
        href={nueva ? "/" : "/?bienvenida=1"}
        className="mt-6 inline-flex min-h-14 w-full items-center justify-center rounded-md border border-casona-800 bg-casona-700 px-5 text-xl font-semibold text-white hover:bg-casona-800"
      >
        Entrar a geriatrIA
      </Link>
    </PantallaBienvenida>
  );
}
