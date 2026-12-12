"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Aviso, Button, Input, Label } from "@/components/ui";
import { BotonVerContrasena } from "./boton-ver-contrasena";
import { login } from "./actions";

const ID_ERROR = "login-error";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full text-lg">
      {pending ? (
        <>
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          Ingresando…
        </>
      ) : (
        "Ingresar"
      )}
    </Button>
  );
}

export function LoginForm({ errorMessage }: { errorMessage?: string }) {
  const [mostrarPassword, setMostrarPassword] = useState(false);
  // El error del servidor no dice qué campo falló: se asocia a los dos.
  const conError = errorMessage
    ? { "aria-invalid": true, "aria-describedby": ID_ERROR }
    : {};

  return (
    <form action={login} className="space-y-5">
      <div>
        <Label htmlFor="email">Correo electrónico</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="usuario@residencia.com"
          autoFocus
          required
          className="min-h-12 text-lg"
          {...conError}
        />
      </div>

      <div>
        <Label htmlFor="password">Contraseña</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={mostrarPassword ? "text" : "password"}
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            className="min-h-12 pr-32 text-lg"
            {...conError}
          />
          <BotonVerContrasena
            controla="password"
            visible={mostrarPassword}
            onCambiar={() => setMostrarPassword(!mostrarPassword)}
          />
        </div>
      </div>

      {errorMessage && (
        <div id={ID_ERROR}>
          <Aviso tono="error" titulo={errorMessage} />
        </div>
      )}

      <SubmitButton />
    </form>
  );
}
