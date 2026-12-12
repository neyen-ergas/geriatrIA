"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Button, Card, Input, Label, Select } from "@/components/ui";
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
    <Card className="p-6">
      <h2 className="text-xl font-bold text-piedra-950">Invitar a una persona</h2>
      <p className="mt-1 text-base text-piedra-700">
        Te damos un enlace para mandarle por WhatsApp. Con ese enlace elige su contraseña
        y ya entra con el perfil que elijas acá.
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
            {pendiente ? "Creando…" : "Crear invitación"}
          </Button>
        </fieldset>
        {estado.error && (
          <p role="alert" className="mt-3 text-base text-oxido-700">
            {estado.error}
          </p>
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
      className="mt-4 rounded-md border border-casona-200 bg-casona-50 p-4"
    >
      <p className="text-base text-piedra-900">
        Listo. Mandale este mensaje a <strong>{correo}</strong>. El enlace sirve una sola
        vez y vence hoy a las <strong>{vence}</strong>. Si se le vence, volvé a invitar el
        mismo correo y mandale el mensaje nuevo.
      </p>
      <p className="mt-3 text-base font-semibold text-piedra-900">Así le va a llegar:</p>
      <p className="mt-1 rounded-md border border-piedra-200 bg-white p-3 text-base break-words whitespace-pre-line text-piedra-900">
        {mensaje}
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-casona-800 bg-casona-700 px-4 text-[0.9375rem] font-semibold text-white hover:bg-casona-800"
        >
          Mandar por WhatsApp
        </a>
        <Button type="button" variant="outline" onClick={copiar}>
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
