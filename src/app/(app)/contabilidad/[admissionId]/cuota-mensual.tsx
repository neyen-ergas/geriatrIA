import { SoloGestion } from "@/components/permisos";
import { BotonEnlace } from "@/components/ui";
import { formatearImporte } from "@/lib/pagos";

/** Cuánto se cobra por mes y cuándo vence: lo único que hay que tocar para que las cuotas salgan solas. */
export function CuotaMensual({
  cuenta,
}: {
  cuenta: {
    id: string;
    monthly_fee: number;
    due_day: number;
    currency: string;
    discharged_at: string | null;
  };
}): React.ReactElement | null {
  if (cuenta.discharged_at) return null;
  const automatica = cuenta.monthly_fee > 0;
  return (
    <div className="mt-5 flex flex-col gap-3 border-t border-piedra-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-base text-piedra-700">
        {automatica ? (
          <>
            <span className="font-semibold text-piedra-950 tabular-nums">
              {formatearImporte(cuenta.monthly_fee, cuenta.currency)} por mes
            </span>
            , vence el día {cuenta.due_day}. La cuota de cada mes se crea sola.
          </>
        ) : (
          <>Sin cuota mensual cargada: no se crean cuotas solas.</>
        )}
      </p>
      <SoloGestion>
        <BotonEnlace
          href={`/residentes/${cuenta.id}/editar`}
          variant="outline"
          className="w-full sm:w-auto"
        >
          {automatica ? "Cambiar cuota mensual" : "Cargar cuota mensual"}
        </BotonEnlace>
      </SoloGestion>
    </div>
  );
}
