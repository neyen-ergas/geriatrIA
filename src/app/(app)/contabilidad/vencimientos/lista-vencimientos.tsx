import Link from "next/link";
import { ArrowRight, CalendarCheck, FileText, TriangleAlert, Wallet } from "lucide-react";
import { SoloGestion } from "@/components/permisos";
import { Badge, BotonEnlace, Card, CLASES_ENLACE, EstadoVacio } from "@/components/ui";
import {
  COLORES_CUOTA,
  ETIQUETAS_CUOTA,
  formatearFechaPago,
  formatearImporte,
} from "@/lib/pagos";
import { cn } from "@/lib/utils";
import type { Vencimiento } from "@/lib/vencimientos-datos";

const CLASES_ENLACE_TARJETA = cn(
  CLASES_ENLACE,
  "inline-flex min-h-11 items-center justify-center gap-2 px-2 text-base sm:justify-start",
);

export function ListaVencimientos({
  vencimientos,
  vencidas,
  todosLosMeses = false,
}: {
  vencimientos: Vencimiento[];
  vencidas: boolean;
  todosLosMeses?: boolean;
}): React.ReactElement {
  if (vencimientos.length === 0)
    return (
      <EstadoVacio
        icono={CalendarCheck}
        titulo={
          todosLosMeses
            ? "No hay cuotas vencidas con saldo pendiente"
            : vencidas
              ? "No hay cuotas vencidas con saldo en el mes elegido"
              : "No hay cuotas creadas con saldo pendiente en el mes elegido"
        }
        accion={
          todosLosMeses ? (
            <BotonEnlace href="/contabilidad" variant="outline">
              Ir a Pagos
            </BotonEnlace>
          ) : (
            <BotonEnlace
              href="/contabilidad/vencimientos?alcance=todas"
              variant="outline"
            >
              Ver todas las cuotas vencidas
            </BotonEnlace>
          )
        }
      />
    );
  return (
    <ul className="space-y-4">
      {vencimientos.map(({ cuota, estadia, residente }) => (
        <li key={cuota.id}>
          <Card className="p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="break-words text-lg font-bold text-piedra-950">
                  {residente.last_name}, {residente.first_name}
                </h2>
                <p className="mt-0.5 text-base tabular-nums text-piedra-600">
                  <span className="font-semibold text-piedra-700">
                    DNI {residente.dni}
                  </span>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  Ingreso {formatearFechaPago(estadia.admitted_at)}
                  {estadia.discharged_at &&
                    ` · Baja ${formatearFechaPago(estadia.discharged_at)}`}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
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
            </div>

            <p className="mt-3 text-base font-semibold tabular-nums text-piedra-900">
              Cuota de {formatearFechaPago(cuota.period, true)} · Vence{" "}
              {formatearFechaPago(cuota.due_date)}
            </p>

            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 rounded-md border border-piedra-200 bg-piedra-50 p-3.5 text-base tabular-nums text-piedra-700">
              <div className="col-span-2 flex flex-wrap items-baseline justify-between gap-x-3">
                <dt className="font-semibold">Saldo pendiente</dt>
                <dd className="text-xl font-bold text-piedra-950">
                  {formatearImporte(cuota.balance, cuota.currency)}
                </dd>
              </div>
              <div className="flex flex-wrap gap-x-1.5">
                <dt>Importe</dt>
                <dd>{formatearImporte(cuota.amount_due, cuota.currency)}</dd>
              </div>
              <div className="flex flex-wrap justify-end gap-x-1.5 text-right">
                <dt>Pagado</dt>
                <dd>{formatearImporte(cuota.paid_amount, cuota.currency)}</dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-col gap-2 border-t border-piedra-200 pt-4 sm:flex-row sm:flex-wrap sm:items-center">
              <SoloGestion>
                <BotonEnlace
                  href={`/contabilidad/${estadia.id}/pago/${cuota.id}`}
                  variant="outline"
                  className="w-full sm:w-auto"
                >
                  <Wallet className="h-5 w-5" aria-hidden="true" />
                  Registrar pago
                </BotonEnlace>
              </SoloGestion>
              <Link
                href={`/contabilidad/${estadia.id}/cuotas/${cuota.id}`}
                className={CLASES_ENLACE_TARJETA}
              >
                <FileText className="h-5 w-5" aria-hidden="true" />
                Ver movimientos
              </Link>
              <Link
                href={`/contabilidad/${estadia.id}`}
                className={CLASES_ENLACE_TARJETA}
              >
                Ver cuenta
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
