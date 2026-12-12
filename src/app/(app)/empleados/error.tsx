"use client";
import { RotateCw } from "lucide-react";
import { Aviso, Button } from "@/components/ui";

export default function ErrorEmpleados(): React.ReactElement {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-piedra-950">Empleados</h1>
      <Aviso
        tono="error"
        titulo="No pudimos cargar Empleados"
        accion={
          <Button variant="outline" onClick={() => window.location.reload()}>
            <RotateCw className="h-5 w-5" aria-hidden="true" />
            Volver a cargar
          </Button>
        }
      >
        Volvé a cargar la página para consultar la información actual.
      </Aviso>
    </div>
  );
}
