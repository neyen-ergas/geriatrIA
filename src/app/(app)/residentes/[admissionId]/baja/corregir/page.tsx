import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requerirSesion } from "@/lib/auth";
import { Aviso, Card, EncabezadoPagina } from "@/components/ui";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { obtenerBajaParaCorregir } from "@/lib/residentes-datos";
import { FormularioBaja } from "../formulario-baja";
import { corregirBaja, deshacerBaja } from "./actions";
import { DeshacerBaja } from "./deshacer-baja";

export const metadata: Metadata = {
  title: "Corregir baja · geriatrIA",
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

export default async function CorregirBajaPage({
  params,
}: {
  params: Promise<{ admissionId: string }>;
}) {
  await requerirSesion("operational.write");
  const { admissionId } = await params;
  const baja = await obtenerBajaParaCorregir(admissionId);
  if (!baja) notFound();

  const datos = {
    admissionId: baja.admissionId,
    admittedAt: baja.admittedAt,
    version: baja.version,
  };
  const nombreCompleto = `${baja.resident.first_name} ${baja.resident.last_name}`;

  return (
    <div className="mx-auto max-w-3xl">
      <EncabezadoPagina
        volver={{ href: "/residentes?estado=bajas", texto: "Volver a las bajas" }}
        titulo={<>Corregir la baja de {nombreCompleto}</>}
        bajada="Cambiá la fecha o el motivo si se cargaron mal, o deshacé la baja si no correspondía."
      />

      <Card className="mt-6 p-5">
        <div className="break-words text-lg font-bold text-piedra-950">
          {nombreCompleto}
        </div>
        <div className="mt-1 text-base text-piedra-700 tabular-nums">
          DNI {baja.resident.dni} · Ingreso {formatearFecha(baja.admittedAt)} · Baja{" "}
          {formatearFecha(baja.dischargedAt)}
        </div>
      </Card>

      <FormularioBaja
        formAction={corregirBaja.bind(null, datos)}
        hoy={hoyEnArgentina()}
        correccion={{
          dischargedAt: baja.dischargedAt,
          dischargeReason: baja.dischargeReason,
        }}
      />

      {baja.canBeUndone ? (
        <DeshacerBaja
          formAction={deshacerBaja.bind(null, datos)}
          nombre={nombreCompleto}
        />
      ) : (
        <Aviso tono="info" titulo="Esta baja no se puede deshacer" className="mt-8">
          {nombreCompleto} tiene una estadía posterior. Solo se puede reabrir la última;
          para que vuelva, usá «Reingresar» desde la lista de bajas.
        </Aviso>
      )}
    </div>
  );
}
