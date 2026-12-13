import type { Metadata } from "next";
import Link from "next/link";
import { PantallaBienvenida } from "@/components/pantalla-bienvenida";

export const metadata: Metadata = {
  title: "El enlace ya no sirve · geriatrIA",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * Un enlace de invitación vencido o ya usado. No manda a «Olvidé mi contraseña»:
 * sin SMTP propio ese correo puede no llegar, y la salida que siempre funciona es
 * pedirle un enlace nuevo a quien invitó.
 */
export default function EnlaceVencidoPage(): React.ReactElement {
  return (
    <PantallaBienvenida
      titulo="Este enlace ya no sirve"
      bajada="No hiciste nada mal. Pasa cuando el enlace ya se usó o cuando pasó más de una hora desde que te lo mandaron."
    >
      <h2 className="text-2xl font-bold text-piedra-950">Qué hacer</h2>
      <ol className="mt-4 list-decimal space-y-3 pl-6 text-xl text-piedra-900">
        <li>Avisale a la persona que te mandó el enlace.</li>
        <li>Pedile que te mande uno nuevo por WhatsApp.</li>
        <li>Tocá el enlace nuevo apenas te llegue.</li>
      </ol>
      <p className="mt-6 text-lg text-piedra-700">
        ¿Lo pediste vos con «Olvidé mi contraseña»?{" "}
        <Link href="/recuperar" className="font-semibold text-casona-800 underline">
          Pedí otro correo
        </Link>
        .
      </p>
      <p className="mt-6 text-lg text-piedra-700">¿Ya elegiste tu contraseña antes?</p>
      <Link
        href="/login"
        className="mt-2 inline-flex min-h-14 w-full items-center justify-center rounded-md border border-piedra-300 bg-white px-5 text-xl font-semibold text-piedra-900 hover:bg-piedra-50"
      >
        Entrar con mi correo y contraseña
      </Link>
    </PantallaBienvenida>
  );
}
