"use client";

import { Aviso, Button } from "@/components/ui";

/**
 * Cubre las secciones que no tienen su propio `error.tsx`. No muestra el
 * mensaje ni el `digest`: pueden traer datos internos de la base.
 */
export default function ErrorSeccion(_props: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.ReactElement {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold break-words text-piedra-950">
        No pudimos cargar esta sección
      </h1>
      <Aviso
        tono="error"
        titulo="Hubo un problema al leer los datos"
        accion={
          <Button className="w-full sm:w-auto" onClick={() => window.location.reload()}>
            Volver a cargar
          </Button>
        }
      >
        Volvé a cargar la página. Si el problema continúa, intentá más tarde o contactá al
        responsable.
      </Aviso>
    </div>
  );
}
