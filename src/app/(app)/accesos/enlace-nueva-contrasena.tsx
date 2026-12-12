"use client";

import { useActionState, useEffect, useState } from "react";
import { Aviso, Button, clasesBoton } from "@/components/ui";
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
      <p className="max-w-[70ch] text-base leading-relaxed text-piedra-700">
        ¿Se olvidó la contraseña? Creá un enlace y mandáselo por WhatsApp para que elija
        una nueva. La que tiene ahora sigue sirviendo hasta que use el enlace.
      </p>
      <form action={accion} className="mt-3">
        <Button
          type="submit"
          variant="outline"
          disabled={pendiente}
          className="w-full sm:w-auto"
        >
          {pendiente ? "Creando enlace…" : "Crear enlace para contraseña nueva"}
        </Button>
      </form>
      {estado.error && <Aviso tono="error" titulo={estado.error} className="mt-3" />}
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
      <p className="text-base leading-relaxed text-piedra-900">
        Mandale este mensaje a <strong className="break-all">{correo}</strong>. El enlace
        sirve una sola vez y vence hoy a las <strong>{vence}</strong>. Si se le vence,
        creá otro.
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
    </div>
  );
}
