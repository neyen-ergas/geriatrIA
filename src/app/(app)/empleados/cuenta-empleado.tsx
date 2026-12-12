"use client";

import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { useActionState, useId, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Aviso, Button, Card, CLASES_ENLACE, Label, Select } from "@/components/ui";
import type { Acceso } from "@/lib/accesos-datos";
import { ETIQUETAS_ROL, esRol } from "@/lib/permisos";
import { desvincularCuenta, vincularCuenta } from "./cuenta-actions";

const INICIAL = { error: null, ok: false };

export function CuentaEmpleado({
  empleadoId,
  inactivo,
  cuentas,
}: {
  empleadoId: string;
  inactivo: boolean;
  cuentas: Acceso[];
}) {
  const vinculada = cuentas.find(cuenta => cuenta.employee_id === empleadoId);
  const disponibles = cuentas.filter(cuenta => !cuenta.employee_id && esRol(cuenta.role));
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-xl font-bold text-piedra-950">Cuenta de acceso</h2>
      {vinculada ? (
        <CuentaVinculada
          key={`${vinculada.user_id}-${vinculada.updated_at}`}
          empleadoId={empleadoId}
          cuenta={vinculada}
        />
      ) : (
        <>
          <p className="mt-2 text-base text-piedra-700">
            Esta ficha no tiene una cuenta vinculada.
          </p>
          {!inactivo && (
            <SelectorCuenta
              key={disponibles
                .map(cuenta => `${cuenta.user_id}-${cuenta.updated_at}`)
                .join(",")}
              empleadoId={empleadoId}
              cuentas={disponibles}
            />
          )}
          {inactivo && (
            <p className="mt-3 text-base text-piedra-700">
              No se asignan cuentas nuevas a empleados dados de baja.
            </p>
          )}
        </>
      )}
      <Link
        href="/accesos"
        className={`${CLASES_ENLACE} mt-3 inline-flex min-h-11 items-center text-base`}
      >
        Administrar perfiles y accesos
      </Link>
    </Card>
  );
}

function CuentaVinculada({ empleadoId, cuenta }: { empleadoId: string; cuenta: Acceso }) {
  const [estado, action, pendiente] = useActionState(
    desvincularCuenta.bind(null, empleadoId, cuenta.user_id, cuenta.updated_at),
    INICIAL,
  );
  return (
    <>
      <p className="mt-2 break-all text-base font-semibold text-piedra-950">
        {cuenta.email || "Cuenta sin correo"}
      </p>
      <p className="mt-1 text-base text-piedra-700">
        {esRol(cuenta.role) ? ETIQUETAS_ROL[cuenta.role] : "Sin perfil"} ·{" "}
        {cuenta.enabled ? "Habilitada" : "Suspendida"}
      </p>
      {cuenta.enabled && (
        <Aviso
          tono="pendiente"
          className="mt-4"
          titulo="Antes de dar de baja al empleado, suspendé esta cuenta desde Accesos."
        />
      )}
      <details className="group mt-4 text-base">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-md font-semibold text-casona-800 underline decoration-casona-800/40 underline-offset-[0.2em] hover:text-casona-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700 [&::-webkit-details-marker]:hidden">
          <ChevronRight
            className="h-5 w-5 shrink-0 transition-transform duration-150 group-open:rotate-90"
            aria-hidden="true"
          />
          Corregir vínculo
        </summary>
        <p className="my-3 max-w-[70ch] leading-relaxed text-piedra-700">
          Desvincular separa la cuenta de esta ficha. No suspende el acceso ni cambia el
          perfil; el cambio queda registrado.
        </p>
        <form action={action}>
          <Button type="submit" variant="outline" disabled={pendiente}>
            {pendiente ? "Guardando…" : "Desvincular cuenta"}
          </Button>
        </form>
      </details>
      {estado.error && (
        <Aviso
          tono="error"
          className="mt-3"
          titulo={estado.error}
          accion={
            pideRecargar(estado.error) ? (
              <BotonRecargar mensaje={estado.error} />
            ) : undefined
          }
        />
      )}
    </>
  );
}

function SelectorCuenta({
  empleadoId,
  cuentas,
}: {
  empleadoId: string;
  cuentas: Acceso[];
}) {
  const id = useId();
  const [seleccion, setSeleccion] = useState("");
  const [estado, action, pendiente] = useActionState(
    vincularCuenta.bind(null, empleadoId),
    INICIAL,
  );
  const cuenta = cuentas.find(candidata => candidata.user_id === seleccion);
  if (!cuentas.length)
    return (
      <p className="mt-3 text-base leading-relaxed text-piedra-700">
        No hay cuentas con perfil disponibles. Asigná primero un perfil desde Accesos; no
        hace falta habilitarlo para vincularlo.
      </p>
    );
  return (
    <form action={action} className="mt-4">
      <p className="mb-3 text-base leading-relaxed text-piedra-700">
        Elegí la cuenta de esta persona. Vincular no crea usuarios, no habilita el acceso
        ni cambia permisos.
      </p>
      <fieldset disabled={pendiente} className="space-y-3">
        <Label htmlFor={id}>Cuenta existente</Label>
        <Select
          id={id}
          name="cuenta"
          required
          value={seleccion}
          onChange={evento => setSeleccion(evento.target.value)}
          className="w-full"
        >
          <option value="">Elegir cuenta…</option>
          {cuentas.map(candidata => (
            <option key={candidata.user_id} value={candidata.user_id}>
              {candidata.email || "Sin correo"} ·{" "}
              {candidata.enabled ? "Habilitada" : "Suspendida"}
            </option>
          ))}
        </Select>
        <input type="hidden" name="version" value={cuenta?.updated_at || ""} />
        <Button
          type="submit"
          variant="outline"
          disabled={!cuenta}
          className="w-full sm:w-auto"
        >
          Vincular cuenta
        </Button>
      </fieldset>
      {estado.error && (
        <Aviso
          tono="error"
          className="mt-3"
          titulo={estado.error}
          accion={
            pideRecargar(estado.error) ? (
              <BotonRecargar mensaje={estado.error} />
            ) : undefined
          }
        />
      )}
    </form>
  );
}
