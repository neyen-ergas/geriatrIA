"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Aviso, Button, Card, Input, Label, Select, clasesBoton } from "@/components/ui";
import { horaVencimiento, mensajeWhatsApp } from "@/lib/bienvenida";
import { ETIQUETAS_ROL, ROLES } from "@/lib/permisos";
import { invitarCuenta } from "./actions";

export function FormularioInvitacion() {
  const [estado, action, pendiente] = useActionState(invitarCuenta, {
    error: null,
    enviadaA: null,
    enlace: null,
  });
  const formulario = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.enlace) formulario.current?.reset();
  }, [estado.enlace]);
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-xl font-bold text-piedra-950">Invitar a una persona</h2>
      <p className="mt-1 max-w-[70ch] text-base leading-relaxed text-piedra-700">
        Te damos un enlace para mandarle por WhatsApp. Con ese enlace elige su contraseña
        y ya entra con el perfil que elijas acá.
      </p>
      <form ref={formulario} action={action} className="mt-4">
        <fieldset
          disabled={pendiente}
          className="flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-end"
        >
          <div className="min-w-0 sm:min-w-64 sm:flex-1">
            <Label htmlFor="invitacion-correo">Correo de la persona</Label>
            <Input
              id="invitacion-correo"
              name="correo"
              type="email"
              autoComplete="off"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="nombre@gmail.com"
              required
              aria-invalid={estado.error && !estado.enlace ? true : undefined}
              aria-describedby={
                estado.error && !estado.enlace ? "invitacion-error" : undefined
              }
            />
          </div>
          <div className="sm:min-w-44">
            <Label htmlFor="invitacion-rol">Perfil</Label>
            <Select id="invitacion-rol" name="rol" defaultValue="readonly">
              {ROLES.map(rol => (
                <option key={rol} value={rol}>
                  {ETIQUETAS_ROL[rol]}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit" disabled={pendiente} className="w-full sm:w-auto">
            {pendiente ? "Creando…" : "Crear invitación"}
          </Button>
        </fieldset>
        {estado.error && (
          <div id="invitacion-error" className="mt-3">
            <Aviso tono={estado.enlace ? "pendiente" : "error"} titulo={estado.error} />
          </div>
        )}
      </form>
      {estado.enlace && estado.enviadaA && (
        <EnlaceInvitacion
          key={estado.enlace}
          correo={estado.enviadaA}
          ruta={estado.enlace}
        />
      )}
    </Card>
  );
}

function EnlaceInvitacion({ correo, ruta }: { correo: string; ruta: string }) {
  const [enlace, setEnlace] = useState(ruta);
  const [vence] = useState(() => horaVencimiento(new Date()));
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    setEnlace(`${window.location.origin}${ruta}`);
  }, [ruta]);
  const mensaje = mensajeWhatsApp({ enlace, correo, vence });
  async function copiar() {
    try {
      await navigator.clipboard.writeText(mensaje);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }
  return (
    <div
      role="status"
      className="mt-4 rounded-md border border-casona-200 bg-casona-50 p-4 sm:p-5"
    >
      <p className="flex items-start gap-2.5 text-base leading-relaxed text-piedra-900">
        <CheckCircle2
          className="mt-0.5 h-5 w-5 shrink-0 text-casona-700"
          aria-hidden="true"
        />
        <span className="min-w-0">
          Listo. Mandale este mensaje a <strong className="break-all">{correo}</strong>.
          El enlace sirve una sola vez y vence hoy a las <strong>{vence}</strong>. Si se
          le vence, volvé a invitar el mismo correo y mandale el mensaje nuevo.
        </span>
      </p>
      <p className="mt-3 text-base font-semibold text-piedra-900">Así le va a llegar:</p>
      <p className="mt-1 rounded-md border border-piedra-200 bg-white p-3 text-base break-words whitespace-pre-line text-piedra-900">
        {mensaje}
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={clasesBoton("primary", "md", "w-full sm:w-auto")}
        >
          Mandar por WhatsApp
        </a>
        <Button
          type="button"
          variant="outline"
          onClick={copiar}
          className="w-full sm:w-auto"
        >
          {copiado ? "Mensaje copiado" : "Copiar mensaje"}
        </Button>
      </div>
      <p className="mt-3 text-base text-piedra-700">
        Si la persona no se maneja con el celular, avisale en persona que le va a llegar
        tu mensaje y acompañala la primera vez: son tres pantallas.
      </p>
    </div>
  );
}
