import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import {
  Aviso,
  BotonEnlace,
  Button,
  EncabezadoPagina,
  Input,
  Label,
} from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { enlaceTurnos, etiquetaDiaSemana, semanaTurnos } from "@/lib/turnos";
import type { EmpleadoTurno, Turno } from "@/lib/turnos";
import { listarEmpleadosParaTurnos, listarTurnosSemana } from "@/lib/turnos-datos";
import { GrillaTurnos } from "./grilla-turnos";

export const metadata: Metadata = {
  title: "Turnos · geriatrIA",
};

export default async function TurnosPage({
  searchParams,
}: {
  searchParams: Promise<{ semana?: string | string[] }>;
}): Promise<React.ReactElement> {
  await requerirSesion("administration");
  const params = await searchParams;
  const hoy = hoyEnArgentina();
  const semana = semanaTurnos(params.semana, hoy);

  let turnos: Turno[] = [];
  let empleados: EmpleadoTurno[] = [];
  let errorCarga: string | null = null;

  try {
    const [turnosData, empleadosData] = await Promise.all([
      listarTurnosSemana(semana.inicio, semana.fin),
      listarEmpleadosParaTurnos(),
    ]);
    turnos = turnosData;
    empleados = empleadosData;
  } catch {
    errorCarga = "No se pudieron cargar los turnos de la semana. Intentá nuevamente.";
  }

  const esAdmin = true;
  const esSemanaActual = semana.dias.includes(hoy);
  const claseNavSemana =
    "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md px-2 text-center text-base font-semibold text-piedra-800 transition-colors duration-150 hover:bg-piedra-100 hover:text-piedra-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700 sm:px-3";

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Turnos del personal"
        bajada="Planificación semanal de turnos, guardias, descansos y cobertura de ausencias."
      />

      {errorCarga ? (
        <Aviso
          tono="error"
          titulo={errorCarga}
          accion={
            <BotonEnlace href={enlaceTurnos(semana.inicio)} variant="outline">
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              Reintentar
            </BotonEnlace>
          }
        >
          Ocurrió un problema de comunicación al consultar la base de datos.
        </Aviso>
      ) : (
        <>
          {/* Navegación semanal */}
          <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
            <nav
              aria-label="Navegación semanal de turnos"
              className="grid grid-cols-3 gap-1 rounded-md border border-piedra-200 bg-white p-1 sm:inline-flex sm:items-center"
            >
              {semana.anterior ? (
                <Link href={enlaceTurnos(semana.anterior)} className={claseNavSemana}>
                  <ChevronLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>
                    <span className="sr-only sm:not-sr-only">Semana </span>anterior
                  </span>
                </Link>
              ) : (
                <span aria-hidden="true" />
              )}
              <Link
                href="/turnos"
                aria-current={esSemanaActual ? "page" : undefined}
                className={
                  esSemanaActual
                    ? `${claseNavSemana} border border-ocre-400 bg-ocre-300 text-casona-950 hover:bg-ocre-200`
                    : claseNavSemana
                }
              >
                Esta semana
              </Link>
              {semana.siguiente ? (
                <Link href={enlaceTurnos(semana.siguiente)} className={claseNavSemana}>
                  <span>
                    <span className="sr-only sm:not-sr-only">Semana </span>siguiente
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
                </Link>
              ) : (
                <span aria-hidden="true" />
              )}
            </nav>

            <form
              action="/turnos"
              method="get"
              className="flex flex-wrap items-end gap-2"
            >
              <div className="min-w-0 flex-1 sm:flex-none">
                <Label htmlFor="turnos-semana" className="mb-1">
                  Ir a la semana del
                </Label>
                <Input
                  id="turnos-semana"
                  key={semana.inicio}
                  type="date"
                  name="semana"
                  required
                  defaultValue={semana.inicio}
                  className="sm:w-48"
                />
              </div>
              <Button type="submit" variant="outline">
                Ir
              </Button>
            </form>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-base text-piedra-700">
            <p>
              Semana del{" "}
              <span className="font-bold text-piedra-900">
                {etiquetaDiaSemana(semana.inicio)}
              </span>{" "}
              al{" "}
              <span className="font-bold text-piedra-900">
                {etiquetaDiaSemana(semana.fin)}
              </span>
            </p>
            <span className="font-semibold text-piedra-800 tabular-nums">
              {turnos.length}{" "}
              {turnos.length === 1 ? "turno programado" : "turnos programados"}
            </span>
          </div>

          {/* Grilla interactiva de turnos */}
          <GrillaTurnos
            semana={semana}
            turnos={turnos}
            empleados={empleados}
            hoy={hoy}
            esAdmin={esAdmin}
          />

          <p className="text-sm leading-relaxed text-piedra-600">
            La base de datos impide turnos superpuestos para un mismo empleado en la misma
            fecha y franja. Cancelar un turno libera el horario conservando el registro
            histórico.
          </p>
        </>
      )}
    </div>
  );
}
