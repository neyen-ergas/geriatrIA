"use client";

import { useActionState } from "react";
import { Search } from "lucide-react";
import { Button, Card, Input, Label } from "@/components/ui";
import { buscarPersonaIngreso } from "./actions";

export function BuscarPersona({
  consultaId,
}: {
  consultaId: string;
}): React.ReactElement {
  const [estado, action, pendiente] = useActionState(
    buscarPersonaIngreso.bind(null, consultaId),
    { error: null },
  );
  return (
    <Card className="mt-6 p-5">
      <h2 className="text-lg font-bold text-piedra-950">¿La persona ya tiene ficha?</h2>
      <p className="mt-1 text-base text-piedra-700">
        Si ya estuvo en la residencia, buscala por DNI para registrar un reingreso.
      </p>
      <form
        action={action}
        className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
      >
        <div className="w-full sm:w-64">
          <Label htmlFor="buscar-dni">DNI del residente</Label>
          <Input
            id="buscar-dni"
            name="dni"
            inputMode="numeric"
            autoComplete="off"
            required
            aria-invalid={estado.error ? true : undefined}
            aria-describedby={estado.error ? "buscar-dni-error" : undefined}
            className="tabular-nums"
          />
        </div>
        <Button variant="outline" disabled={pendiente} className="w-full sm:w-auto">
          <Search className="h-5 w-5" aria-hidden="true" />
          {pendiente ? "Buscando…" : "Buscar ficha existente"}
        </Button>
      </form>
      {estado.error && (
        <p
          id="buscar-dni-error"
          role="alert"
          className="mt-2 text-base font-semibold text-oxido-600"
        >
          {estado.error}
        </p>
      )}
    </Card>
  );
}
