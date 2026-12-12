import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TriangleAlert, Wallet } from "lucide-react";
import { SoloGestion } from "@/components/permisos";
import { Aviso, Badge, BotonEnlace, Card, EncabezadoPagina } from "@/components/ui";
import { PaginacionListado } from "@/components/paginacion-listado";
import { requerirSesion } from "@/lib/auth";
import { listarMovimientos } from "@/lib/movimientos-datos";
import { obtenerCuenta, obtenerCuota } from "@/lib/pagos-datos";
import {
  COLORES_CUOTA,
  ETIQUETAS_CUOTA,
  formatearFechaPago,
  formatearImporte,
} from "@/lib/pagos";
import { cancelarCuota } from "../../../anulaciones";
import { FormularioAnulacion } from "../../../formulario-anulacion";
import { ListaMovimientos } from "./lista-movimientos";

export const metadata: Metadata = { title: "Detalle de cuota · geriatrIA" };

export default async function DetalleCuotaPage({
  params,
  searchParams,
}: {
  params: Promise<{ admissionId: string; cuotaId: string }>;
  searchParams: Promise<{ pagina?: string | string[]; anulado?: string }>;
}): Promise<React.ReactElement> {
  await requerirSesion("operational.read");
  const { admissionId, cuotaId } = await params;
  const cuenta = await obtenerCuenta(admissionId);
  if (!cuenta) notFound();
  const cuota = await obtenerCuota(admissionId, cuotaId);
  if (!cuota) notFound();
  const parametros = await searchParams;
  const { movimientos, total, pagina } = await listarMovimientos(
    cuotaId,
    parametros.pagina,
  );
  const ruta = `/contabilidad/${admissionId}/cuotas/${cuotaId}`;
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        volver={{ href: `/contabilidad/${admissionId}`, texto: "Volver a la cuenta" }}
        titulo={`Cuota de ${formatearFechaPago(cuota.period, true)}`}
        bajada={
          <>
            <span className="block font-semibold text-piedra-900">
              {cuenta.residents.last_name}, {cuenta.residents.first_name}
            </span>
            <span className="block tabular-nums">
              Ingreso {formatearFechaPago(cuenta.admitted_at)}
              {cuenta.discharged_at &&
                ` · Baja ${formatearFechaPago(cuenta.discharged_at)}`}
              {` · Vencimiento ${formatearFechaPago(cuota.due_date)}`}
            </span>
          </>
        }
        acciones={
          cuota.balance > 0 &&
          cuota.payment_status !== "cancelled" && (
            <SoloGestion>
              <BotonEnlace href={`/contabilidad/${admissionId}/pago/${cuotaId}`}>
                <Wallet className="h-5 w-5" aria-hidden="true" />
                Registrar pago
              </BotonEnlace>
            </SoloGestion>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-2" aria-label="Estado de la cuota">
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

      {(parametros.anulado === "pago" || parametros.anulado === "cuota") && (
        <Aviso
          tono="exito"
          titulo={parametros.anulado === "pago" ? "Pago anulado" : "Cuota anulada"}
        >
          Los saldos están actualizados.
        </Aviso>
      )}

      {/* Importes de la cuota, como baldosas con junta */}
      <dl className="grid gap-px overflow-hidden rounded-md border border-piedra-200 bg-piedra-200 sm:grid-cols-3">
        <div className="bg-white p-5">
          <dt className="text-base font-semibold text-piedra-700">Importe original</dt>
          <dd className="mt-2 text-2xl font-bold tabular-nums text-piedra-950">
            {formatearImporte(cuota.amount_due, cuota.currency)}
          </dd>
        </div>
        <div className="bg-white p-5">
          <dt className="text-base font-semibold text-piedra-700">Pagado vigente</dt>
          <dd className="mt-2 text-2xl font-bold tabular-nums text-casona-800">
            {formatearImporte(cuota.paid_amount, cuota.currency)}
          </dd>
        </div>
        <div className="bg-white p-5">
          <dt className="text-base font-semibold text-piedra-700">Saldo pendiente</dt>
          <dd className="mt-2 text-2xl font-bold tabular-nums text-piedra-950">
            {formatearImporte(cuota.balance, cuota.currency)}
          </dd>
        </div>
      </dl>

      {cuota.payment_status === "cancelled" ? (
        <Card className="bg-piedra-50 p-5 text-base text-piedra-700">
          <p className="font-semibold text-piedra-900">Motivo de anulación:</p>
          <p className="mt-1 whitespace-pre-wrap break-words">{cuota.cancelled_reason}</p>
        </Card>
      ) : (
        cuota.paid_amount === 0 && (
          <FormularioAnulacion
            tipo="cuota"
            className="mt-0 max-w-2xl"
            formAction={cancelarCuota.bind(null, admissionId, cuotaId)}
          />
        )
      )}

      <section
        aria-labelledby="titulo-movimientos"
        className="border-t border-piedra-200 pt-6"
      >
        <h2 id="titulo-movimientos" className="text-xl font-bold text-piedra-950">
          Movimientos
        </h2>
        <p className="mt-1 text-base text-piedra-700">
          Los pagos anulados se conservan y no se descuentan del saldo.
        </p>
        <ListaMovimientos
          movimientos={movimientos}
          moneda={cuota.currency}
          admissionId={admissionId}
          cuotaId={cuotaId}
        />
        <PaginacionListado
          pagina={pagina}
          total={total}
          etiqueta="movimientos"
          anterior={pagina > 2 ? `${ruta}?pagina=${pagina - 1}` : ruta}
          siguiente={`${ruta}?pagina=${pagina + 1}`}
        />
      </section>
    </div>
  );
}
