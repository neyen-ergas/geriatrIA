"use client";

import { Aviso, Button, EnlaceVolver } from "@/components/ui";

export default function ErrorFicha({ reset }: { reset: () => void }): React.ReactElement {
  return (
    <div className="space-y-6">
      <EnlaceVolver href="/residentes">Volver a residentes</EnlaceVolver>
      <h1 className="text-3xl font-bold text-piedra-950">Ficha del residente</h1>
      <Aviso
        tono="error"
        titulo="No se pudo cargar la ficha"
        accion={<Button onClick={reset}>Reintentar</Button>}
      >
        Reintentá para consultar los datos, contactos y estadías del residente.
      </Aviso>
    </div>
  );
}
