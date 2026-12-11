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
      className="mt-2 flex min-h-11 w-fit items-center gap-2 rounded-md border border-oxido-300 bg-white px-3.5 text-base font-semibold text-oxido-900 hover:bg-oxido-50"
    >
      <RotateCw className="h-4 w-4" aria-hidden="true" />
      Volver a cargar la página
    </button>
  );
}
