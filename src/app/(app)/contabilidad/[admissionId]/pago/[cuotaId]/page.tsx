import { notFound } from "next/navigation";
import { Aviso, BotonEnlace, Card, EncabezadoPagina } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { obtenerCuenta, obtenerCuota } from "@/lib/pagos-datos";
import { formatearFechaPago, formatearImporte } from "@/lib/pagos";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { registrarPago } from "../../../actions";
import { FormularioCarga } from "../../../formulario-carga";

export default async function NuevoPagoPage({
  params,
}: {
  params: Promise<{ admissionId: string; cuotaId: string }>;
}): Promise<React.ReactElement> {
  await requerirSesion("operational.write");
  const { admissionId, cuotaId } = await params;
  const cuenta = await obtenerCuenta(admissionId);
  if (!cuenta) notFound();
  const cuota = await obtenerCuota(admissionId, cuotaId);
  if (!cuota) notFound();
  const hoy = hoyEnArgentina();
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Registrar pago"
        bajada={`${cuenta.residents.last_name}, ${cuenta.residents.first_name}`}
        volver={{ href: `/contabilidad/${admissionId}`, texto: "Volver a la cuenta" }}
      />
      <Card className="max-w-2xl overflow-hidden">
        <dl className="grid gap-px bg-piedra-200 sm:grid-cols-2">
          <div className="bg-white p-4 sm:p-5">
            <dt className="text-base font-semibold text-piedra-700">Cuota</dt>
            <dd className="mt-1 text-lg font-bold text-piedra-950">
              {formatearFechaPago(cuota.period, true)}
            </dd>
          </div>
          <div className="bg-white p-4 sm:p-5 sm:text-right">
            <dt className="text-base font-semibold text-piedra-700">Saldo pendiente</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-piedra-950">
              {formatearImporte(cuota.balance, cuota.currency)}
            </dd>
          </div>
        </dl>
      </Card>
      {cuota.payment_status === "cancelled" || cuota.balance <= 0 ? (
        <Aviso
          tono="info"
          titulo="Esta cuota está anulada o ya no tiene saldo pendiente"
          className="max-w-2xl"
          accion={
            <BotonEnlace
              href={`/contabilidad/${admissionId}`}
              variant="outline"
              className="w-full sm:w-auto"
            >
              Volver a la cuenta
            </BotonEnlace>
          }
        />
      ) : (
        <FormularioCarga
          modo="pago"
          hoy={hoy}
          moneda={cuota.currency}
          volver={`/contabilidad/${admissionId}`}
          formAction={registrarPago.bind(null, admissionId, cuotaId)}
          valoresIniciales={{
            fecha: hoy,
            importe: cuota.balance.toFixed(2).replace(".", ","),
            medio: "",
            referencia: "",
            notas: "",
          }}
        />
      )}
    </div>
  );
}
