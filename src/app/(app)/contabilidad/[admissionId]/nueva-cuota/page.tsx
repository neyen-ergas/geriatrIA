import { notFound } from "next/navigation";
import { EncabezadoPagina } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { vencimientoSugerido } from "@/lib/cargar-pagos";
import { obtenerCuenta } from "@/lib/pagos-datos";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { crearCuota } from "../../actions";
import { FormularioCarga } from "../../formulario-carga";

export default async function NuevaCuotaPage({
  params,
}: {
  params: Promise<{ admissionId: string }>;
}): Promise<React.ReactElement> {
  await requerirSesion("operational.write");
  const { admissionId } = await params;
  const cuenta = await obtenerCuenta(admissionId);
  if (!cuenta) notFound();
  const hoy = hoyEnArgentina();
  const periodo = (cuenta.discharged_at ?? hoy).slice(0, 7);
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Crear cuota"
        bajada={`${cuenta.residents.last_name}, ${cuenta.residents.first_name}`}
        volver={{ href: `/contabilidad/${admissionId}`, texto: "Volver a la cuenta" }}
      />
      <FormularioCarga
        modo="cuota"
        hoy={hoy}
        moneda={cuenta.currency}
        diaVencimiento={cuenta.due_day}
        volver={`/contabilidad/${admissionId}`}
        formAction={crearCuota.bind(null, admissionId)}
        valoresIniciales={{
          periodo,
          vencimiento: vencimientoSugerido(periodo, cuenta.due_day),
          importe: cuenta.monthly_fee.toFixed(2).replace(".", ","),
          notas: "",
        }}
      />
    </div>
  );
}
