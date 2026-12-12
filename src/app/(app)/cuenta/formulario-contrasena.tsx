"use client";

import { useActionState } from "react";
import { Aviso, Button, Input, Label } from "@/components/ui";
import { cambiarContrasena } from "./actions";

export function FormularioCambioContrasena(): React.ReactElement {
  const [estado, accion, pendiente] = useActionState(cambiarContrasena, {});
  if (estado.actualizada) {
    return (
      <Aviso tono="exito" titulo="Listo, tu contraseña cambió.">
        La próxima vez entrás con la nueva.
      </Aviso>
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
        <p id="contrasena-ayuda" className="mt-1.5 text-base text-piedra-600">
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
        <Aviso tono="error" titulo="No pudimos cambiar la contraseña">
          {estado.error}
        </Aviso>
      )}
      <Button type="submit" size="lg" disabled={pendiente} className="w-full sm:w-auto">
        {pendiente ? "Guardando…" : "Cambiar contraseña"}
      </Button>
    </form>
  );
}
