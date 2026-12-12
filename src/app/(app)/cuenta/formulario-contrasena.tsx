"use client";

import { useActionState } from "react";
import { Button, Input, Label } from "@/components/ui";
import { cambiarContrasena } from "./actions";

export function FormularioCambioContrasena(): React.ReactElement {
  const [estado, accion, pendiente] = useActionState(cambiarContrasena, {});
  if (estado.actualizada) {
    return (
      <p role="status" className="text-base text-casona-700">
        Listo, tu contraseña cambió. La próxima vez entrás con la nueva.
      </p>
    );
  }
  return (
    <form action={accion} className="max-w-md space-y-4">
      <div>
        <Label htmlFor="actual">Contraseña actual</Label>
        <Input
          id="actual"
          name="actual"
          type="password"
          autoComplete="current-password"
          maxLength={128}
          required
          disabled={pendiente}
        />
      </div>
      <div>
        <Label htmlFor="contrasena">Contraseña nueva</Label>
        <Input
          id="contrasena"
          name="contrasena"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          required
          disabled={pendiente}
          aria-describedby="contrasena-ayuda"
        />
        <p id="contrasena-ayuda" className="mt-1 text-base text-piedra-500">
          Al menos 12 caracteres. Puede ser una frase que recuerdes fácil.
        </p>
      </div>
      <div>
        <Label htmlFor="confirmacion">Repetí la contraseña nueva</Label>
        <Input
          id="confirmacion"
          name="confirmacion"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          required
          disabled={pendiente}
        />
      </div>
      {estado.error && (
        <p role="alert" className="text-base text-oxido-700">
          {estado.error}
        </p>
      )}
      <Button type="submit" disabled={pendiente}>
        {pendiente ? "Guardando…" : "Cambiar contraseña"}
      </Button>
    </form>
  );
}
