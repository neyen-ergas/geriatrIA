"use client";

import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Botón dentro del campo de contraseña para verla mientras se escribe. Solo
 * cambia el `type` del campo en el navegador; no toca lo que se envía.
 * El nombre ("Mostrar contraseña") no cambia, para que coincida con lo que se
 * ve; `aria-pressed` y el fondo marcado dicen si está activo.
 */
export function BotonVerContrasena({
  controla,
  visible,
  onCambiar,
}: {
  controla: string;
  visible: boolean;
  onCambiar: () => void;
}): React.ReactElement {
  const Icono = visible ? EyeOff : Eye;
  return (
    <button
      type="button"
      onClick={onCambiar}
      aria-label="Mostrar contraseña"
      aria-pressed={visible}
      aria-controls={controla}
      className={cn(
        "absolute inset-y-0 right-0 flex min-w-11 items-center justify-center gap-1.5 rounded-r-md border-l px-3.5 text-base font-semibold transition-colors duration-150",
        "focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:outline-none focus-visible:ring-inset",
        visible
          ? "border-piedra-300 bg-piedra-200 text-piedra-950"
          : "border-transparent text-piedra-700 hover:bg-piedra-100 hover:text-piedra-950",
      )}
    >
      <Icono className="h-5 w-5 shrink-0" aria-hidden="true" />
      Mostrar
    </button>
  );
}
