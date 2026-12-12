import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays } from "lucide-react";
import {
  Aviso,
  CLASES_ENLACE,
  clasesBoton,
  EncabezadoPagina,
  EnlaceVolver,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import { requerirSesion } from "@/lib/auth";
import { obtenerConsulta } from "@/lib/admision-datos";
import { enlaceAgenda, semanaAgenda } from "@/lib/agenda";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { ConsultaCard } from "../consulta-card";

export const metadata: Metadata = { title: "Consulta de Admisión · geriatrIA" };

export default async function ConsultaPage({
  params,
  searchParams,
}: {
  params: Promise<{ consultaId: string }>;
  searchParams: Promise<{ semana?: string | string[]; creada?: string; paso?: string }>;
}): Promise<React.ReactElement> {
  await requerirSesion("operational.read");
  const consulta = await obtenerConsulta((await params).consultaId);
  if (!consulta) notFound();
  const parametros = await searchParams;
  const semana = semanaAgenda(parametros.semana, hoyEnArgentina());
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <EnlaceVolver href="/admision">Volver a Admisión</EnlaceVolver>
        <Link
          href={enlaceAgenda(semana.inicio)}
          className={cn(CLASES_ENLACE, "inline-flex min-h-11 items-center gap-2")}
        >
          <CalendarDays className="h-5 w-5 shrink-0" aria-hidden="true" />
          Ver agenda
        </Link>
      </div>
      <EncabezadoPagina titulo="Consulta de Admisión" />
      {parametros.creada === "1" && (
        <Aviso
          tono="exito"
          titulo="Consulta registrada."
          accion={
            parametros.paso === "visita" ? (
              <a
                href={`#agendar-visita-${consulta.id}`}
                className={clasesBoton("outline")}
              >
                Ir a agendar la visita
              </a>
            ) : undefined
          }
        >
          {parametros.paso === "visita"
            ? "Elegí el día y la franja de la visita."
            : "Llamá a la familia desde el botón de teléfono y registrá lo conversado acá."}
        </Aviso>
      )}
      <ConsultaCard consulta={consulta} />
    </div>
  );
}
