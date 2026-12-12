import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BOTON_BIENVENIDA, PantallaBienvenida } from "@/components/pantalla-bienvenida";
import { Button } from "@/components/ui";
import { esTipoEnlace, esTokenInvitacion } from "@/lib/invitacion-cuenta";
import { empezarBienvenida } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Bienvenida · geriatrIA",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * Paso 1. Abrir esta página no gasta el enlace: solo muestra qué va a pasar y
 * el botón «Empezar». La verificación ocurre al tocarlo. Con `type=recovery` es
 * el enlace de contraseña nueva para quien ya tiene cuenta.
 */
export default async function BienvenidaPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string }>;
}): Promise<React.ReactElement> {
  const { token_hash: tokenHash, type: tipo } = await searchParams;
  if (!esTipoEnlace(tipo) || !esTokenInvitacion(tokenHash)) {
    redirect("/bienvenida/vencido");
  }
  const nueva = tipo === "recovery";
  return (
    <PantallaBienvenida
      paso={1}
      titulo={
        nueva
          ? "Vamos a elegir tu contraseña nueva"
          : "¡Hola! Te damos la bienvenida a geriatrIA"
      }
      bajada={
        nueva
          ? "Tu cuenta y tus datos siguen igual. Solo cambia la contraseña."
          : "Es el sistema que usa la residencia para organizar el día a día."
      }
    >
      <p className="text-xl font-semibold text-piedra-950">Vas a hacer dos cosas:</p>
      <ol className="mt-4 space-y-3 text-xl text-piedra-900">
        <li className="flex items-start gap-3">
          <Numero>1</Numero>
          {nueva ? "Elegir tu contraseña nueva." : "Elegir tu contraseña."}
        </li>
        <li className="flex items-start gap-3">
          <Numero>2</Numero>
          {nueva ? "Volver a entrar al sistema." : "Entrar al sistema."}
        </li>
      </ol>
      <p className="mt-5 text-lg text-piedra-700">
        {nueva ? "Lleva un minuto." : "Lleva un par de minutos."}
      </p>
      <form action={empezarBienvenida} className="mt-6">
        <input type="hidden" name="token_hash" value={tokenHash} />
        <input type="hidden" name="type" value={tipo} />
        <Button type="submit" size="lg" className={BOTON_BIENVENIDA}>
          Empezar
        </Button>
      </form>
    </PantallaBienvenida>
  );
}

function Numero({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-casona-800 text-lg font-bold text-white"
    >
      {children}
    </span>
  );
}
