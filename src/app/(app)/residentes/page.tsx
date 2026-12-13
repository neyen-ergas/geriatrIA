import type { Metadata } from "next";
import Link from "next/link";
import {
  BedDouble,
  CalendarDays,
  History,
  LogOut,
  Pencil,
  PencilLine,
  Plus,
  RotateCcw,
  Search,
  UsersRound,
} from "lucide-react";
import { requerirSesion } from "@/lib/auth";
import { SoloGestion } from "@/components/permisos";
import {
  Aviso,
  Avatar,
  Badge,
  BotonEnlace,
  Button,
  Card,
  CLASES_ENLACE,
  EncabezadoPagina,
  EstadoVacio,
  Input,
  Label,
  clasesBoton,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import { PaginacionListado } from "@/components/paginacion-listado";
import { paginaListado } from "@/lib/paginacion";
import { enlaceResidentes } from "@/lib/paginacion-residentes";
import { busquedaPersonas } from "@/lib/busqueda-personas";
import {
  contarEstadias,
  listarResidentesActivos,
  listarResidentesDadosDeBaja,
  type ResidenteActivo,
  type ResidenteDadoDeBaja,
} from "@/lib/residentes-datos";

export const metadata: Metadata = {
  title: "Residentes · geriatrIA",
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

export default async function ResidentesPage({
  searchParams,
}: {
  searchParams: Promise<{
    actualizado?: string;
    baja?: string;
    corregida?: string;
    creado?: string;
    estado?: string;
    reingreso?: string;
    reabierta?: string;
    pagina?: string | string[];
    buscar?: string | string[];
  }>;
}) {
  await requerirSesion("operational.read");
  const {
    actualizado,
    baja,
    corregida,
    creado,
    estado,
    reingreso,
    reabierta,
    pagina: paginaParam,
    buscar,
  } = await searchParams;
  const mostrarBajas = estado === "bajas";
  const busqueda = busquedaPersonas(buscar);
  let residentesActivos: ResidenteActivo[] = [];
  let residentesDadosDeBaja: ResidenteDadoDeBaja[] = [];
  let errorCarga = false;
  let cantidad = 0;
  let pagina = 1;

  try {
    cantidad = await contarEstadias(mostrarBajas, busqueda);
    pagina = paginaListado(paginaParam, cantidad);
    if (mostrarBajas) {
      residentesDadosDeBaja = await listarResidentesDadosDeBaja(pagina, busqueda);
    } else {
      residentesActivos = await listarResidentesActivos(pagina, busqueda);
    }
  } catch (error) {
    errorCarga = true;
    console.error(error);
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Residentes"
        bajada="Ingresos vigentes e historial de estadías finalizadas."
        acciones={
          <SoloGestion>
            <BotonEnlace href="/residentes/nuevo">
              <Plus className="h-5 w-5" aria-hidden="true" />
              Nuevo ingreso
            </BotonEnlace>
          </SoloGestion>
        }
      />

      {creado && (
        <Aviso tono="exito" titulo="Ingreso registrado correctamente">
          La persona ya cuenta con su estadía activa y ficha clínica disponible.
        </Aviso>
      )}
      {actualizado && (
        <Aviso tono="exito" titulo="Estadía actualizada">
          Los cambios en las condiciones del ingreso quedaron guardados.
        </Aviso>
      )}
      {baja && (
        <Aviso tono="exito" titulo="Baja registrada">
          La estadía finalizó. El historial permanece disponible para consulta.
        </Aviso>
      )}
      {reingreso && (
        <Aviso tono="exito" titulo="Reingreso confirmado">
          La persona vuelve a figurar con estadía activa.
        </Aviso>
      )}
      {corregida && (
        <Aviso tono="exito" titulo="Baja corregida">
          La fecha y el motivo de la baja quedaron guardados.
        </Aviso>
      )}
      {reabierta && (
        <Aviso tono="exito" titulo="Baja deshecha">
          La persona vuelve a figurar como residente activo, con la misma estadía y su
          cuenta.
        </Aviso>
      )}

      <nav
        aria-label="Estado de los residentes"
        className="inline-flex gap-1 rounded-md border border-piedra-200 bg-white p-1 text-base font-semibold"
      >
        <Link
          href={enlaceResidentes(1, false, busqueda)}
          aria-current={!mostrarBajas ? "page" : undefined}
          className={claseFiltro(!mostrarBajas)}
        >
          Activos
        </Link>
        <Link
          href={enlaceResidentes(1, true, busqueda)}
          aria-current={mostrarBajas ? "page" : undefined}
          className={claseFiltro(mostrarBajas)}
        >
          Bajas
        </Link>
      </nav>

      <form
        action="/residentes"
        role="search"
        aria-label="Buscar residentes"
        className="flex flex-wrap items-end gap-2 rounded-md border border-piedra-200 bg-white p-4"
      >
        {mostrarBajas && <input type="hidden" name="estado" value="bajas" />}
        <div className="w-full min-w-0 sm:w-auto sm:flex-1">
          <Label htmlFor="buscar-residente">
            Buscar residente por nombre, apellido o DNI
          </Label>
          <Input
            id="buscar-residente"
            name="buscar"
            type="search"
            maxLength={80}
            defaultValue={busqueda}
            placeholder="Ej.: Lucero o 7803903"
          />
        </div>
        <Button type="submit" variant="outline" className="grow sm:grow-0">
          <Search className="h-5 w-5" aria-hidden="true" />
          Buscar
        </Button>
        {busqueda && (
          <Link
            href={enlaceResidentes(1, mostrarBajas)}
            className={cn(
              CLASES_ENLACE,
              "inline-flex min-h-11 items-center px-2 text-base",
            )}
          >
            Limpiar
          </Link>
        )}
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-piedra-950">
          {mostrarBajas ? "Historial de bajas" : "Residentes activos"}
        </h2>
        {!errorCarga && (
          <Badge
            className={cn(
              "tabular-nums",
              mostrarBajas
                ? "border-piedra-200 bg-piedra-50 text-piedra-700"
                : "border-casona-200 bg-casona-50 text-casona-800",
            )}
          >
            {cantidad} {cantidad === 1 ? "registro" : "registros"}
          </Badge>
        )}
      </div>

      {errorCarga ? (
        <Aviso tono="error" titulo="No pudimos cargar los residentes">
          Intentá nuevamente. Si el problema continúa, contactá al equipo para que lo
          revise.
        </Aviso>
      ) : busqueda && cantidad === 0 ? (
        <EstadoVacio
          icono={Search}
          titulo={`No encontramos residentes para “${busqueda}”`}
          accion={
            <BotonEnlace href={enlaceResidentes(1, mostrarBajas)} variant="outline">
              Limpiar la búsqueda
            </BotonEnlace>
          }
        >
          Probá con otro nombre o DNI.
        </EstadoVacio>
      ) : mostrarBajas ? (
        residentesDadosDeBaja.length === 0 ? (
          <EstadoVacio
            icono={History}
            titulo="Todavía no hay bajas registradas"
            accion={
              <BotonEnlace href={enlaceResidentes(1, false)} variant="outline">
                Ver residentes activos
              </BotonEnlace>
            }
          >
            Los ingresos finalizados aparecerán acá sin perder su historial.
          </EstadoVacio>
        ) : (
          <TablaBajas residentes={residentesDadosDeBaja} />
        )
      ) : residentesActivos.length === 0 ? (
        <EstadoVacio
          icono={UsersRound}
          titulo="Todavía no hay residentes activos"
          accion={
            <SoloGestion>
              <BotonEnlace href="/residentes/nuevo" variant="outline">
                <Plus className="h-5 w-5" aria-hidden="true" />
                Registrar el primer ingreso
              </BotonEnlace>
            </SoloGestion>
          }
        >
          Cuando registres un ingreso, la persona aparece en este listado con su cuenta de
          pagos.
        </EstadoVacio>
      ) : (
        <TablaActivos residentes={residentesActivos} />
      )}
      {!errorCarga && (
        <PaginacionListado
          pagina={pagina}
          total={cantidad}
          anterior={enlaceResidentes(pagina - 1, mostrarBajas, busqueda)}
          siguiente={enlaceResidentes(pagina + 1, mostrarBajas, busqueda)}
          etiqueta={mostrarBajas ? "estadías finalizadas" : "residentes"}
        />
      )}
    </div>
  );
}

/** Filtro segmentado: el activo va en ocre, como todo "estás acá". */
function claseFiltro(activo: boolean): string {
  return cn(
    "inline-flex min-h-11 items-center rounded-md px-5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700",
    activo
      ? "bg-ocre-300 text-casona-950"
      : "text-piedra-700 hover:bg-piedra-100 hover:text-piedra-950",
  );
}

/** Nombre del residente: enlace a su ficha, con área táctil cómoda. */
function EnlaceFicha({ id, nombre }: { id: string; nombre: string }) {
  return (
    <Link
      href={`/residentes/ficha/${id}`}
      className={cn(
        CLASES_ENLACE,
        "inline-flex min-h-11 items-center break-words text-lg",
      )}
    >
      {nombre}
    </Link>
  );
}

const CLASE_BAJA = clasesBoton(
  "outline",
  "md",
  "border-oxido-200 text-oxido-800 hover:border-oxido-300 hover:bg-oxido-50 focus-visible:ring-oxido-700",
);

function TablaActivos({ residentes }: { residentes: ResidenteActivo[] }) {
  return (
    <Card className="overflow-hidden">
      {/* Vista móvil tipo tarjeta para pantallas chicas (< md) */}
      <ul
        className="block divide-y divide-piedra-200 md:hidden"
        aria-label="Listado de residentes activos"
      >
        {residentes.map(({ admissionId, admittedAt, room, resident }) => {
          const nombreCompleto = `${resident.first_name} ${resident.last_name}`;

          return (
            <li key={admissionId} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <Avatar
                    nombre={nombreCompleto}
                    colorClass="bg-casona-600"
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <EnlaceFicha id={resident.id} nombre={nombreCompleto} />
                    <div className="text-base text-piedra-600 tabular-nums">
                      DNI {resident.dni}
                    </div>
                  </div>
                </div>
                <Habitacion room={room} />
              </div>

              <dl className="grid grid-cols-2 gap-3 rounded-md bg-piedra-50 p-3 text-base">
                <div>
                  <dt className="text-piedra-600">Nacimiento</dt>
                  <dd className="font-semibold text-piedra-900 tabular-nums">
                    {formatearFecha(resident.birth_date)}
                  </dd>
                </div>
                <div>
                  <dt className="text-piedra-600">Ingreso</dt>
                  <dd className="font-semibold text-piedra-900 tabular-nums">
                    {formatearFecha(admittedAt)}
                  </dd>
                </div>
              </dl>

              <SoloGestion>
                <div className="flex flex-wrap gap-2 [&>*]:grow">
                  <Link
                    href={`/residentes/${admissionId}/editar`}
                    className={clasesBoton("outline")}
                  >
                    <Pencil className="h-5 w-5" aria-hidden="true" />
                    Editar
                  </Link>
                  <Link href={`/residentes/${admissionId}/baja`} className={CLASE_BAJA}>
                    <LogOut className="h-5 w-5" aria-hidden="true" />
                    Dar de baja
                  </Link>
                </div>
              </SoloGestion>
            </li>
          );
        })}
      </ul>

      {/* Vista de tabla tradicional para pantallas medianas y grandes (>= md) */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[940px] text-left text-base">
          <caption className="sr-only">Listado de residentes activos</caption>
          <thead className="border-b border-piedra-200 bg-piedra-50 text-sm text-piedra-700">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">
                Residente
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Nacimiento
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Habitación
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Ingreso
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-piedra-200">
            {residentes.map(({ admissionId, admittedAt, room, resident }) => {
              const nombreCompleto = `${resident.first_name} ${resident.last_name}`;

              return (
                <tr key={admissionId} className="hover:bg-piedra-50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar nombre={nombreCompleto} colorClass="bg-casona-600" />
                      <div className="min-w-0">
                        <EnlaceFicha id={resident.id} nombre={nombreCompleto} />
                        <div className="text-base text-piedra-600 tabular-nums">
                          DNI {resident.dni}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-piedra-800 tabular-nums">
                    {formatearFecha(resident.birth_date)}
                  </td>
                  <td className="px-5 py-3">
                    <Habitacion room={room} />
                  </td>
                  <td className="px-5 py-3 text-piedra-800 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays
                        className="h-4 w-4 text-piedra-600"
                        aria-hidden="true"
                      />
                      {formatearFecha(admittedAt)}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <SoloGestion>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/residentes/${admissionId}/editar`}
                          className={clasesBoton("outline")}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                          Editar
                        </Link>
                        <Link
                          href={`/residentes/${admissionId}/baja`}
                          className={CLASE_BAJA}
                        >
                          <LogOut className="h-4 w-4" aria-hidden="true" />
                          Dar de baja
                        </Link>
                      </div>
                    </SoloGestion>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function TablaBajas({ residentes }: { residentes: ResidenteDadoDeBaja[] }) {
  return (
    <Card className="overflow-hidden">
      {/* Vista móvil tipo tarjeta para pantallas chicas (< md) */}
      <ul
        className="block divide-y divide-piedra-200 md:hidden"
        aria-label="Historial de bajas de residentes"
      >
        {residentes.map(
          ({
            admissionId,
            admittedAt,
            canBeReadmitted,
            dischargedAt,
            dischargeReason,
            room,
            resident,
          }) => {
            const nombreCompleto = `${resident.first_name} ${resident.last_name}`;

            return (
              <li key={admissionId} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <Avatar nombre={nombreCompleto} className="mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <EnlaceFicha id={resident.id} nombre={nombreCompleto} />
                      <div className="text-base text-piedra-600 tabular-nums">
                        DNI {resident.dni}
                      </div>
                    </div>
                  </div>
                  <Habitacion room={room} />
                </div>

                <dl className="grid grid-cols-2 gap-3 rounded-md bg-piedra-50 p-3 text-base">
                  <div>
                    <dt className="text-piedra-600">Ingreso</dt>
                    <dd className="font-semibold text-piedra-900 tabular-nums">
                      {formatearFecha(admittedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-piedra-600">Baja</dt>
                    <dd className="font-semibold text-piedra-900 tabular-nums">
                      {formatearFecha(dischargedAt)}
                    </dd>
                  </div>
                  {dischargeReason && (
                    <div className="col-span-2">
                      <dt className="text-piedra-600">Motivo</dt>
                      <dd className="whitespace-normal break-words text-piedra-900">
                        {dischargeReason}
                      </dd>
                    </div>
                  )}
                </dl>

                <SoloGestion>
                  <div className="flex flex-col gap-2">
                    {canBeReadmitted && (
                      <Link
                        href={`/residentes/reingreso/${resident.id}`}
                        className={clasesBoton("outline", "md", "w-full")}
                      >
                        <RotateCcw className="h-5 w-5" aria-hidden="true" />
                        Reingresar
                      </Link>
                    )}
                    <Link
                      href={`/residentes/${admissionId}/baja/corregir`}
                      className={clasesBoton("ghost", "md", "w-full")}
                    >
                      <PencilLine className="h-5 w-5" aria-hidden="true" />
                      Corregir o deshacer la baja
                    </Link>
                  </div>
                </SoloGestion>
              </li>
            );
          },
        )}
      </ul>

      {/* Vista de tabla tradicional para pantallas medianas y grandes (>= md) */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[1040px] text-left text-base">
          <caption className="sr-only">Historial de bajas de residentes</caption>
          <thead className="border-b border-piedra-200 bg-piedra-50 text-sm text-piedra-700">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">
                Residente
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Habitación
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Ingreso
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Baja
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Motivo
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-piedra-200">
            {residentes.map(
              ({
                admissionId,
                admittedAt,
                canBeReadmitted,
                dischargedAt,
                dischargeReason,
                room,
                resident,
              }) => {
                const nombreCompleto = `${resident.first_name} ${resident.last_name}`;

                return (
                  <tr key={admissionId} className="hover:bg-piedra-50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar nombre={nombreCompleto} />
                        <div className="min-w-0">
                          <EnlaceFicha id={resident.id} nombre={nombreCompleto} />
                          <div className="text-base text-piedra-600 tabular-nums">
                            DNI {resident.dni}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <Habitacion room={room} />
                    </td>
                    <td className="px-5 py-3 text-piedra-800 tabular-nums">
                      {formatearFecha(admittedAt)}
                    </td>
                    <td className="px-5 py-3 font-semibold text-piedra-900 tabular-nums">
                      {formatearFecha(dischargedAt)}
                    </td>
                    <td className="max-w-sm whitespace-normal break-words px-5 py-3 text-piedra-800">
                      {dischargeReason || (
                        <span className="text-piedra-600">Sin motivo registrado</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <SoloGestion>
                        <div className="flex flex-wrap gap-2">
                          {canBeReadmitted && (
                            <Link
                              href={`/residentes/reingreso/${resident.id}`}
                              className={clasesBoton("outline")}
                            >
                              <RotateCcw className="h-4 w-4" aria-hidden="true" />
                              Reingresar
                            </Link>
                          )}
                          <Link
                            href={`/residentes/${admissionId}/baja/corregir`}
                            aria-label={`Corregir o deshacer la baja de ${nombreCompleto}`}
                            className={clasesBoton("ghost")}
                          >
                            <PencilLine className="h-4 w-4" aria-hidden="true" />
                            Corregir
                          </Link>
                        </div>
                      </SoloGestion>
                    </td>
                  </tr>
                );
              },
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Habitacion({ room }: { room: string | null }) {
  return (
    <Badge
      className={cn(
        "shrink-0",
        room
          ? "border-cobalto-200 bg-cobalto-50 text-cobalto-800"
          : "border-ocre-400 bg-ocre-100 text-ocre-950",
      )}
    >
      <BedDouble className="h-4 w-4" aria-hidden="true" />
      {room || "Sin asignar"}
    </Badge>
  );
}
