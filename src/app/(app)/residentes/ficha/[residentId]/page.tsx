import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, History, Pencil, Phone, Plus, UsersRound } from "lucide-react";
import {
  Aviso,
  Badge,
  BotonEnlace,
  Card,
  CLASES_ENLACE,
  EnlaceVolver,
  EstadoVacio,
  clasesBoton,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import { PaginacionListado } from "@/components/paginacion-listado";
import { requerirSesion } from "@/lib/auth";
import { tienePermiso } from "@/lib/permisos";
import { obtenerFichaResidente } from "@/lib/ficha-residente-datos";
import { enlaceFichaResidente } from "@/lib/ficha-residente";
import { formatearFechaPago, formatearImporte } from "@/lib/pagos";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import {
  CONFIG_REGISTRO,
  SECCIONES_REGISTRO,
  rutaRegistros,
} from "@/lib/registros-residente";

export const metadata = { title: "Ficha del residente · geriatrIA" };
function edadActual(nacimiento: string): number {
  const [anio, mes, dia] = nacimiento.split("-").map(Number);
  const [anioHoy, mesHoy, diaHoy] = hoyEnArgentina().split("-").map(Number);
  return anioHoy - anio - (mesHoy < mes || (mesHoy === mes && diaHoy < dia) ? 1 : 0);
}
/** Enlace de texto suelto, con 44px de alto para el dedo. */
const enlace = cn(CLASES_ENLACE, "inline-flex min-h-11 items-center gap-1.5 text-base");

/** El teléfono marcado tal como lo necesita `tel:`. */
function enlaceTelefono(telefono: string): string {
  return `tel:${telefono.replace(/[^\d+]/g, "")}`;
}

export default async function FichaResidentePage({
  params,
  searchParams,
}: {
  params: Promise<{ residentId: string }>;
  searchParams: Promise<{
    estadias?: string | string[];
    contactos?: string | string[];
    contacto?: string;
  }>;
}): Promise<React.ReactElement> {
  const rol = await requerirSesion("operational.read");
  const { residentId } = await params;
  const paginas = await searchParams;
  const ficha = await obtenerFichaResidente(
    residentId,
    paginas.estadias,
    paginas.contactos,
  );
  if (!ficha) notFound();
  const {
    residente,
    ingresoActivoId,
    habitacionActiva,
    contactoEmergencia,
    estadias,
    contactos,
  } = ficha;
  const puedeGestionar = tienePermiso(rol, "operational.write");
  const ruta = (estadia: number, contacto: number) =>
    enlaceFichaResidente(residente.id, estadia, contacto);

  return (
    <div className="space-y-8">
      <EnlaceVolver href="/residentes">Volver a residentes</EnlaceVolver>

      {/* Encabezado: quién es, dónde está y a quién llamar */}
      <section
        aria-labelledby="nombre-residente"
        className="rounded-md border border-piedra-200 bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-casona-600 text-xl font-bold text-white"
            >
              {residente.first_name[0]}
              {residente.last_name[0]}
            </div>
            <div className="min-w-0">
              <h1
                id="nombre-residente"
                className="break-words text-3xl font-bold leading-tight text-piedra-950"
              >
                {residente.first_name} {residente.last_name}
              </h1>
              <Badge
                className={cn(
                  "mt-2",
                  ingresoActivoId
                    ? "border-casona-200 bg-casona-50 text-casona-800"
                    : "border-piedra-200 bg-piedra-100 text-piedra-700",
                )}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block h-2 w-2 rounded-full ${ingresoActivoId ? "bg-casona-600" : "bg-piedra-500"}`}
                />
                {ingresoActivoId ? "Con estadía activa" : "Sin estadía activa"}
              </Badge>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-base text-piedra-700">
                <span className="tabular-nums">
                  {edadActual(residente.birth_date)} años
                </span>
                {habitacionActiva && (
                  <span className="font-semibold text-piedra-900">
                    Habitación {habitacionActiva}
                  </span>
                )}
                {residente.dni && (
                  <span className="tabular-nums">DNI {residente.dni}</span>
                )}
              </p>
            </div>
          </div>

          {puedeGestionar && (
            <div className="flex flex-col gap-2 sm:shrink-0 sm:flex-row sm:flex-wrap sm:justify-end">
              {ingresoActivoId ? (
                <>
                  <BotonEnlace
                    href={`/residentes/${ingresoActivoId}/editar`}
                    variant="outline"
                  >
                    <Pencil className="h-5 w-5" aria-hidden="true" />
                    Editar ingreso activo
                  </BotonEnlace>
                  <Link
                    href={`/residentes/${ingresoActivoId}/baja`}
                    className={clasesBoton(
                      "outline",
                      "md",
                      "border-oxido-200 text-oxido-800 hover:border-oxido-300 hover:bg-oxido-50 focus-visible:ring-oxido-700",
                    )}
                  >
                    Registrar baja
                  </Link>
                </>
              ) : (
                estadias.total > 0 && (
                  <BotonEnlace href={`/residentes/reingreso/${residente.id}`}>
                    Registrar reingreso
                  </BotonEnlace>
                )
              )}
            </div>
          )}
        </div>

        {contactoEmergencia ? (
          <div className="mt-5 rounded-md border border-oxido-200 bg-oxido-50 p-4">
            <h2 className="text-base font-bold text-oxido-900">Contacto de emergencia</h2>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="break-words text-lg font-semibold text-piedra-950">
                {contactoEmergencia.first_name} {contactoEmergencia.last_name}
                {contactoEmergencia.relationship && (
                  <span className="font-normal text-piedra-700">
                    {` · ${contactoEmergencia.relationship}`}
                  </span>
                )}
              </p>
              <a
                href={enlaceTelefono(contactoEmergencia.phone)}
                className={clasesBoton(
                  "danger",
                  "lg",
                  "w-full tabular-nums sm:w-auto sm:shrink-0",
                )}
              >
                <Phone className="h-5 w-5" aria-hidden="true" />
                Llamar {contactoEmergencia.phone}
              </a>
            </div>
          </div>
        ) : (
          <Aviso
            tono="pendiente"
            titulo="Falta designar un contacto de emergencia."
            className="mt-5"
            accion={
              puedeGestionar && (
                <BotonEnlace
                  href={`/residentes/ficha/${residente.id}/familiares/nuevo`}
                  variant="outline"
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                  Agregar contacto
                </BotonEnlace>
              )
            }
          />
        )}
      </section>

      {/* Apartados de la ficha */}
      <section aria-labelledby="apartados" className="space-y-3">
        <h2 id="apartados" className="text-lg font-bold text-piedra-950">
          Apartados clínicos y operativos
        </h2>
        <nav aria-labelledby="apartados">
          <ul className="grid gap-px overflow-hidden rounded-md border border-piedra-200 bg-piedra-200 sm:grid-cols-2 lg:grid-cols-3">
            {SECCIONES_REGISTRO.map(seccion => (
              <li key={seccion} className="bg-white">
                <Link
                  href={rutaRegistros(residente.id, seccion)}
                  className="group flex min-h-14 items-center justify-between gap-3 px-4 py-3 text-lg font-semibold text-piedra-900 transition-colors duration-150 hover:bg-casona-50 hover:text-casona-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-casona-700"
                >
                  <span className="min-w-0 break-words">
                    {CONFIG_REGISTRO[seccion].titulo}
                  </span>
                  <ChevronRight
                    className="h-5 w-5 shrink-0 text-piedra-600 group-hover:text-casona-800"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      {/* Datos personales */}
      <section aria-labelledby="datos-personales">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-piedra-200 pb-4">
            <h2 id="datos-personales" className="text-lg font-bold text-piedra-950">
              Datos personales
            </h2>
            <span className="text-base text-piedra-600">Identificación general</span>
          </div>
          <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Dato titulo="DNI" valor={residente.dni} />
            <Dato titulo="Nacimiento" valor={formatearFechaPago(residente.birth_date)} />
            <Dato titulo="Teléfono" valor={residente.phone} telefono />
            <Dato titulo="Domicilio" valor={residente.address} />
            <div className="sm:col-span-2 lg:col-span-2">
              <Dato titulo="Observaciones" valor={residente.notes} />
            </div>
          </dl>
        </Card>
      </section>

      {/* Familiares y contactos */}
      <section aria-labelledby="familiares" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 id="familiares" className="text-lg font-bold text-piedra-950">
              Familiares y contactos
            </h2>
            <p className="mt-1 text-base text-piedra-700">
              Contactos actuales de la persona, compartidos entre sus estadías.
            </p>
          </div>
          {puedeGestionar && contactos.total > 0 && (
            <BotonEnlace
              href={`/residentes/ficha/${residente.id}/familiares/nuevo`}
              variant="outline"
              className="w-full sm:w-auto sm:shrink-0"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              Agregar contacto
            </BotonEnlace>
          )}
        </div>

        {paginas.contacto === "1" && <Aviso tono="exito" titulo="Contacto guardado." />}

        {!contactos.total ? (
          <EstadoVacio
            icono={UsersRound}
            titulo="No hay contactos registrados"
            accion={
              puedeGestionar && (
                <BotonEnlace
                  href={`/residentes/ficha/${residente.id}/familiares/nuevo`}
                  variant="outline"
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                  Agregar contacto
                </BotonEnlace>
              )
            }
          >
            Familiares o personas de referencia a quienes avisar o consultar.
          </EstadoVacio>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {contactos.filas.map(contacto => (
              <li key={contacto.id}>
                <Card className="flex h-full flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-piedra-200 pb-3">
                      <div className="min-w-0">
                        <h3 className="break-words text-lg font-bold text-piedra-950">
                          {contacto.first_name} {contacto.last_name}
                        </h3>
                        <p className="text-base text-piedra-700">
                          {contacto.relationship || "Familiar"}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {contacto.is_emergency_contact && (
                          <Badge className="border-oxido-200 bg-oxido-50 text-oxido-800">
                            Emergencia
                          </Badge>
                        )}
                        {contacto.is_payment_responsible && (
                          <Badge className="border-cobalto-200 bg-cobalto-50 text-cobalto-800">
                            Resp. de pago
                          </Badge>
                        )}
                      </div>
                    </div>

                    <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                      <Dato titulo="Parentesco" valor={contacto.relationship} />
                      <Dato titulo="Teléfono" valor={contacto.phone} telefono />
                      <Dato
                        titulo="Contacto de emergencia"
                        valor={contacto.is_emergency_contact ? "Sí" : "No"}
                      />
                      <Dato
                        titulo="Responsable de pago"
                        valor={contacto.is_payment_responsible ? "Sí" : "No"}
                      />
                      <div className="sm:col-span-2">
                        <Dato titulo="Observaciones" valor={contacto.notes} />
                      </div>
                    </dl>
                  </div>

                  {puedeGestionar && (
                    <div className="mt-4 border-t border-piedra-200 pt-2">
                      <Link
                        href={`/residentes/ficha/${residente.id}/familiares/${contacto.id}/editar`}
                        className={enlace}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        Editar contacto
                      </Link>
                    </div>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
        <PaginacionListado
          pagina={contactos.pagina}
          total={contactos.total}
          etiqueta="contactos"
          anterior={`${ruta(estadias.pagina, contactos.pagina - 1)}#familiares`}
          siguiente={`${ruta(estadias.pagina, contactos.pagina + 1)}#familiares`}
        />
      </section>

      {/* Historial de estadías */}
      <section aria-labelledby="estadias" className="space-y-4">
        <div>
          <h2 id="estadias" className="text-lg font-bold text-piedra-950">
            Historial de estadías
          </h2>
          <p className="mt-1 text-base text-piedra-700">
            Registro histórico de admisiones, habitaciones asignadas y finanzas.
          </p>
        </div>

        {!estadias.total ? (
          <EstadoVacio icono={History} titulo="No hay estadías registradas">
            Cada ingreso de la persona aparece acá, con su habitación y su cuenta.
          </EstadoVacio>
        ) : (
          <ol className="space-y-4">
            {estadias.filas.map(estadia => (
              <li key={estadia.id}>
                <Card className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-piedra-200 pb-3">
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold text-piedra-950 tabular-nums">
                        Ingreso del {formatearFechaPago(estadia.admitted_at)}
                      </h3>
                      <p className="text-base text-piedra-700">
                        Habitación {estadia.room || "sin asignar"}
                      </p>
                    </div>
                    <Badge
                      className={
                        estadia.discharged_at
                          ? "border-piedra-200 bg-piedra-100 text-piedra-700"
                          : "border-casona-200 bg-casona-50 text-casona-800"
                      }
                    >
                      {estadia.discharged_at ? "Finalizada" : "Activa"}
                    </Badge>
                  </div>

                  <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Dato titulo="Habitación" valor={estadia.room} />
                    <Dato
                      titulo="Cuota mensual acordada"
                      valor={formatearImporte(estadia.monthly_fee, estadia.currency)}
                    />
                    <Dato titulo="Día de vencimiento" valor={String(estadia.due_day)} />
                    <Dato
                      titulo="Observaciones administrativas"
                      valor={estadia.administrative_notes}
                    />
                    {estadia.discharged_at && (
                      <>
                        <Dato
                          titulo="Fecha de baja"
                          valor={formatearFechaPago(estadia.discharged_at)}
                        />
                        <Dato titulo="Motivo de baja" valor={estadia.discharge_reason} />
                      </>
                    )}
                  </dl>

                  <div className="mt-4 flex flex-col items-start gap-x-6 border-t border-piedra-200 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
                    <Link href={`/contabilidad/${estadia.id}`} className={enlace}>
                      Ver cuotas y pagos de esta estadía
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    {puedeGestionar && (
                      <Link
                        href={`${rutaRegistros(residente.id, "pertenencias")}/nuevo?ingreso=${estadia.id}`}
                        className={enlace}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Agregar pertenencia a esta estadía
                      </Link>
                    )}
                  </div>
                </Card>
              </li>
            ))}
          </ol>
        )}
        <PaginacionListado
          pagina={estadias.pagina}
          total={estadias.total}
          etiqueta="estadías"
          anterior={`${ruta(estadias.pagina - 1, contactos.pagina)}#estadias`}
          siguiente={`${ruta(estadias.pagina + 1, contactos.pagina)}#estadias`}
        />
      </section>
    </div>
  );
}

function Dato({
  titulo,
  valor,
  telefono = false,
}: {
  titulo: string;
  valor: string | null;
  /** Si es un teléfono, se puede tocar para llamar desde el celular. */
  telefono?: boolean;
}): React.ReactElement {
  return (
    <div className="min-w-0 rounded-md bg-piedra-50 px-3.5 py-3">
      <dt className="text-base text-piedra-600">{titulo}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap break-words text-base font-semibold text-piedra-950 tabular-nums">
        {!valor ? (
          <span className="font-normal text-piedra-600">Sin registrar</span>
        ) : telefono ? (
          <a href={enlaceTelefono(valor)} className={enlace}>
            <Phone className="h-4 w-4" aria-hidden="true" />
            {valor}
          </a>
        ) : (
          valor
        )}
      </dd>
    </div>
  );
}
