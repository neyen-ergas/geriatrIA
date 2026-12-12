"use client";

import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { useActionState } from "react";
import { CircleDollarSign, LoaderCircle, LogIn } from "lucide-react";
import {
  Aviso,
  BotonEnlace,
  Button,
  Card,
  Input,
  Label,
  Textarea,
} from "@/components/ui";
import type { EstadoReingreso, ValoresReingreso } from "@/lib/reingreso-residente";

type AccionReingreso = (
  estadoAnterior: EstadoReingreso,
  formData: FormData,
) => Promise<EstadoReingreso>;

function ErrorCampo({ id, mensaje }: { id: string; mensaje?: string }) {
  if (!mensaje) return null;

  return (
    <p id={id} className="mt-1.5 text-base text-oxido-700">
      {mensaje}
    </p>
  );
}

export function FormularioReingreso({
  formAction,
  hoy,
  ultimaBaja,
  valoresIniciales,
}: {
  formAction: AccionReingreso;
  hoy: string;
  ultimaBaja: string;
  valoresIniciales: Partial<ValoresReingreso>;
}) {
  const [estado, action, pendiente] = useActionState(formAction, {
    errores: {},
    mensaje: null,
    valores: { admitted_at: hoy, ...valoresIniciales },
  } satisfies EstadoReingreso);

  return (
    <form action={action} className="mt-6 space-y-6" noValidate>
      {estado.mensaje && (
        <Aviso
          tono="error"
          titulo="No se pudo registrar el reingreso"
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
        <h2 className="text-lg font-bold text-piedra-950">Nuevo ingreso</h2>
        <p className="mt-1 text-base text-piedra-700">
          Estos datos pertenecen a la nueva estadía. La ficha personal y los contactos
          existentes se conservan.
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div>
            <Label htmlFor="admitted_at">Fecha de reingreso *</Label>
            <Input
              id="admitted_at"
              name="admitted_at"
              type="date"
              min={ultimaBaja}
              max={hoy}
              defaultValue={estado.valores.admitted_at ?? hoy}
              required
              aria-invalid={Boolean(estado.errores.admitted_at)}
              aria-describedby={
                estado.errores.admitted_at ? "admitted_at-error" : undefined
              }
            />
            <ErrorCampo id="admitted_at-error" mensaje={estado.errores.admitted_at} />
          </div>

          <div>
            <Label htmlFor="room">Habitación</Label>
            <Input
              id="room"
              name="room"
              placeholder="Ej.: 12 A"
              defaultValue={estado.valores.room}
            />
          </div>

          <div>
            <Label htmlFor="monthly_fee">Cuota mensual (ARS) *</Label>
            <div className="relative">
              <CircleDollarSign
                className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-piedra-600"
                aria-hidden="true"
              />
              <Input
                id="monthly_fee"
                name="monthly_fee"
                type="text"
                inputMode="decimal"
                placeholder="Ej.: 500000 o 500.000"
                defaultValue={estado.valores.monthly_fee}
                className="pl-10"
                required
                aria-invalid={Boolean(estado.errores.monthly_fee)}
                aria-describedby={
                  estado.errores.monthly_fee
                    ? "monthly_fee-error monthly_fee-help"
                    : "monthly_fee-help"
                }
              />
            </div>
            <ErrorCampo id="monthly_fee-error" mensaje={estado.errores.monthly_fee} />
            <p id="monthly_fee-help" className="mt-1.5 text-base text-piedra-600">
              Se propone la cuota anterior; confirmala o actualizala.
            </p>
          </div>

          <div>
            <Label htmlFor="due_day">Día de vencimiento *</Label>
            <Input
              id="due_day"
              name="due_day"
              type="number"
              min="1"
              max="31"
              step="1"
              defaultValue={estado.valores.due_day}
              required
              aria-invalid={Boolean(estado.errores.due_day)}
              aria-describedby={estado.errores.due_day ? "due_day-error" : undefined}
            />
            <ErrorCampo id="due_day-error" mensaje={estado.errores.due_day} />
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="administrative_notes">Observaciones administrativas</Label>
            <Textarea
              id="administrative_notes"
              name="administrative_notes"
              rows={3}
              defaultValue={estado.valores.administrative_notes}
            />
          </div>
        </div>
      </Card>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <BotonEnlace href="/residentes?estado=bajas" variant="outline" size="lg">
          Cancelar
        </BotonEnlace>
        <Button type="submit" size="lg" disabled={pendiente}>
          {pendiente ? (
            <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : (
            <LogIn className="h-5 w-5" aria-hidden="true" />
          )}
          {pendiente ? "Registrando…" : "Confirmar reingreso"}
        </Button>
      </div>
    </form>
  );
}
