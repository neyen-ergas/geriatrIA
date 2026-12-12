"use client";
import { Aviso, Button } from "@/components/ui";

export default function ErrorAuditoria({
  reset,
}: {
  reset: () => void;
}): React.ReactElement {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold break-words text-piedra-950">Auditoría</h1>
      <Aviso
        tono="error"
        titulo="No se pudo cargar la auditoría"
        accion={
          <Button type="button" className="w-full sm:w-auto" onClick={reset}>
            Reintentar
          </Button>
        }
      >
        Reintentá para consultar el historial. Los errores de carga no significan que no
        haya cambios registrados.
      </Aviso>
    </div>
  );
}
