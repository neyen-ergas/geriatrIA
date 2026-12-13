import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SoloGestion } from "@/components/permisos";
import { Plus, Receipt } from "lucide-react";
import {
  Aviso,
  Badge,
  BotonEnlace,
  Card,
  EnlaceVolver,
  EstadoVacio,
} from "@/components/ui";
import { PaginacionListado } from "@/components/paginacion-listado";
import { requerirSesion } from "@/lib/auth";
import { listarCuotas, obtenerCuenta } from "@/lib/pagos-datos";
import { generarCuotasPendientes } from "@/lib/cuotas-automaticas";
import { enlaceContabilidad, formatearFechaPago } from "@/lib/pagos";
import { TablaCuotas } from "./tabla-cuotas";
import { CuotaMensual } from "./cuota-mensual";

export const metadata: Metadata = { title: "Cuenta corriente · geriatrIA" };

export default async function CuentaPage({
  params,
  searchParams,
}: {
  params: Promise<{ admissionId: string }>;
  searchParams: Promise<{ pagina?: string | string[]; cuota?: string; pago?: string }>;
}): Promise<React.ReactElement> {
  const rol = await requerirSesion("operational.read");
  await generarCuotasPendientes(rol);
  const { admissionId } = await params;
  const cuenta = await obtenerCuenta(admissionId);
  if (!cuenta) notFound();
  const parametros = await searchParams;
  const { cuotas, pagina, total } = await listarCuotas(admissionId, parametros.pagina);
  const ruta = `/contabilidad/${cuenta.id}`;
  return (
    <div className="space-y-6">
      <EnlaceVolver href={enlaceContabilidad(1, cuenta.discharged_at !== null)}>
        Volver a Pagos
      </EnlaceVolver>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-casona-100 text-lg font-bold text-casona-900"
              aria-hidden="true"
            >
              {cuenta.residents.first_name[0]}
              {cuenta.residents.last_name[0]}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-semibold text-casona-800">
                  Cuenta corriente
                </span>
                <Badge
                  className={
                    cuenta.discharged_at
                      ? "border-piedra-200 bg-piedra-100 text-piedra-700"
                      : "border-casona-200 bg-casona-50 text-casona-800"
                  }
                >
                  {cuenta.discharged_at
                    ? `Baja ${formatearFechaPago(cuenta.discharged_at)}`
                    : "Estadía activa"}
                </Badge>
              </div>
              <h1 className="mt-1 break-words text-3xl font-bold text-piedra-950">
                {cuenta.residents.last_name}, {cuenta.residents.first_name}
              </h1>
              <p className="mt-1.5 text-base tabular-nums text-piedra-700">
                <span className="font-semibold">DNI {cuenta.residents.dni}</span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span>Ingreso {formatearFechaPago(cuenta.admitted_at)}</span>
              </p>
            </div>
          </div>

          <SoloGestion>
            <BotonEnlace
              href={`${ruta}/nueva-cuota`}
              variant="outline"
              className="w-full sm:w-auto"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              Cuota a mano
            </BotonEnlace>
          </SoloGestion>
        </div>
        <CuotaMensual cuenta={cuenta} />
      </Card>

      {(parametros.cuota === "1" || parametros.pago === "1") && (
        <Aviso
          tono="exito"
          titulo={parametros.pago === "1" ? "Pago registrado" : "Cuota creada"}
        >
          {parametros.pago === "1" ? "El saldo está actualizado." : undefined}
        </Aviso>
      )}

      {cuotas.length === 0 ? (
        <EstadoVacio
          icono={Receipt}
          titulo="Todavía no hay cuotas registradas"
          accion={
            <SoloGestion>
              <BotonEnlace href={`${ruta}/nueva-cuota`} variant="outline">
                <Plus className="h-5 w-5" aria-hidden="true" />
                Crear una cuota a mano
              </BotonEnlace>
            </SoloGestion>
          }
        >
          Esta cuenta mostrará las cuotas y los pagos correspondientes a esta estadía.
        </EstadoVacio>
      ) : (
        <TablaCuotas cuotas={cuotas} admissionId={admissionId} />
      )}
      <PaginacionListado
        pagina={pagina}
        total={total}
        etiqueta="cuotas"
        anterior={pagina > 2 ? `${ruta}?pagina=${pagina - 1}` : ruta}
        siguiente={`${ruta}?pagina=${pagina + 1}`}
      />
    </div>
  );
}
