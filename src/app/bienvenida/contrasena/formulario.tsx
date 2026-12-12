"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { BOTON_BIENVENIDA } from "@/components/pantalla-bienvenida";
import { Button, Input, Label } from "@/components/ui";
import { actualizarContrasena } from "@/app/restablecer/actions";
import {
  LARGO_MINIMO_CONTRASENA,
  avisoLargoContrasena,
  caracteresFaltantes,
} from "@/lib/bienvenida";
import { cn } from "@/lib/utils";

const CAMPO_GRANDE = "min-h-14 text-xl";

/**
 * Usa la misma acción que «Olvidé mi contraseña», así las reglas y los mensajes
 * de error son uno solo. Muestra cuántos caracteres faltan mientras escribe y
 * deja ver lo escrito, que es lo que más cuesta cuando no se está acostumbrado.
 */
export function FormularioContrasenaBienvenida({
  destino,
}: {
  destino: string;
}): React.ReactElement {
  const router = useRouter();
  const [estado, accion, pendiente] = useActionState(actualizarContrasena, {});
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [mostrar, setMostrar] = useState(false);

  useEffect(() => {
    if (estado.actualizada) router.replace(destino);
  }, [estado.actualizada, router, destino]);

  const largoListo = caracteresFaltantes(contrasena) === 0;
  const distintas = confirmacion.length > 0 && confirmacion !== contrasena;
  const tipo = mostrar ? "text" : "password";

  return (
    <form action={accion} className="mt-6 space-y-6">
      <div>
        <Label htmlFor="contrasena" className="text-xl">
          Escribí tu contraseña
        </Label>
        <Input
          id="contrasena"
          name="contrasena"
          type={tipo}
          autoComplete="new-password"
          minLength={LARGO_MINIMO_CONTRASENA}
          maxLength={128}
          required
          disabled={pendiente}
          value={contrasena}
          onChange={evento => setContrasena(evento.target.value)}
          aria-describedby="contrasena-aviso contrasena-ejemplo"
          className={CAMPO_GRANDE}
        />
        <p
          id="contrasena-aviso"
          aria-live="polite"
          className={cn(
            "mt-2 text-lg font-semibold",
            largoListo ? "text-casona-800" : "text-piedra-700",
          )}
        >
          {avisoLargoContrasena(contrasena)}
        </p>
        <p id="contrasena-ejemplo" className="mt-1 text-lg text-piedra-700">
          Puede ser una frase fácil de recordar para vos, por ejemplo tres palabras con
          espacios.
        </p>
      </div>
      <div>
        <Label htmlFor="confirmacion" className="text-xl">
          Escribila otra vez
        </Label>
        <Input
          id="confirmacion"
          name="confirmacion"
          type={tipo}
          autoComplete="new-password"
          minLength={LARGO_MINIMO_CONTRASENA}
          maxLength={128}
          required
          disabled={pendiente}
          value={confirmacion}
          onChange={evento => setConfirmacion(evento.target.value)}
          aria-describedby={distintas ? "confirmacion-aviso" : undefined}
          className={CAMPO_GRANDE}
        />
        {distintas && (
          <p id="confirmacion-aviso" className="mt-2 text-lg font-semibold text-ocre-900">
            Todavía no es igual a la primera.
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => setMostrar(!mostrar)}
        aria-pressed={mostrar}
        className="inline-flex min-h-12 items-center gap-2 rounded-md border border-piedra-300 bg-white px-4 text-lg font-semibold text-piedra-900 hover:bg-piedra-50"
      >
        {mostrar ? (
          <EyeOff className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Eye className="h-5 w-5" aria-hidden="true" />
        )}
        {mostrar ? "Ocultar lo que escribí" : "Mostrar lo que escribí"}
      </button>
      {estado.error && (
        <p
          role="alert"
          className="rounded-md border border-oxido-300 bg-oxido-50 p-4 text-lg text-oxido-900"
        >
          {estado.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pendiente} className={BOTON_BIENVENIDA}>
        {pendiente ? "Guardando…" : "Guardar y seguir"}
      </Button>
    </form>
  );
}
