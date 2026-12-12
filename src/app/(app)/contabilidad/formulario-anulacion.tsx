"use client";

import { BotonRecargar } from "@/components/boton-recargar";
import { useActionState, useId } from "react";
import { ChevronDown } from "lucide-react";
import { usePuedeGestionar } from "@/components/permisos";
import { Button, Label, Textarea } from "@/components/ui";
import type { EstadoAnulacion } from "@/lib/anular-pagos";
import { cn } from "@/lib/utils";

export function FormularioAnulacion({
  tipo,
  formAction,
  className,
}: {
  tipo: "pago" | "cuota";
  formAction: (anterior: EstadoAnulacion, datos: FormData) => Promise<EstadoAnulacion>;
  className?: string;
}): React.ReactElement | null {
  const puedeGestionar = usePuedeGestionar();
  const id = useId();
  const [estado, action, pendiente] = useActionState(formAction, {
    motivo: "",
    error: null,
  } as EstadoAnulacion);
  if (!puedeGestionar) return null;
  return (
    <details
      className={cn("group mt-4 rounded-md border border-oxido-200 bg-white", className)}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-md px-4 py-2 text-base font-semibold text-oxido-800 hover:bg-oxido-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700 [&::-webkit-details-marker]:hidden">
        Anular {tipo === "pago" ? "pago" : "cuota"}
        <ChevronDown
          className="h-5 w-5 shrink-0 transition-transform duration-150 group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <form action={action} className="space-y-3 border-t border-oxido-200 p-4">
        <p className="text-base leading-relaxed text-piedra-700">
          {tipo === "pago"
            ? "El pago dejará de descontarse del saldo. Esta acción corrige el registro; no realiza una devolución de dinero."
            : "La cuota dejará de generar deuda. Su historial permanecerá disponible."}
        </p>
        {estado.error && (
          <div
            role="alert"
            id={`${id}-error`}
            className="text-base font-semibold text-oxido-700"
          >
            {estado.error}
            <BotonRecargar mensaje={estado.error} />
          </div>
        )}
        <fieldset disabled={pendiente || estado.bloqueado} className="space-y-3">
          <div>
            <Label htmlFor={id}>Motivo de la anulación *</Label>
            <Textarea
              id={id}
              name="motivo"
              required
              defaultValue={estado.motivo}
              aria-invalid={estado.error ? true : undefined}
              aria-describedby={estado.error ? `${id}-error` : undefined}
            />
          </div>
          <Button type="submit" variant="danger" className="w-full sm:w-auto">
            {pendiente
              ? "Anulando…"
              : `Confirmar anulación ${tipo === "pago" ? "del pago" : "de la cuota"}`}
          </Button>
        </fieldset>
        {estado.bloqueado && (
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => window.location.reload()}
          >
            Volver a cargar el detalle
          </Button>
        )}
      </form>
    </details>
  );
}
