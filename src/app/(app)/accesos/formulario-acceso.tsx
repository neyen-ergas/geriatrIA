"use client";

import { CheckCircle2 } from "lucide-react";
import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { useActionState, useId } from "react";
import Link from "next/link";
import {
  Aviso,
  Badge,
  Button,
  CLASES_ENLACE,
  Card,
  Label,
  Select,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import { ETIQUETAS_ROL, ROLES, esRol } from "@/lib/permisos";
import type { Acceso } from "@/lib/accesos-datos";
import { borrarCuenta, guardarAcceso } from "./actions";
import { BorrarParaSiempre } from "@/components/borrar-para-siempre";
import { NuevaContrasenaPorWhatsApp } from "./enlace-nueva-contrasena";

export function FormularioAcceso({ acceso }: { acceso: Acceso }) {
  const id = useId();
  const [estado, action, pendiente] = useActionState(
    guardarAcceso.bind(null, acceso.user_id, acceso.updated_at),
    { error: null, ok: false },
  );
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold break-all text-piedra-950">
            {acceso.email || "Cuenta sin correo"}
          </h2>
          <p className="mt-0.5 text-base text-piedra-700">
            {esRol(acceso.role) ? ETIQUETAS_ROL[acceso.role] : "Sin perfil asignado"}
          </p>
        </div>
        <Badge
          className={cn(
            acceso.enabled
              ? "border-casona-200 bg-casona-50 text-casona-800"
              : "border-piedra-300 bg-piedra-100 text-piedra-700",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "h-2 w-2 rounded-sm",
              acceso.enabled ? "bg-casona-700" : "bg-piedra-500",
            )}
          />
          {acceso.enabled ? "Habilitado" : "Sin acceso"}
        </Badge>
      </div>

      {acceso.employee_id ? (
        <p className="mt-3 flex flex-wrap items-center gap-x-2 text-base text-piedra-700">
          Empleado:{" "}
          <Link
            href={`/empleados/${acceso.employee_id}`}
            className={cn(CLASES_ENLACE, "inline-flex min-h-11 items-center break-words")}
          >
            {acceso.employee_name}
          </Link>
          {acceso.employee_terminated_at && (
            <span className="font-semibold text-oxido-700">· Dado de baja</span>
          )}
        </p>
      ) : null}
      <form action={action} className="mt-4 border-t border-piedra-200 pt-4">
        <fieldset
          disabled={pendiente}
          className="flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-end"
        >
          <div className="sm:min-w-44">
            <Label htmlFor={`${id}-rol`}>Perfil</Label>
            <Select id={`${id}-rol`} name="rol" defaultValue={acceso.role || "readonly"}>
              {ROLES.map(rol => (
                <option key={rol} value={rol}>
                  {ETIQUETAS_ROL[rol]}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:min-w-44">
            <Label htmlFor={`${id}-estado`}>Acceso</Label>
            <Select
              id={`${id}-estado`}
              name="habilitado"
              defaultValue={acceso.enabled ? "si" : "no"}
            >
              <option value="si" disabled={Boolean(acceso.employee_terminated_at)}>
                Habilitado
              </option>
              <option value="no">Suspendido</option>
            </Select>
          </div>
          <Button
            type="submit"
            variant="outline"
            disabled={pendiente}
            className="w-full sm:w-auto"
          >
            {pendiente ? "Guardando…" : "Guardar acceso"}
          </Button>
        </fieldset>
        {acceso.employee_terminated_at && (
          <p className="mt-3 text-base text-piedra-700">
            La cuenta debe permanecer suspendida mientras esté vinculada a un empleado
            dado de baja.
          </p>
        )}
        {estado.error && (
          <Aviso
            tono="error"
            titulo={estado.error}
            className="mt-3"
            accion={
              pideRecargar(estado.error) ? (
                <BotonRecargar mensaje={estado.error} />
              ) : undefined
            }
          />
        )}
        {estado.ok && (
          <p
            role="status"
            className="mt-3 flex items-center gap-2 text-base font-semibold text-casona-800"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            Acceso guardado.
          </p>
        )}
      </form>
      {acceso.enabled && acceso.email && (
        <NuevaContrasenaPorWhatsApp usuarioId={acceso.user_id} correo={acceso.email} />
      )}
      {!acceso.enabled && (
        <BorrarParaSiempre
          className="mt-4 border-t border-piedra-200 pt-4"
          accion={borrarCuenta.bind(null, acceso.user_id, acceso.updated_at)}
          pregunta={`¿Borrar la cuenta ${acceso.email || "sin correo"} para siempre? No se puede deshacer.`}
        />
      )}
    </Card>
  );
}
