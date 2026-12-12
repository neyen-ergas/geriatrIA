"use client";

import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { useActionState } from "react";
import { LoaderCircle, LogOut } from "lucide-react";
import {
  Aviso,
  BotonEnlace,
  Button,
  Card,
  Input,
  Label,
  Textarea,
} from "@/components/ui";
import type { EstadoBajaResidente } from "@/lib/baja-residente";

type AccionBaja = (
  estadoAnterior: EstadoBajaResidente,
  formData: FormData,
) => Promise<EstadoBajaResidente>;

function ErrorCampo({ id, mensaje }: { id: string; mensaje?: string }) {
  if (!mensaje) return null;

  return (
    <p id={id} className="mt-1.5 text-base text-oxido-700">
      {mensaje}
    </p>
  );
}

export function FormularioBaja({
  formAction,
  hoy,
}: {
  formAction: AccionBaja;
  hoy: string;
}) {
  const [estado, action, pendiente] = useActionState(formAction, {
    errores: {},
    mensaje: null,
    valores: { discharged_at: hoy },
  } satisfies EstadoBajaResidente);

  return (
    <form action={action} className="mt-6 space-y-6" noValidate>
      {estado.mensaje && (
        <Aviso
          tono="error"
          titulo="No se pudo registrar la baja"
          accion={
            pideRecargar(estado.mensaje) ? (
              <BotonRecargar mensaje={estado.mensaje} />
            ) : undefined
          }
        >
          {estado.mensaje}
        </Aviso>
      )}

      <Card className="p-5 sm:p-6">
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <Label htmlFor="discharged_at">Fecha de baja *</Label>
            <Input
              id="discharged_at"
              name="discharged_at"
              type="date"
              max={hoy}
              defaultValue={estado.valores.discharged_at ?? hoy}
              required
              aria-invalid={Boolean(estado.errores.discharged_at)}
              aria-describedby={
                estado.errores.discharged_at ? "discharged_at-error" : undefined
              }
            />
            <ErrorCampo id="discharged_at-error" mensaje={estado.errores.discharged_at} />
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="discharge_reason">Motivo de la baja *</Label>
            <Textarea
              id="discharge_reason"
              name="discharge_reason"
              rows={4}
              placeholder="Explicá brevemente por qué finaliza el ingreso"
              defaultValue={estado.valores.discharge_reason}
              required
              aria-invalid={Boolean(estado.errores.discharge_reason)}
              aria-describedby={
                estado.errores.discharge_reason ? "discharge_reason-error" : undefined
              }
            />
            <ErrorCampo
              id="discharge_reason-error"
              mensaje={estado.errores.discharge_reason}
            />
          </div>
        </div>
      </Card>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <BotonEnlace href="/residentes" variant="outline" size="lg">
          Cancelar
        </BotonEnlace>
        <Button type="submit" size="lg" variant="danger" disabled={pendiente}>
          {pendiente ? (
            <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="h-5 w-5" aria-hidden="true" />
          )}
          {pendiente ? "Registrando…" : "Confirmar baja"}
        </Button>
      </div>
    </form>
  );
}
