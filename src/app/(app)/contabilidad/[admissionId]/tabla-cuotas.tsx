import Link from "next/link";
import { ArrowRight, TriangleAlert, Wallet } from "lucide-react";
import { SoloGestion } from "@/components/permisos";
import { Badge, BotonEnlace, Card, CLASES_ENLACE } from "@/components/ui";
import {
  COLORES_CUOTA,
  ETIQUETAS_CUOTA,
  formatearFechaPago,
  formatearImporte,
  type Cuota,
} from "@/lib/pagos";
import { cn } from "@/lib/utils";

const DESCRIPCION = "Cuotas de esta estadía y pagos vigentes acumulados";

function EstadoCuota({ cuota }: { cuota: Cuota }): React.ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge className={COLORES_CUOTA[cuota.payment_status]}>
        {ETIQUETAS_CUOTA[cuota.payment_status]}
      </Badge>
      {cuota.is_overdue && (
        <Badge className="border-oxido-200 bg-oxido-50 text-oxido-700">
          <TriangleAlert className="h-4 w-4" aria-hidden="true" />
          Vencida
        </Badge>
      )}
    </div>
  );
}

function puedePagar(cuota: Cuota): boolean {
  return cuota.balance > 0 && cuota.payment_status !== "cancelled";
}

export function TablaCuotas({
  cuotas,
  admissionId,
}: {
  cuotas: Cuota[];
  admissionId?: string;
}): React.ReactElement {
  const columnas = [
    { titulo: "Período", derecha: false },
    { titulo: "Vencimiento", derecha: false },
    { titulo: "Importe", derecha: true },
    { titulo: "Pagado", derecha: true },
    { titulo: "Saldo", derecha: true },
    { titulo: "Estado", derecha: false },
    ...(admissionId ? [{ titulo: "Acciones", derecha: false }] : []),
  ];
  return (
    <Card className="overflow-hidden">
      {/* Celular y tablet: una tarjeta por cuota (< md) */}
      <ul className="block divide-y divide-piedra-200 md:hidden" aria-label={DESCRIPCION}>
        {cuotas.map(cuota => (
          <li key={cuota.id} className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="block text-sm font-semibold text-piedra-600">
                  Período
                </span>
                <span className="block text-lg font-bold text-piedra-950">
                  {formatearFechaPago(cuota.period, true)}
                </span>
              </div>
              <EstadoCuota cuota={cuota} />
            </div>

            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-piedra-200 bg-piedra-200">
              <div className="bg-white p-3">
                <dt className="text-sm font-semibold text-piedra-600">Vencimiento</dt>
                <dd className="mt-0.5 text-base font-semibold tabular-nums text-piedra-900">
                  {formatearFechaPago(cuota.due_date)}
                </dd>
              </div>
              <div className="bg-white p-3 text-right">
                <dt className="text-sm font-semibold text-piedra-600">Importe</dt>
                <dd className="mt-0.5 text-base font-semibold tabular-nums text-piedra-900">
                  {formatearImporte(cuota.amount_due, cuota.currency)}
                </dd>
              </div>
              <div className="bg-white p-3">
                <dt className="text-sm font-semibold text-piedra-600">Pagado</dt>
                <dd className="mt-0.5 text-base font-semibold tabular-nums text-casona-800">
                  {formatearImporte(cuota.paid_amount, cuota.currency)}
                </dd>
              </div>
              <div className="bg-white p-3 text-right">
                <dt className="text-sm font-semibold text-piedra-600">Saldo</dt>
                <dd className="mt-0.5 text-lg font-bold tabular-nums text-piedra-950">
                  {formatearImporte(cuota.balance, cuota.currency)}
                </dd>
              </div>
            </dl>

            {cuota.cancelled_reason && (
              <p className="break-words text-base text-piedra-700">
                Motivo: {cuota.cancelled_reason}
              </p>
            )}

            {admissionId && (
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                {puedePagar(cuota) && (
                  <SoloGestion>
                    <BotonEnlace
                      href={`/contabilidad/${admissionId}/pago/${cuota.id}`}
                      variant="outline"
                      className="w-full sm:w-auto"
                    >
                      <Wallet className="h-5 w-5" aria-hidden="true" />
                      Registrar pago
                    </BotonEnlace>
                  </SoloGestion>
                )}
                <Link
                  href={`/contabilidad/${admissionId}/cuotas/${cuota.id}`}
                  className={cn(
                    CLASES_ENLACE,
                    "inline-flex min-h-[44px] items-center justify-center gap-2 px-2 text-base sm:justify-start",
                  )}
                >
                  Ver movimientos
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </Link>
              </div>
            )}
          </li>
        ))}
      </ul>

      {/* Escritorio: tabla con los importes alineados a la derecha (>= md) */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[800px] text-left text-base">
          <caption className="sr-only">{DESCRIPCION}</caption>
          <thead className="border-b border-piedra-200 bg-piedra-50 text-sm font-semibold text-piedra-700">
            <tr>
              {columnas.map(({ titulo, derecha }) => (
                <th
                  key={titulo}
                  scope="col"
                  className={cn("px-4 py-3", derecha && "text-right")}
                >
                  {titulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-piedra-200">
            {cuotas.map(cuota => (
              <tr
                key={cuota.id}
                className="align-top transition-colors duration-150 hover:bg-piedra-50"
              >
                <th scope="row" className="px-4 py-4 text-left font-bold text-piedra-950">
                  {formatearFechaPago(cuota.period, true)}
                </th>
                <td className="whitespace-nowrap px-4 py-4 tabular-nums text-piedra-700">
                  {formatearFechaPago(cuota.due_date)}
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-right tabular-nums text-piedra-900">
                  {formatearImporte(cuota.amount_due, cuota.currency)}
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-right tabular-nums text-casona-800">
                  {formatearImporte(cuota.paid_amount, cuota.currency)}
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-right font-bold tabular-nums text-piedra-950">
                  {formatearImporte(cuota.balance, cuota.currency)}
                </td>
                <td className="px-4 py-4">
                  <EstadoCuota cuota={cuota} />
                  {cuota.cancelled_reason && (
                    <p className="mt-2 max-w-xs whitespace-normal break-words text-base text-piedra-700">
                      Motivo: {cuota.cancelled_reason}
                    </p>
                  )}
                </td>
                {admissionId && (
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-start gap-1">
                      {puedePagar(cuota) && (
                        <SoloGestion>
                          <BotonEnlace
                            href={`/contabilidad/${admissionId}/pago/${cuota.id}`}
                            variant="outline"
                            size="sm"
                            className="whitespace-nowrap"
                          >
                            Registrar pago
                          </BotonEnlace>
                        </SoloGestion>
                      )}
                      <Link
                        href={`/contabilidad/${admissionId}/cuotas/${cuota.id}`}
                        className={cn(
                          CLASES_ENLACE,
                          "inline-flex min-h-10 items-center whitespace-nowrap text-base",
                        )}
                      >
                        Ver movimientos
                      </Link>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-piedra-200 bg-piedra-50 px-4 py-3 text-sm text-piedra-700 sm:px-5">
        Pagado incluye únicamente pagos vigentes. Las cuotas anuladas conservan su importe
        original y no generan saldo pendiente.
      </p>
    </Card>
  );
}
