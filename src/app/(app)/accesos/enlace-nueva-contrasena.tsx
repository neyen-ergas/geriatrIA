"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { horaVencimiento, mensajeWhatsAppNuevaContrasena } from "@/lib/bienvenida";
import { crearEnlaceContrasena } from "./actions";

/**
 * «Se olvidó la contraseña» sin depender del correo: el Administrador crea un
 * enlace y se lo manda por WhatsApp. La persona elige una contraseña nueva en
 * las mismas pantallas grandes de la bienvenida.
 */
export function NuevaContrasenaPorWhatsApp({
  usuarioId,
  correo,
}: {
  usuarioId: string;
  correo: string;
}): React.ReactElement {
  const [estado, accion, pendiente] = useActionState(
    crearEnlaceContrasena.bind(null, usuarioId),
    { error: null, enlace: null },
  );
  return (
    <div className="mt-4 border-t border-piedra-100 pt-4">
      <p className="text-base text-piedra-700">
        ¿Se olvidó la contraseña? Creá un enlace y mandáselo por WhatsApp para que elija
        una nueva. La que tiene ahora sigue sirviendo hasta que use el enlace.
      </p>
      <form action={accion} className="mt-3">
        <Button type="submit" variant="outline" disabled={pendiente} className="min-h-11">
          {pendiente ? "Creando enlace…" : "Crear enlace para contraseña nueva"}
        </Button>
      </form>
      {estado.error && (
        <p role="alert" className="mt-3 text-base text-oxido-700">
          {estado.error}
        </p>
      )}
      {estado.enlace && (
        <MensajeNuevaContrasena
          key={estado.enlace}
          correo={correo}
          ruta={estado.enlace}
        />
      )}
    </div>
  );
}

function MensajeNuevaContrasena({ correo, ruta }: { correo: string; ruta: string }) {
  const [enlace, setEnlace] = useState(ruta);
  const [vence] = useState(() => horaVencimiento(new Date()));
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    setEnlace(`${window.location.origin}${ruta}`);
  }, [ruta]);
  const mensaje = mensajeWhatsAppNuevaContrasena({ enlace, correo, vence });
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
        Mandale este mensaje a <strong>{correo}</strong>. El enlace sirve una sola vez y
        vence hoy a las <strong>{vence}</strong>. Si se le vence, creá otro.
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
    </div>
  );
}
