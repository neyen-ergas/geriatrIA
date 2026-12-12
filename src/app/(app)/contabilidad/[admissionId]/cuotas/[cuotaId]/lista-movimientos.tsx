import { Download, Receipt } from "lucide-react";
import { Badge, Card, CLASES_ENLACE, EstadoVacio } from "@/components/ui";
import { etiquetaMedio, formatearMomentoPago, type Movimiento } from "@/lib/movimientos";
import { formatearFechaPago, formatearImporte } from "@/lib/pagos";
import { cn } from "@/lib/utils";
import { anularPago } from "../../../anulaciones";
import { FormularioAnulacion } from "../../../formulario-anulacion";

export function ListaMovimientos({
  movimientos,
  moneda,
  admissionId,
  cuotaId,
}: {
  movimientos: Movimiento[];
  moneda: string;
  admissionId: string;
  cuotaId: string;
}): React.ReactElement {
  if (movimientos.length === 0)
    return (
      <EstadoVacio
        icono={Receipt}
        titulo="Todavía no hay pagos registrados para esta cuota"
        className="mt-4"
      >
        Cada pago que registres va a aparecer acá, con su fecha, medio y comprobante.
      </EstadoVacio>
    );
  return (
    <ul className="mt-4 space-y-4">
      {movimientos.map(pago => (
        <li key={pago.id}>
          <Card className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3
                className={cn(
                  "text-xl font-bold tabular-nums",
                  pago.voided_at ? "text-piedra-600 line-through" : "text-piedra-950",
                )}
              >
                {formatearImporte(pago.amount, moneda)}
              </h3>
              <Badge
                className={
                  pago.voided_at
                    ? "border-piedra-200 bg-piedra-100 text-piedra-700"
                    : "border-casona-200 bg-casona-50 text-casona-800"
                }
              >
                {pago.voided_at ? "Anulado" : "Vigente"}
              </Badge>
            </div>
            <p className="mt-2 text-base font-semibold text-piedra-900">
              Pago del{" "}
              <span className="tabular-nums">{formatearFechaPago(pago.paid_on)}</span> ·{" "}
              {etiquetaMedio(pago.payment_method)}
            </p>
            <p className="mt-0.5 text-base tabular-nums text-piedra-600">
              Registrado {formatearMomentoPago(pago.created_at)}
            </p>
            {pago.reference && (
              <p className="mt-3 break-words text-base text-piedra-700">
                Referencia: {pago.reference}
              </p>
            )}
            {pago.notes && (
              <p className="mt-2 whitespace-pre-wrap break-words text-base text-piedra-700">
                Observaciones: {pago.notes}
              </p>
            )}
            {pago.receipt_path && (
              <a
                href={`/contabilidad/${admissionId}/cuotas/${cuotaId}/comprobante/${pago.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  CLASES_ENLACE,
                  "mt-2 inline-flex min-h-11 items-center gap-2 text-base",
                )}
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                Descargar comprobante
                <span className="sr-only"> (se abre en una pestaña nueva)</span>
              </a>
            )}
            {pago.voided_at ? (
              <div className="mt-3 rounded-md border border-piedra-200 bg-piedra-50 p-3 text-base text-piedra-700">
                <p className="tabular-nums">
                  Anulado {formatearMomentoPago(pago.voided_at)}
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words">
                  Motivo: {pago.voided_reason}
                </p>
              </div>
            ) : (
              <FormularioAnulacion
                tipo="pago"
                formAction={anularPago.bind(null, admissionId, cuotaId, pago.id)}
              />
            )}
          </Card>
        </li>
      ))}
    </ul>
  );
}
