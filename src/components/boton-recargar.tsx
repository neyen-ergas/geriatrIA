"use client";

import { RotateCw } from "lucide-react";

/** Los mensajes de conflicto piden recargar; acá se detecta ese pedido. */
export function pideRecargar(mensaje: unknown): boolean {
  return typeof mensaje === "string" && /recarg|volv[eé] a cargar/i.test(mensaje);
}

/**
 * Cuando un error pide volver a cargar, ofrece el botón en lugar de esperar que
 * la persona sepa recargar el navegador. Con cualquier otro mensaje no muestra nada.
 */
export function BotonRecargar({ mensaje }: { mensaje: unknown }) {
  if (!pideRecargar(mensaje)) return null;
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-oxido-300 bg-white px-4 py-2 text-base font-semibold text-oxido-900 transition-colors duration-150 hover:bg-oxido-50 focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:ring-offset-2 focus-visible:outline-none sm:w-fit"
    >
      <RotateCw className="h-5 w-5 shrink-0" aria-hidden="true" />
      Volver a cargar la página
    </button>
  );
}
