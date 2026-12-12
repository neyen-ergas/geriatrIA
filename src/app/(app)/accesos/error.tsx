"use client";

import { Aviso, Button } from "@/components/ui";

export default function ErrorAccesos({ reset }: { reset: () => void }) {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold break-words text-piedra-950">Accesos</h1>
      <Aviso
        tono="error"
        titulo="No se pudieron cargar los accesos"
        accion={
          <Button type="button" className="w-full sm:w-auto" onClick={reset}>
            Reintentar
          </Button>
        }
      >
        Intentá nuevamente. Si el problema continúa, revisá tu conexión y tus permisos.
      </Aviso>
    </div>
  );
}
