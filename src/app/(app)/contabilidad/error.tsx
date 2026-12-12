"use client";

import { RotateCw } from "lucide-react";
import { Aviso, Button } from "@/components/ui";

export default function ErrorContabilidad(): React.ReactElement {
  return (
    <Aviso
      tono="error"
      titulo="No pudimos cargar Pagos"
      accion={
        <Button
          variant="outline"
          className="w-full sm:w-auto"
          onClick={() => window.location.reload()}
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" />
          Volver a cargar
        </Button>
      }
    >
      Volvé a cargar para consultar los datos actualizados de la cuenta.
    </Aviso>
  );
}
