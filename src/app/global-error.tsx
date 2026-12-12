"use client";

import "./globals.css";
import { clasesBoton } from "@/components/ui";

/**
 * Reemplaza al layout raíz cuando falla el propio layout, por ejemplo si no
 * se puede verificar la sesión. Por eso arma su propio `<html>` y `<body>`.
 */
export default function ErrorGlobal(_props: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.ReactElement {
  return (
    <html lang="es-AR">
      <body className="antialiased font-sans">
        <main className="flex min-h-dvh items-center justify-center bg-piedra-100 px-4 py-12">
          <div
            role="alert"
            className="w-full max-w-md rounded-md border border-piedra-200 bg-white p-6 text-center sm:p-8"
          >
            <h1 className="text-2xl font-bold break-words text-piedra-950">
              No pudimos cargar geriatrIA
            </h1>
            <p className="my-3 text-base leading-relaxed text-piedra-700">
              Volvé a cargar la página. Si el problema continúa, intentá más tarde o
              contactá al responsable.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className={clasesBoton("primary", "lg", "mt-4 w-full")}
            >
              Volver a cargar
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
