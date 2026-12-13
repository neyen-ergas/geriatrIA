"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { Aviso, Button } from "@/components/ui";

export type ResultadoBorrado = { error: string | null };

/**
 * Botón «Borrar para siempre» con confirmación en el mismo lugar. La acción
 * del servidor ya viene atada al registro y a su versión.
 */
export function BorrarParaSiempre({
  accion,
  pregunta,
  className,
}: {
  accion: (anterior: ResultadoBorrado, datos: FormData) => Promise<ResultadoBorrado>;
  pregunta: string;
  className?: string;
}): React.ReactElement {
  const [confirmando, setConfirmando] = useState(false);
  const [estado, enviar, pendiente] = useActionState(accion, { error: null });
  return (
    <div className={className}>
      {confirmando ? (
        <form
          action={enviar}
          className="flex flex-col gap-3 rounded-md border border-oxido-300 bg-oxido-50 p-4"
        >
          <p className="text-base font-semibold text-oxido-900">{pregunta}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="submit"
              variant="danger"
              disabled={pendiente}
              className="w-full sm:w-auto"
            >
              {pendiente ? "Borrando…" : "Sí, borrar"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={pendiente}
              onClick={() => setConfirmando(false)}
              className="w-full sm:w-auto"
            >
              No
            </Button>
          </div>
        </form>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => setConfirmando(true)}
          className="w-full text-oxido-800 hover:text-oxido-900 sm:w-auto"
        >
          <Trash2 className="h-5 w-5" aria-hidden="true" />
          Borrar para siempre
        </Button>
      )}
      {estado.error && <Aviso tono="error" titulo={estado.error} className="mt-3" />}
    </div>
  );
}
