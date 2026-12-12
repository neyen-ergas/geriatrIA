import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Search, SearchX, UserPlus, Users } from "lucide-react";
import {
  BotonEnlace,
  Button,
  Card,
  EncabezadoPagina,
  EstadoVacio,
  Input,
  Label,
} from "@/components/ui";
import { PaginacionListado } from "@/components/paginacion-listado";
import { requerirSesion } from "@/lib/auth";
import { enlaceEmpleados } from "@/lib/empleados";
import { busquedaPersonas } from "@/lib/busqueda-personas";
import { listarEmpleados } from "@/lib/empleados-datos";
import { formatearFechaPago } from "@/lib/pagos";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Empleados · geriatrIA" };
export default async function EmpleadosPage({
  searchParams,
}: {
  searchParams: Promise<{
    estado?: string | string[];
    pagina?: string | string[];
    buscar?: string | string[];
  }>;
}): Promise<React.ReactElement> {
  await requerirSesion("administration");
  const parametros = await searchParams;
  const bajas = parametros.estado === "bajas";
  const busqueda = busquedaPersonas(parametros.buscar);
  const { empleados, total, pagina } = await listarEmpleados(
    bajas,
    parametros.pagina,
    busqueda,
  );
  const claseFiltro = (activo: boolean) =>
    cn(
      "inline-flex min-h-11 items-center justify-center rounded-md border px-4 text-base font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:ring-offset-2",
      activo
        ? "border-ocre-400 bg-ocre-300 text-casona-950"
        : "border-piedra-200 bg-white text-piedra-700 hover:bg-piedra-50 hover:text-piedra-900",
    );
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Empleados"
        bajada="Fichas del personal, roles profesionales y sus datos laborales."
        acciones={
          <BotonEnlace href="/empleados/nuevo">
            <UserPlus className="h-5 w-5" aria-hidden="true" />
            Registrar empleado
          </BotonEnlace>
        }
      />

      <nav aria-label="Estado del personal" className="flex flex-wrap gap-2">
        <Link
          href={enlaceEmpleados(1, false, busqueda)}
          aria-current={!bajas ? "page" : undefined}
          className={claseFiltro(!bajas)}
        >
          Activos
        </Link>
        <Link
          href={enlaceEmpleados(1, true, busqueda)}
          aria-current={bajas ? "page" : undefined}
          className={claseFiltro(bajas)}
        >
          Bajas
        </Link>
      </nav>

      <form
        action="/empleados"
        role="search"
        className="flex flex-col gap-3 rounded-md border border-piedra-200 bg-white p-4 sm:flex-row sm:flex-wrap sm:items-end"
      >
        {bajas && <input type="hidden" name="estado" value="bajas" />}
        <div className="min-w-0 flex-1">
          <Label htmlFor="empleados-buscar">
            Buscar empleado por nombre, apellido o DNI
          </Label>
          <Input
            id="empleados-buscar"
            name="buscar"
            type="search"
            maxLength={80}
            defaultValue={busqueda}
            placeholder="Nombre o DNI"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="outline" className="grow sm:grow-0">
            <Search className="h-5 w-5" aria-hidden="true" />
            Buscar
          </Button>
          {busqueda && (
            <BotonEnlace
              href={enlaceEmpleados(1, bajas)}
              variant="ghost"
              className="grow sm:grow-0"
            >
              Limpiar
            </BotonEnlace>
          )}
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-bold text-piedra-900">
          {bajas ? "Personal dado de baja" : "Personal activo"}
        </h2>
        <span className="text-base font-semibold text-piedra-700 tabular-nums">
          {total} {total === 1 ? "registro" : "registros"}
        </span>
      </div>

      {empleados.length === 0 &&
        (busqueda ? (
          <EstadoVacio
            icono={SearchX}
            titulo="Sin resultados"
            accion={
              <BotonEnlace href={enlaceEmpleados(1, bajas)} variant="outline">
                Limpiar la búsqueda
              </BotonEnlace>
            }
          >
            {`No encontramos empleados para “${busqueda}”. Probá con otro nombre o DNI.`}
          </EstadoVacio>
        ) : bajas ? (
          <EstadoVacio
            icono={Users}
            titulo="No hay empleados dados de baja"
            accion={
              <BotonEnlace href={enlaceEmpleados(1, false)} variant="outline">
                Ver personal activo
              </BotonEnlace>
            }
          />
        ) : (
          <EstadoVacio
            icono={Users}
            titulo="Todavía no cargaste a nadie del personal"
            accion={
              <BotonEnlace href="/empleados/nuevo" variant="outline">
                Registrar al primer empleado
              </BotonEnlace>
            }
          >
            Las fichas sirven para armar los turnos.
          </EstadoVacio>
        ))}
      {empleados.length > 0 && (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-piedra-200">
            {empleados.map(empleado => (
              <li key={empleado.id}>
                <Link
                  href={`/empleados/${empleado.id}`}
                  className="group flex flex-col gap-3 p-4 transition-colors duration-150 hover:bg-piedra-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-casona-700 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div
                      aria-hidden="true"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-piedra-100 text-base font-bold text-piedra-700"
                    >
                      {empleado.first_name.slice(0, 1)}
                      {empleado.last_name.slice(0, 1)}
                    </div>
                    <div className="min-w-0">
                      <p className="break-words text-lg font-bold text-piedra-900">
                        {empleado.last_name}, {empleado.first_name}
                      </p>
                      <p className="mt-0.5 break-words text-base text-piedra-700">
                        {empleado.job_title} ·{" "}
                        <span className="tabular-nums">DNI {empleado.dni}</span>
                      </p>
                      <p className="mt-0.5 text-base text-piedra-600 tabular-nums">
                        Ingreso {formatearFechaPago(empleado.hired_at)}
                        {empleado.terminated_at &&
                          ` · Baja ${formatearFechaPago(empleado.terminated_at)}`}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start text-base font-semibold text-casona-800 underline decoration-casona-800/40 underline-offset-[0.2em] group-hover:text-casona-900 group-hover:decoration-casona-900 sm:self-center">
                    Ver ficha
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <PaginacionListado
        pagina={pagina}
        total={total}
        etiqueta="empleados"
        anterior={enlaceEmpleados(pagina - 1, bajas, busqueda)}
        siguiente={enlaceEmpleados(pagina + 1, bajas, busqueda)}
      />
    </div>
  );
}
