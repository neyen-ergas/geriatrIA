"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button, Card, Input, Label, Select } from "@/components/ui";
import { ETIQUETAS_ROL, ROLES } from "@/lib/permisos";
import { invitarCuenta } from "./actions";

export function FormularioInvitacion() {
  const [estado, action, pendiente] = useActionState(invitarCuenta, {
    error: null,
    enviadaA: null,
  });
  const formulario = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.enviadaA) formulario.current?.reset();
  }, [estado.enviadaA]);
  return (
    <Card className="p-6">
      <h2 className="text-xl font-bold text-piedra-950">Invitar a una persona</h2>
      <p className="mt-1 text-base text-piedra-700">
        Le llega un correo con un enlace para elegir su contraseña. Ya entra con el perfil
        que elijas acá.
      </p>
      <form ref={formulario} action={action} className="mt-4">
        <fieldset disabled={pendiente} className="flex flex-wrap items-end gap-3.5">
          <div className="min-w-64 flex-1">
            <Label htmlFor="invitacion-correo">Correo de la persona</Label>
            <Input
              id="invitacion-correo"
              name="correo"
              type="email"
              autoComplete="off"
              inputMode="email"
              placeholder="nombre@gmail.com"
              required
            />
          </div>
          <div>
            <Label htmlFor="invitacion-rol">Perfil</Label>
            <Select id="invitacion-rol" name="rol" defaultValue="readonly">
              {ROLES.map(rol => (
                <option key={rol} value={rol}>
                  {ETIQUETAS_ROL[rol]}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit" disabled={pendiente} className="min-h-11">
            {pendiente ? "Enviando…" : "Mandar invitación"}
          </Button>
        </fieldset>
        {estado.error && (
          <p role="alert" className="mt-3 text-base text-oxido-700">
            {estado.error}
          </p>
        )}
        {estado.enviadaA && (
          <p role="status" className="mt-3 text-base text-casona-700">
            Listo. Le mandamos la invitación a {estado.enviadaA}. Si no la ve, que revise
            el correo no deseado. Si el enlace se le vence, puede usar «Olvidé mi
            contraseña» en la pantalla de ingreso.
          </p>
        )}
      </form>
    </Card>
  );
}
