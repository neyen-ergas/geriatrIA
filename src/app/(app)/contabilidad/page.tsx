import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarClock, CircleAlert, Search, Wallet } from "lucide-react";
import {
  Aviso,
  Badge,
  BotonEnlace,
  Button,
  Card,
  CLASES_ENLACE,
  EncabezadoPagina,
  EstadoVacio,
  Input,
  Label,
} from "@/components/ui";
import { PaginacionListado } from "@/components/paginacion-listado";
import { requerirSesion } from "@/lib/auth";
import { listarCuentas } from "@/lib/pagos-datos";
import { listarCuotasSinCrear } from "@/lib/cuotas-sin-crear";
import { generarCuotasPendientes } from "@/lib/cuotas-automaticas";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { enlaceContabilidad, formatearFechaPago } from "@/lib/pagos";
import { cn } from "@/lib/utils";
import { busquedaPersonas } from "@/lib/busqueda-personas";

export const metadata: Metadata = { title: "Pagos · geriatrIA" };

export default async function ContabilidadPage({
  searchParams,
}: {
  searchParams: Promise<{
    estado?: string;
    pagina?: string | string[];
    buscar?: string | string[];
  }>;
}): Promise<React.ReactElement> {
  const rol = await requerirSesion("operational.read");
  await generarCuotasPendientes(rol);
  const parametros = await searchParams;
  const bajas = parametros.estado === "bajas";
  const busqueda = busquedaPersonas(parametros.buscar);
  const { cuentas, total, pagina } = await listarCuentas(
    bajas,
    parametros.pagina,
    busqueda,
  );
  let sinCrear = new Set<string>();
  let errorCuotas = false;
  if (!bajas) {
    try {
      sinCrear = new Set(
        (await listarCuotasSinCrear(hoyEnArgentina().slice(0, 7))).map(
          cuota => cuota.admissionId,
        ),
      );
    } catch {
      errorCuotas = true;
    }
  }
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Pagos"
        bajada="Elegí una estadía para consultar sus cuotas, pagos acumulados y saldos."
        acciones={
          <BotonEnlace href="/contabilidad/vencimientos">
            <CalendarClock className="h-5 w-5" aria-hidden="true" />
            Vencimientos del mes
          </BotonEnlace>
        }
      />

      {!bajas && errorCuotas && (
        <Aviso
          tono="error"
          titulo="No pudimos comprobar si faltan cuotas por crear este mes"
        >
          Revisá cada cuenta.
        </Aviso>
      )}
      {!bajas && !errorCuotas && sinCrear.size > 0 && (
        <Aviso
          tono="pendiente"
          titulo={`${sinCrear.size} ${sinCrear.size === 1 ? "cuenta no tiene" : "cuentas no tienen"} la cuota de este mes`}
        >
          Las cuotas se crean solas cada mes. Si falta una, suele ser porque se anuló:
          creá la nueva desde la cuenta.
        </Aviso>
      )}

      <nav aria-label="Estado de las estadías" className="flex flex-wrap gap-2">
        {[false, true].map(finalizada => (
          <Link
            key={String(finalizada)}
            href={enlaceContabilidad(1, finalizada, busqueda)}
            aria-current={bajas === finalizada ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-md border px-4 text-base font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:ring-offset-2",
              bajas === finalizada
                ? "border-ocre-400 bg-ocre-300 text-casona-950"
                : "border-piedra-200 bg-white text-piedra-700 hover:bg-piedra-50 hover:text-piedra-900",
            )}
          >
            {finalizada ? "Estadías finalizadas" : "Residentes activos"}
          </Link>
        ))}
      </nav>

      <Card className="p-4 sm:p-5">
        <form
          action="/contabilidad"
          role="search"
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          {bajas && <input type="hidden" name="estado" value="bajas" />}
          <div className="min-w-0 flex-1">
            <Label htmlFor="buscar">Buscar cuenta por nombre, apellido o DNI</Label>
            <Input
              id="buscar"
              name="buscar"
              type="search"
              maxLength={80}
              defaultValue={busqueda}
              placeholder="Nombre o DNI"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" variant="outline" className="w-full sm:w-auto">
              <Search className="h-5 w-5" aria-hidden="true" />
              Buscar
            </Button>
            {busqueda && (
              <Link
                href={enlaceContabilidad(1, bajas)}
                className={cn(CLASES_ENLACE, "inline-flex min-h-11 items-center px-2")}
              >
                Limpiar
              </Link>
            )}
          </div>
        </form>
      </Card>

      {cuentas.length === 0 ? (
        busqueda ? (
          <EstadoVacio
            icono={Search}
            titulo={`No encontramos cuentas para “${busqueda}”`}
          >
            Probá con otro nombre o DNI.
          </EstadoVacio>
        ) : bajas ? (
          <EstadoVacio
            icono={Wallet}
            titulo="No hay estadías finalizadas para consultar"
          />
        ) : (
          <EstadoVacio
            icono={Wallet}
            titulo="No hay estadías activas"
            accion={
              <BotonEnlace href="/residentes" variant="outline">
                Ir a Residentes
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </BotonEnlace>
            }
          >
            Cada cuenta se abre sola cuando registrás un ingreso en Residentes.
          </EstadoVacio>
        )
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-piedra-200">
            {cuentas.map(cuenta => (
              <li key={cuenta.id}>
                <Link
                  href={`/contabilidad/${cuenta.id}`}
                  className="group flex flex-col gap-4 p-4 transition-colors duration-150 hover:bg-piedra-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-casona-700 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-casona-100 text-base font-bold text-casona-900"
                      aria-hidden="true"
                    >
                      {cuenta.residents.last_name.slice(0, 1)}
                      {cuenta.residents.first_name.slice(0, 1)}
                    </div>
                    <div className="min-w-0">
                      <p className="break-words text-lg font-bold text-piedra-900 group-hover:text-casona-800">
                        {cuenta.residents.last_name}, {cuenta.residents.first_name}
                      </p>
                      <p className="mt-0.5 text-base tabular-nums text-piedra-700">
                        DNI {cuenta.residents.dni}
                      </p>
                      <p className="text-base tabular-nums text-piedra-600">
                        Ingreso {formatearFechaPago(cuenta.admitted_at)}
                        {cuenta.discharged_at &&
                          ` · Baja ${formatearFechaPago(cuenta.discharged_at)}`}
                      </p>
                      {sinCrear.has(cuenta.id) && (
                        <Badge className="mt-2 border-ocre-400 bg-ocre-100 text-ocre-950">
                          <CircleAlert className="h-4 w-4" aria-hidden="true" />
                          Falta la cuota de este mes
                        </Badge>
                      )}
                    </div>
                  </div>
                  <span className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-md border border-piedra-300 bg-white px-4 text-base font-semibold text-casona-800 transition-colors duration-150 group-hover:border-piedra-400 sm:w-auto">
                    Ver cuenta
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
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
        etiqueta="cuentas"
        anterior={enlaceContabilidad(pagina - 1, bajas, busqueda)}
        siguiente={enlaceContabilidad(pagina + 1, bajas, busqueda)}
      />
    </div>
  );
}
