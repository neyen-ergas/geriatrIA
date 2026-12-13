import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CircleAlert,
  CircleCheck,
  Phone,
  Search,
  Wallet,
} from "lucide-react";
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
import {
  listarCobros,
  listarCuentas,
  listarDeudores,
  type Cuenta,
} from "@/lib/pagos-datos";
import { listarCuotasSinCrear } from "@/lib/cuotas-sin-crear";
import { generarCuotasPendientes } from "@/lib/cuotas-automaticas";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import {
  enlaceContabilidad,
  enlaceTelefono,
  formatearFechaPago,
  formatearMontos,
  vistaCuentas,
  type Cobro,
  type VistaCuentas,
} from "@/lib/pagos";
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
  const vista = vistaCuentas(parametros.estado);
  const bajas = vista === "bajas";
  const busqueda = busquedaPersonas(parametros.buscar);
  let cuentas: Cuenta[];
  let total: number;
  let pagina: number;
  let cobros: Record<string, Cobro> = {};
  let errorCobros = false;
  if (vista === "deben") {
    ({ cuentas, cobros, total, pagina } = await listarDeudores(
      parametros.pagina,
      busqueda,
    ));
  } else {
    ({ cuentas, total, pagina } = await listarCuentas(
      bajas,
      parametros.pagina,
      busqueda,
    ));
    try {
      cobros = await listarCobros(cuentas);
    } catch {
      errorCobros = true;
    }
  }
  let sinCrear = new Set<string>();
  let errorCuotas = false;
  if (vista === "activos") {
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

      {errorCobros && (
        <Aviso tono="error" titulo="No pudimos calcular lo que debe cada cuenta">
          Abrí cada cuenta para ver sus saldos.
        </Aviso>
      )}
      {vista === "activos" && errorCuotas && (
        <Aviso
          tono="error"
          titulo="No pudimos comprobar si faltan cuotas por crear este mes"
        >
          Revisá cada cuenta.
        </Aviso>
      )}
      {vista === "activos" && !errorCuotas && sinCrear.size > 0 && (
        <Aviso
          tono="pendiente"
          titulo={`${sinCrear.size} ${sinCrear.size === 1 ? "cuenta no tiene" : "cuentas no tienen"} la cuota de este mes`}
        >
          Las cuotas se crean solas cada mes. Si falta una, suele ser porque se anuló:
          creá la nueva desde la cuenta.
        </Aviso>
      )}

      <nav aria-label="Qué cuentas ver" className="flex flex-wrap gap-2">
        {(
          [
            ["activos", "Residentes activos"],
            ["deben", "Deben"],
            ["bajas", "Estadías finalizadas"],
          ] as const satisfies readonly (readonly [VistaCuentas, string])[]
        ).map(([destino, etiqueta]) => (
          <Link
            key={destino}
            href={enlaceContabilidad(1, destino, busqueda)}
            aria-current={vista === destino ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-md border px-4 text-base font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:ring-offset-2",
              vista === destino
                ? "border-ocre-400 bg-ocre-300 text-casona-950"
                : "border-piedra-200 bg-white text-piedra-700 hover:bg-piedra-50 hover:text-piedra-900",
            )}
          >
            {etiqueta}
          </Link>
        ))}
      </nav>

      {vista === "deben" && total > 0 && (
        <p role="status" className="text-base text-piedra-700">
          {total === 1
            ? "Una cuenta tiene cuotas vencidas sin pagar."
            : `${total} cuentas tienen cuotas vencidas sin pagar.`}{" "}
          Están ordenadas de la que más debe a la que menos, con el teléfono de quien
          paga.
        </p>
      )}

      <Card className="p-4 sm:p-5">
        <form
          action="/contabilidad"
          role="search"
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          {vista !== "activos" && <input type="hidden" name="estado" value={vista} />}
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
                href={enlaceContabilidad(1, vista)}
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
        ) : vista === "deben" ? (
          <EstadoVacio icono={CircleCheck} titulo="Nadie tiene cuotas vencidas sin pagar">
            Cuando una cuota pase su vencimiento sin pagarse completa, la cuenta aparece
            acá.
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
                <FilaCuenta
                  cuenta={cuenta}
                  cobro={cobros[cuenta.id]}
                  sinCuotaDelMes={sinCrear.has(cuenta.id)}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}
      <PaginacionListado
        pagina={pagina}
        total={total}
        etiqueta="cuentas"
        anterior={enlaceContabilidad(pagina - 1, vista, busqueda)}
        siguiente={enlaceContabilidad(pagina + 1, vista, busqueda)}
      />
    </div>
  );
}

function FilaCuenta({
  cuenta,
  cobro,
  sinCuotaDelMes,
}: {
  cuenta: Cuenta;
  cobro: Cobro | undefined;
  sinCuotaDelMes: boolean;
}): React.ReactElement {
  const nombre = `${cuenta.residents.last_name}, ${cuenta.residents.first_name}`;
  const debeVencido = cobro !== undefined && Object.keys(cobro.vencido).length > 0;
  const debePorVencer = cobro !== undefined && Object.keys(cobro.porVencer).length > 0;
  const telefono = cobro?.contacto ? enlaceTelefono(cobro.contacto.telefono) : null;
  return (
    <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 items-start gap-3.5">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-casona-100 text-base font-bold text-casona-900"
          aria-hidden="true"
        >
          {cuenta.residents.last_name.slice(0, 1)}
          {cuenta.residents.first_name.slice(0, 1)}
        </div>
        <div className="min-w-0 space-y-1">
          <Link
            href={`/contabilidad/${cuenta.id}`}
            className="block break-words rounded-sm text-lg font-bold text-piedra-900 hover:text-casona-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700"
          >
            {nombre}
          </Link>
          <p className="text-base tabular-nums text-piedra-600">
            DNI {cuenta.residents.dni} · Ingreso {formatearFechaPago(cuenta.admitted_at)}
            {cuenta.discharged_at &&
              ` · Baja ${formatearFechaPago(cuenta.discharged_at)}`}
          </p>
          {cobro && (
            <p
              className={cn(
                "text-base font-semibold tabular-nums",
                debeVencido ? "text-oxido-800" : "text-casona-800",
              )}
            >
              {debeVencido
                ? `Debe ${formatearMontos(cobro.vencido)} vencido`
                : debePorVencer
                  ? "Al día"
                  : "Al día, sin saldo pendiente"}
              {debePorVencer && (
                <span className="font-normal text-piedra-700">
                  {" "}
                  · {formatearMontos(cobro.porVencer)} por vencer
                </span>
              )}
            </p>
          )}
          {cobro?.contacto && (
            <p className="text-base text-piedra-700">
              {cobro.contacto.responsable ? "Paga" : "Familiar"}: {cobro.contacto.nombre}{" "}
              ({cobro.contacto.relacion})
              {telefono && (
                <>
                  {" · "}
                  <a
                    href={telefono}
                    className={cn(
                      CLASES_ENLACE,
                      "inline-flex min-h-11 items-center gap-1 tabular-nums",
                    )}
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {cobro.contacto.telefono}
                  </a>
                </>
              )}
            </p>
          )}
          {cobro && !cobro.contacto && (
            <p className="text-base text-piedra-600">
              No tiene familiares cargados para llamar.
            </p>
          )}
          {sinCuotaDelMes && (
            <Badge className="mt-1 border-ocre-400 bg-ocre-100 text-ocre-950">
              <CircleAlert className="h-4 w-4" aria-hidden="true" />
              Falta la cuota de este mes
            </Badge>
          )}
        </div>
      </div>
      <Link
        href={`/contabilidad/${cuenta.id}`}
        aria-label={`Ver la cuenta de ${nombre}`}
        className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-md border border-piedra-300 bg-white px-4 text-base font-semibold text-casona-800 transition-colors duration-150 hover:border-piedra-400 hover:bg-piedra-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700 sm:w-auto"
      >
        Ver cuenta
        <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </Link>
    </div>
  );
}
