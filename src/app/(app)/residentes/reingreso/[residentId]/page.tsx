import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { History } from "lucide-react";
import { requerirSesion } from "@/lib/auth";
import { Badge, Card, EncabezadoPagina } from "@/components/ui";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { obtenerResidenteParaReingreso } from "@/lib/residentes-datos";
import { reingresarResidente } from "./actions";
import { FormularioReingreso } from "./formulario-reingreso";

export const metadata: Metadata = {
  title: "Reingresar residente · geriatrIA",
};

const formatoFecha = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

function formatearFecha(fecha: string): string {
  return formatoFecha.format(new Date(`${fecha}T00:00:00Z`));
}

export default async function ReingresoResidentePage({
  params,
}: {
  params: Promise<{ residentId: string }>;
}) {
  await requerirSesion("operational.write");
  const { residentId } = await params;
  const datos = await obtenerResidenteParaReingreso(residentId);

  if (!datos) notFound();

  const formAction = reingresarResidente.bind(null, datos.resident.id);
  const nombreCompleto = `${datos.resident.first_name} ${datos.resident.last_name}`;
  const hoy = hoyEnArgentina();

  return (
    <div className="mx-auto max-w-3xl">
      <EncabezadoPagina
        volver={{ href: "/residentes?estado=bajas", texto: "Volver al historial" }}
        titulo={<>Reingresar a {nombreCompleto}</>}
        bajada={<>Se creará una estadía nueva sobre la ficha que ya existe.</>}
      />

      <Card className="mt-6 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="break-words text-lg font-bold text-piedra-950">
              {nombreCompleto}
            </div>
            <div className="mt-1 text-base text-piedra-700 tabular-nums">
              DNI {datos.resident.dni}
            </div>
          </div>
          <Badge className="border-piedra-300 bg-piedra-50 text-piedra-800 tabular-nums">
            <History className="h-4 w-4" aria-hidden="true" />
            Última baja {formatearFecha(datos.lastAdmission.dischargedAt)}
          </Badge>
        </div>
        <p className="mt-4 text-base text-piedra-700 tabular-nums">
          Estadía anterior: {formatearFecha(datos.lastAdmission.admittedAt)} a{" "}
          {formatearFecha(datos.lastAdmission.dischargedAt)} · Habitación{" "}
          {datos.lastAdmission.room || "sin asignar"}.
        </p>
      </Card>

      <FormularioReingreso
        formAction={formAction}
        hoy={hoy}
        ultimaBaja={datos.lastAdmission.dischargedAt}
        valoresIniciales={{
          admitted_at: hoy,
          monthly_fee: String(datos.lastAdmission.monthlyFee),
          due_day: String(datos.lastAdmission.dueDay),
        }}
      />
    </div>
  );
}
