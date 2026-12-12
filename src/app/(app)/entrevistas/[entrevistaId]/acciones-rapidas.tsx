"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, RotateCw, XCircle } from "lucide-react";
import { Aviso, Button, clasesBoton } from "@/components/ui";
import type { EstadoEntrevista } from "@/lib/entrevistas";
import {
  cancelarEntrevistaAction,
  completarEntrevistaAction,
  type ResultadoEntrevista,
} from "../actions";

type AccionesRapidasEntrevistaProps = {
  id: string;
  estado: EstadoEntrevista;
  version: string;
};

export function AccionesRapidasEntrevista({
  id,
  estado,
  version,
}: AccionesRapidasEntrevistaProps): React.ReactElement | null {
  const [pendiente, iniciarTransicion] = useTransition();
  const [resultado, setResultado] = useState<ResultadoEntrevista | null>(null);
  const [versionEnviada, setVersionEnviada] = useState<string | null>(null);

  const cambiarEstado = (destino: "completed" | "cancelled") => {
    const confirmacion =
      destino === "completed"
        ? "¿Marcar la entrevista como realizada?"
        : "¿Desea cancelar esta entrevista programada?";
    if (!window.confirm(confirmacion)) return;
    setResultado(null);
    setVersionEnviada(version);
    iniciarTransicion(async () => {
      try {
        const accion =
          destino === "completed" ? completarEntrevistaAction : cancelarEntrevistaAction;
        setResultado(await accion(id, version));
      } catch {
        setResultado({
          ok: false,
          error:
            "No pudimos confirmar el cambio. Recargá la entrevista para comprobar su estado antes de reintentar.",
        });
      }
    });
  };

  if (estado !== "scheduled" && !resultado) return null;

  return (
    <div className="w-full space-y-3 sm:w-auto" aria-busy={pendiente}>
      {estado === "scheduled" && (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={pendiente || (resultado?.ok && versionEnviada === version)}
            onClick={() => cambiarEstado("completed")}
            className="w-full text-casona-800 hover:bg-casona-50 hover:text-casona-900 sm:w-auto"
          >
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            Marcar realizada
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="md"
            disabled={pendiente || (resultado?.ok && versionEnviada === version)}
            onClick={() => cambiarEstado("cancelled")}
            className="w-full text-oxido-800 hover:bg-oxido-50 hover:text-oxido-900 sm:w-auto"
          >
            <XCircle className="h-5 w-5" aria-hidden="true" />
            Cancelar entrevista
          </Button>
        </div>
      )}
      {pendiente && (
        <p role="status" className="text-base font-semibold text-piedra-700">
          Guardando cambio…
        </p>
      )}
      {resultado?.ok && resultado.mensaje && (
        <Aviso tono="exito" titulo={resultado.mensaje} />
      )}
      {resultado?.error && (
        <Aviso
          tono="error"
          titulo={resultado.error}
          accion={
            <a href={`/entrevistas/${id}`} className={clasesBoton("outline")}>
              <RotateCw className="h-5 w-5" aria-hidden="true" />
              Recargar entrevista
            </a>
          }
        />
      )}
    </div>
  );
}
