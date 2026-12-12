"use client";

import * as React from "react";
import { RotateCw } from "lucide-react";
import { Aviso, Button } from "@/components/ui";

export default function ErrorAdmision(_props: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.ReactElement {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-piedra-950">Admisión</h1>
      <Aviso
        tono="error"
        titulo="No pudimos cargar Admisión"
        accion={
          <Button onClick={() => window.location.reload()}>
            <RotateCw className="h-5 w-5" aria-hidden="true" />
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
