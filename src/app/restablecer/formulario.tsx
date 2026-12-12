"use client";

import { useActionState, useState } from "react";
import { Aviso, BotonEnlace, Button, Input, Label } from "@/components/ui";
import { BotonVerContrasena } from "@/app/login/boton-ver-contrasena";
import { actualizarContrasena } from "./actions";

/** Ubica el mensaje del servidor junto al campo al que se refiere. */
function campoDelError(error: string | undefined): "contrasena" | "confirmacion" | null {
  if (!error) return null;
  if (/coinciden/i.test(error)) return "confirmacion";
  if (/caracteres|diferente|segura/i.test(error)) return "contrasena";
  return null;
}

function CampoContrasena({
  id,
  etiqueta,
  ayuda,
  error,
  pendiente,
}: {
  id: "contrasena" | "confirmacion";
  etiqueta: string;
  ayuda?: string;
  error?: string;
  pendiente: boolean;
}): React.ReactElement {
  const [visible, setVisible] = useState(false);
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = error ? `${id}-error` : undefined;
  const describe = [idError, idAyuda].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <Label htmlFor={id}>{etiqueta}</Label>
      <div className="relative">
        <Input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          minLength={12}
          maxLength={128}
          required
          disabled={pendiente}
          aria-invalid={error ? true : undefined}
          aria-describedby={describe}
          className="min-h-12 pr-32 text-lg"
        />
        <BotonVerContrasena
          controla={id}
          visible={visible}
          onCambiar={() => setVisible(!visible)}
        />
      </div>
      {error && (
        <p
          id={idError}
          role="alert"
          className="mt-1.5 text-base font-semibold text-oxido-700"
        >
          {error}
        </p>
      )}
      {ayuda && (
        <p id={idAyuda} className="mt-1.5 text-base text-piedra-700">
          {ayuda}
        </p>
      )}
    </div>
  );
}

export function FormularioContrasena({
  bienvenida = false,
}: {
  bienvenida?: boolean;
}): React.ReactElement {
  const [estado, accion, pendiente] = useActionState(actualizarContrasena, {});
  if (estado.actualizada) {
    return (
      <div className="space-y-5">
        <Aviso
          tono="exito"
          titulo={bienvenida ? "Listo." : "Tu contraseña fue actualizada."}
        >
          {bienvenida
            ? "Desde ahora entrás con tu correo y esta contraseña."
            : "Guardala para próximos ingresos."}
        </Aviso>
        <BotonEnlace href="/" size="lg" className="w-full text-lg">
          Entrar a geriatrIA
        </BotonEnlace>
      </div>
    );
  }
  const campo = campoDelError(estado.error);
  return (
    <form action={accion} className="space-y-5">
      <CampoContrasena
        id="contrasena"
        etiqueta="Contraseña nueva"
        ayuda="Al menos 12 caracteres."
        error={campo === "contrasena" ? estado.error : undefined}
        pendiente={pendiente}
      />
      <CampoContrasena
        id="confirmacion"
        etiqueta="Repetí la contraseña"
        error={campo === "confirmacion" ? estado.error : undefined}
        pendiente={pendiente}
      />
      {estado.error && !campo && <Aviso tono="error" titulo={estado.error} />}
      <Button type="submit" size="lg" disabled={pendiente} className="w-full text-lg">
        {pendiente ? "Guardando…" : "Guardar contraseña"}
      </Button>
    </form>
  );
}
