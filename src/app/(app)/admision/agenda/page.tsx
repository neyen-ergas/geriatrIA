import type { Metadata } from "next";
import Link from "next/link";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { Button, clasesBoton, EncabezadoPagina, Input, Label } from "@/components/ui";
import { cn } from "@/lib/utils";
import { requerirSesion } from "@/lib/auth";
import { enlaceAgenda, etiquetaDiaAgenda, semanaAgenda } from "@/lib/agenda";
import { listarVisitasSemana } from "@/lib/agenda-datos";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { GrillaAgenda } from "./grilla-agenda";

export const metadata: Metadata = { title: "Agenda de visitas · geriatrIA" };

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ semana?: string | string[] }>;
}): Promise<React.ReactElement> {
  await requerirSesion("operational.read");
  const hoy = hoyEnArgentina();
  const semana = semanaAgenda((await searchParams).semana, hoy);
  const visitas = await listarVisitasSemana(semana.inicio);
  const esEstaSemana = semana.dias.includes(hoy);
  const claseNavegacion = clasesBoton("outline", "md", "w-full px-3 sm:w-auto");
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Agenda de visitas"
        volver={{ href: "/admision", texto: "Volver a Admisión" }}
        bajada="Una visita por día y franja. Elegí un turno libre para reservarlo para una familia."
      />

      <div className="flex flex-col gap-4 rounded-md border border-piedra-200 bg-white p-3 sm:p-4 lg:flex-row lg:items-end lg:justify-between">
        <nav
          aria-label="Navegación semanal"
          className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center"
        >
          {semana.anterior ? (
            <Link
              href={enlaceAgenda(semana.anterior)}
              aria-label="Semana anterior"
              className={claseNavegacion}
            >
              <ChevronLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">Anterior</span>
              <span className="hidden sm:inline">Semana anterior</span>
            </Link>
          ) : (
            <span aria-hidden="true" className="sm:hidden" />
          )}
          <Link
            href="/admision/agenda"
            aria-current={esEstaSemana ? "page" : undefined}
            className={cn(
              claseNavegacion,
              esEstaSemana &&
                "border-ocre-400 bg-ocre-300 text-casona-950 hover:border-ocre-400 hover:bg-ocre-200",
            )}
          >
            Esta semana
          </Link>
          {semana.siguiente && (
            <Link
              href={enlaceAgenda(semana.siguiente)}
              aria-label="Semana siguiente"
              className={claseNavegacion}
            >
              <span className="sm:hidden">Siguiente</span>
              <span className="hidden sm:inline">Semana siguiente</span>
              <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
            </Link>
          )}
        </nav>

        <form
          action="/admision/agenda"
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
        >
          <div className="w-full sm:w-auto">
            <Label htmlFor="agenda-semana">Ir a la semana del día</Label>
            <Input
              id="agenda-semana"
              key={semana.inicio}
              type="date"
              name="semana"
              required
              defaultValue={semana.inicio}
              className="w-full sm:w-auto"
            />
          </div>
          <Button type="submit" variant="outline" className="w-full sm:w-auto">
            Ver semana
          </Button>
        </form>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-piedra-200 pb-3">
        <p className="text-base font-semibold text-piedra-800">
          <span className="capitalize">{etiquetaDiaAgenda(semana.inicio)}</span> al{" "}
          <span className="capitalize">{etiquetaDiaAgenda(semana.fin)}</span>
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-sm border border-casona-200 bg-casona-50 px-2 py-0.5 text-sm font-semibold text-casona-800">
          <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">
            {visitas.length}{" "}
            {visitas.length === 1 ? "visita agendada" : "visitas agendadas"}
          </span>
        </span>
      </div>

      <GrillaAgenda semana={semana} visitas={visitas} hoy={hoy} />

      <p className="max-w-[70ch] text-base text-piedra-600">
        La disponibilidad puede cambiar mientras mirás la agenda. Las visitas cerradas o
        canceladas no ocupan un turno; esta vista no es un historial de visitas
        realizadas.
      </p>
    </div>
  );
}
