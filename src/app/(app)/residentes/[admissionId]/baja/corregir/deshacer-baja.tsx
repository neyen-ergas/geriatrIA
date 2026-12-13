"use client";

import { useActionState, useState } from "react";
import { LoaderCircle, Undo2 } from "lucide-react";
import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { Aviso, Button, Card } from "@/components/ui";
import type { EstadoDeshacerBaja } from "./actions";

type AccionDeshacer = (
  estadoAnterior: EstadoDeshacerBaja,
  formData: FormData,
) => Promise<EstadoDeshacerBaja>;

/** Reabrir la estadía pide una segunda confirmación en la misma tarjeta. */
export function DeshacerBaja({
  formAction,
  nombre,
}: {
  formAction: AccionDeshacer;
  nombre: string;
}): React.ReactElement {
  const [estado, action, pendiente] = useActionState(formAction, { mensaje: null });
  const [confirmando, setConfirmando] = useState(false);

  return (
    <Card className="mt-8 p-5 sm:p-6">
      <h2 className="text-lg font-bold text-piedra-950">Deshacer la baja</h2>
      <p className="mt-1 text-base text-piedra-700">
        Si la baja se cargó por error, {nombre} vuelve a figurar como residente activo con
        la misma estadía, su cuenta y sus cuotas. Las cuotas de los meses que faltan se
        crean solas.
      </p>
      {estado.mensaje && (
        <Aviso
          tono="error"
          titulo="No se pudo deshacer la baja"
          className="mt-4"
          accion={
            pideRecargar(estado.mensaje) ? (
              <BotonRecargar mensaje={estado.mensaje} />
            ) : undefined
          }
        >
          {estado.mensaje}
        </Aviso>
      )}
      {confirmando ? (
        <form
          action={action}
          className="mt-4 space-y-3 rounded-md border border-ocre-300 bg-ocre-50 p-4"
        >
          <p className="text-base font-semibold text-piedra-900">
            ¿Reabrir la estadía de {nombre}?
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="submit" disabled={pendiente}>
              {pendiente ? (
                <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <Undo2 className="h-5 w-5" aria-hidden="true" />
              )}
              {pendiente ? "Reabriendo…" : "Sí, deshacer la baja"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={pendiente}
              onClick={() => setConfirmando(false)}
            >
              No
            </Button>
          </div>
        </form>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="mt-4"
          onClick={() => setConfirmando(true)}
        >
          <Undo2 className="h-5 w-5" aria-hidden="true" />
          Deshacer la baja
        </Button>
      )}
    </Card>
  );
}
