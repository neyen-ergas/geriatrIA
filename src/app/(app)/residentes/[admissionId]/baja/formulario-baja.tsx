"use client";

import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { useActionState } from "react";
import { LoaderCircle, LogOut, Save } from "lucide-react";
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

/**
 * Formulario de fecha y motivo de la baja. Sirve para registrarla y, con
 * `correccion`, para corregir una baja ya registrada con sus valores actuales.
 */
export function FormularioBaja({
  formAction,
  hoy,
  correccion,
}: {
  formAction: AccionBaja;
  hoy: string;
  correccion?: { dischargedAt: string; dischargeReason: string | null };
}) {
  const [estado, action, pendiente] = useActionState(formAction, {
    errores: {},
    mensaje: null,
    valores: correccion
      ? {
          discharged_at: correccion.dischargedAt,
          discharge_reason: correccion.dischargeReason ?? "",
        }
      : { discharged_at: hoy },
  } satisfies EstadoBajaResidente);

  return (
    <form action={action} className="mt-6 space-y-6" noValidate>
      {estado.mensaje && (
        <Aviso
          tono="error"
          titulo={
            correccion
              ? "No se pudo guardar la corrección"
              : "No se pudo registrar la baja"
          }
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
        <BotonEnlace
          href={correccion ? "/residentes?estado=bajas" : "/residentes"}
          variant="outline"
          size="lg"
        >
          Cancelar
        </BotonEnlace>
        <Button
          type="submit"
          size="lg"
          variant={correccion ? "primary" : "danger"}
          disabled={pendiente}
        >
          {pendiente ? (
            <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : correccion ? (
            <Save className="h-5 w-5" aria-hidden="true" />
          ) : (
            <LogOut className="h-5 w-5" aria-hidden="true" />
          )}
          {pendiente
            ? correccion
              ? "Guardando…"
              : "Registrando…"
            : correccion
              ? "Guardar corrección"
              : "Confirmar baja"}
        </Button>
      </div>
    </form>
  );
}
