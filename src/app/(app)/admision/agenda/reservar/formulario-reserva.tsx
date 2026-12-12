"use client";
import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { useActionState } from "react";
import { CalendarPlus } from "lucide-react";
import { Aviso, Button } from "@/components/ui";
import type { CandidataVisita } from "@/lib/reserva-visita-datos";
import { reservarVisita } from "./actions";

export function FormularioReserva({
  consulta,
  fecha,
  franja,
}: {
  consulta: CandidataVisita;
  fecha: string;
  franja: string;
}): React.ReactElement {
  const [resultado, action, pendiente] = useActionState(
    reservarVisita.bind(null, fecha, franja),
    { ok: false, error: null },
  );
  return (
    <form action={action} className="w-full sm:w-auto sm:max-w-xs sm:shrink-0">
      <input type="hidden" name="id" value={consulta.id} />
      <input type="hidden" name="estado_esperado" value={consulta.estado} />
      <input type="hidden" name="actualizado_en" value={consulta.actualizado_en} />
      <Button size="lg" disabled={pendiente} className="w-full sm:w-auto">
        <CalendarPlus className="h-5 w-5 shrink-0" aria-hidden="true" />
        {pendiente ? "Reservando…" : "Reservar para esta familia"}
      </Button>
      {resultado.error && (
        <Aviso tono="error" titulo={resultado.error} className="mt-3">
          {pideRecargar(resultado.error) && <BotonRecargar mensaje={resultado.error} />}
        </Aviso>
      )}
    </form>
  );
}
