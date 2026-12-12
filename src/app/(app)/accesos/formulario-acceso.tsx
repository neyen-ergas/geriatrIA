"use client";

import { BotonRecargar } from "@/components/boton-recargar";
import { useActionState, useId } from "react";
import Link from "next/link";
import { Button, Card, Label, Select } from "@/components/ui";
import { cn } from "@/lib/utils";
import { ETIQUETAS_ROL, ROLES, esRol } from "@/lib/permisos";
import type { Acceso } from "@/lib/accesos-datos";
import { guardarAcceso } from "./actions";
import { NuevaContrasenaPorWhatsApp } from "./enlace-nueva-contrasena";

export function FormularioAcceso({ acceso }: { acceso: Acceso }) {
  const id = useId();
  const [estado, action, pendiente] = useActionState(
    guardarAcceso.bind(null, acceso.user_id, acceso.updated_at),
    { error: null, ok: false },
  );
  return (
    <Card className="p-6 transition-colors hover:border-piedra-300/80">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="break-all text-base font-bold text-piedra-900">
            {acceso.email || "Cuenta sin correo"}
          </h2>
          <p className="mt-0.5 text-sm text-piedra-500">
            {esRol(acceso.role) ? ETIQUETAS_ROL[acceso.role] : "Sin perfil asignado"}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-semibold border",
            acceso.enabled
              ? "bg-casona-50 text-casona-700 border-casona-200/80"
              : "bg-piedra-100 text-piedra-600 border-piedra-200/80",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              acceso.enabled ? "bg-casona-500" : "bg-piedra-400",
            )}
          />
          {acceso.enabled ? "Habilitado" : "Sin acceso"}
        </span>
      </div>

      {acceso.employee_id ? (
        <p className="mt-3 text-sm text-piedra-600">
          Empleado:{" "}
          <Link
            href={`/empleados/${acceso.employee_id}`}
            className="font-semibold text-cobalto-800 hover:text-cobalto-950 underline"
          >
            {acceso.employee_name}
          </Link>
          {acceso.employee_terminated_at && (
            <span className="ml-2 text-oxido-600 font-medium">· Dado de baja</span>
          )}
        </p>
      ) : (
        <p className="mt-3 text-sm text-piedra-500">
          Sin ficha vinculada.{" "}
          <Link href="/empleados" className="text-cobalto-700 underline font-medium">
            Vincular desde Empleados
          </Link>
        </p>
      )}
      <form action={action} className="mt-5 border-t border-piedra-100 pt-4">
        <fieldset disabled={pendiente} className="flex flex-wrap items-end gap-3.5">
          <div>
            <Label htmlFor={`${id}-rol`}>Perfil</Label>
            <Select id={`${id}-rol`} name="rol" defaultValue={acceso.role || "readonly"}>
              {ROLES.map(rol => (
                <option key={rol} value={rol}>
                  {ETIQUETAS_ROL[rol]}
                </option>
              ))}
            </Select>
          </div>
          <div>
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
          <Button type="submit" disabled={pendiente} className="min-h-11">
            {pendiente ? "Guardando…" : "Guardar acceso"}
          </Button>
        </fieldset>
        {acceso.employee_terminated_at && (
          <p className="mt-3 text-sm text-piedra-500">
            La cuenta debe permanecer suspendida mientras esté vinculada a un empleado
            dado de baja.
          </p>
        )}
        {estado.error && (
          <p role="alert" className="mt-3 text-base text-oxido-700">
            {estado.error}
            <BotonRecargar mensaje={estado.error} />
          </p>
        )}
        {estado.ok && (
          <p role="status" className="mt-3 text-sm text-casona-700">
            Acceso guardado.
          </p>
        )}
      </form>
      {acceso.enabled && acceso.email && (
        <NuevaContrasenaPorWhatsApp usuarioId={acceso.user_id} correo={acceso.email} />
      )}
    </Card>
  );
}
