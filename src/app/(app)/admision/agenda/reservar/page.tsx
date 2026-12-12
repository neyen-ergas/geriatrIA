import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, Clock, Search, Users } from "lucide-react";
import {
  Aviso,
  BotonEnlace,
  Button,
  Card,
  CLASES_ENLACE,
  EncabezadoPagina,
  EnlaceVolver,
  EstadoVacio,
  Input,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import { PaginacionListado } from "@/components/paginacion-listado";
import { requerirSesion } from "@/lib/auth";
import { FRANJAS, esFranja, formatearDia } from "@/lib/admision";
import { enlaceAgenda, semanaAgenda } from "@/lib/agenda";
import { listarVisitasSemana } from "@/lib/agenda-datos";
import { busquedaConsultas } from "@/lib/busqueda-consultas";
import { esFechaValida, hoyEnArgentina } from "@/lib/primer-ingreso";
import { listarCandidatasVisita } from "@/lib/reserva-visita-datos";
import { FormularioReserva } from "./formulario-reserva";

export const metadata: Metadata = { title: "Reservar visita · geriatrIA" };

export default async function ReservarPage({
  searchParams,
}: {
  searchParams: Promise<{
    fecha?: string;
    franja?: string;
    buscar?: string;
    pagina?: string;
  }>;
}): Promise<React.ReactElement> {
  await requerirSesion("operational.write");
  const { fecha, franja, buscar, pagina: paginaParam } = await searchParams;
  if (typeof fecha !== "string" || !esFechaValida(fecha) || !esFranja(franja)) notFound();
  const semana = semanaAgenda(fecha, hoyEnArgentina());
  if (!semana.dias.includes(fecha)) notFound();
  const volver = (
    <EnlaceVolver href={enlaceAgenda(semana.inicio)}>Volver a la agenda</EnlaceVolver>
  );
  if (fecha < hoyEnArgentina())
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        {volver}
        <Aviso
          tono="pendiente"
          titulo="Ese día ya pasó. Elegí otro turno."
          accion={
            <BotonEnlace href={enlaceAgenda(semana.inicio)} variant="outline">
              Elegir otro turno en la agenda
            </BotonEnlace>
          }
        />
      </div>
    );
  const ocupada = (await listarVisitasSemana(semana.inicio)).find(
    v => v.visita_fecha === fecha && v.visita_franja === franja,
  );
  if (ocupada)
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        {volver}
        <Aviso
          tono="pendiente"
          titulo="El turno ya está ocupado."
          accion={
            <>
              <BotonEnlace
                href={`/admision/${ocupada.id}?semana=${semana.inicio}`}
                variant="outline"
              >
                Ver la consulta agendada
              </BotonEnlace>
              <BotonEnlace href={enlaceAgenda(semana.inicio)} variant="ghost">
                Elegir otro turno
              </BotonEnlace>
            </>
          }
        />
      </div>
    );
  const busqueda = busquedaConsultas(buscar);
  const { consultas, total, pagina } = await listarCandidatasVisita(
    busqueda,
    paginaParam,
  );
  const enlace = (numero: number) =>
    `/admision/agenda/reservar?${new URLSearchParams({ fecha, franja, buscar: busqueda, pagina: String(numero) })}`;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>{volver}</div>

      <EncabezadoPagina
        titulo="Reservar visita"
        bajada="Elegí la familia con la que acordaste la visita. Se muestran consultas nuevas o contactadas que todavía no tienen turno."
      />

      <div
        role="group"
        aria-label="Turno elegido"
        className="flex flex-wrap items-center gap-2"
      >
        <span className="inline-flex items-center gap-1.5 rounded-sm border border-casona-200 bg-casona-50 px-2 py-1 text-base font-semibold text-casona-900">
          <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
          {formatearDia(fecha)}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-sm border border-piedra-300 bg-piedra-100 px-2 py-1 text-base font-semibold text-piedra-800">
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          {FRANJAS[franja]}
        </span>
      </div>

      <Card className="p-4">
        <form
          action="/admision/agenda/reservar"
          role="search"
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <input type="hidden" name="fecha" value={fecha} />
          <input type="hidden" name="franja" value={franja} />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="reservar-buscar"
              className="mb-1.5 block text-base font-semibold text-piedra-800"
            >
              Buscar familia por nombre o teléfono
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-piedra-500"
                aria-hidden="true"
              />
              <Input
                id="reservar-buscar"
                key={busqueda}
                name="buscar"
                type="search"
                maxLength={80}
                defaultValue={busqueda}
                className="pl-10"
              />
            </div>
          </div>
          <Button type="submit" variant="outline" className="w-full sm:w-auto">
            Buscar
          </Button>
        </form>
      </Card>

      {consultas.length === 0 && (
        <EstadoVacio
          icono={Users}
          titulo="No hay familias disponibles con esta búsqueda."
          accion={
            <>
              {busqueda && (
                <BotonEnlace
                  href={`/admision/agenda/reservar?${new URLSearchParams({ fecha, franja })}`}
                  variant="outline"
                >
                  Limpiar búsqueda
                </BotonEnlace>
              )}
              <BotonEnlace href="/admision" variant="outline">
                Revisar Admisión
              </BotonEnlace>
            </>
          }
        >
          Solo aparecen consultas nuevas o contactadas que todavía no tienen turno.
        </EstadoVacio>
      )}

      {consultas.length > 0 && (
        <ul className="space-y-3">
          {consultas.map(consulta => (
            <li key={`${consulta.id}-${consulta.actualizado_en}`}>
              <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 className="break-words text-lg font-bold text-piedra-950">
                    {consulta.nombre}
                  </h2>
                  <p className="mt-0.5 text-base font-semibold tabular-nums text-piedra-700">
                    {consulta.telefono}
                  </p>
                  <p className="mt-1 break-words text-base text-piedra-600">
                    Consulta del{" "}
                    <span className="tabular-nums">
                      {new Intl.DateTimeFormat("es-AR", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        timeZone: "America/Argentina/Buenos_Aires",
                      }).format(new Date(consulta.creado_en))}
                    </span>
                    {consulta.mensaje ? ` · ${consulta.mensaje.slice(0, 90)}` : ""}
                  </p>
                  <Link
                    href={`/admision/${consulta.id}`}
                    className={cn(
                      CLASES_ENLACE,
                      "mt-1 inline-flex min-h-11 items-center",
                    )}
                  >
                    Ver consulta antes de reservar
                  </Link>
                </div>
                <FormularioReserva consulta={consulta} fecha={fecha} franja={franja} />
              </Card>
            </li>
          ))}
        </ul>
      )}

      <PaginacionListado
        pagina={pagina}
        total={total}
        anterior={enlace(pagina - 1)}
        siguiente={enlace(pagina + 1)}
        etiqueta="familias"
      />
    </div>
  );
}
