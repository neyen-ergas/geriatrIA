import type { Metadata } from "next";
import Link from "next/link";
import { Filter } from "lucide-react";
import { Button, Card, EncabezadoPagina, Input, Label, Select } from "@/components/ui";
import { PaginacionListado } from "@/components/paginacion-listado";
import { requerirSesion } from "@/lib/auth";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { enlaceVencimientos, mesVencimientos } from "@/lib/vencimientos";
import { listarVencimientos } from "@/lib/vencimientos-datos";
import { generarCuotasPendientes } from "@/lib/cuotas-automaticas";
import { cn } from "@/lib/utils";
import { ListaVencimientos } from "./lista-vencimientos";

const CLASES_ALCANCE =
  "inline-flex min-h-11 items-center rounded-md border px-4 text-base font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:ring-offset-2";
const ALCANCE_ACTIVO = "border-ocre-400 bg-ocre-300 text-casona-950";
const ALCANCE_INACTIVO =
  "border-piedra-200 bg-white text-piedra-700 hover:bg-piedra-50 hover:text-piedra-900";

export const metadata: Metadata = { title: "Vencimientos · geriatrIA" };

export default async function VencimientosPage({
  searchParams,
}: {
  searchParams: Promise<{
    mes?: string | string[];
    estado?: string | string[];
    pagina?: string | string[];
    alcance?: string | string[];
  }>;
}): Promise<React.ReactElement> {
  const rol = await requerirSesion("operational.read");
  await generarCuotasPendientes(rol);
  const parametros = await searchParams;
  const mes = mesVencimientos(parametros.mes, hoyEnArgentina());
  const todosLosMeses = parametros.alcance === "todas";
  const vencidas = todosLosMeses || parametros.estado === "vencidas";
  const { vencimientos, total, pagina } = await listarVencimientos(
    mes,
    vencidas,
    parametros.pagina,
    todosLosMeses,
  );
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        volver={{ href: "/contabilidad", texto: "Volver a Pagos" }}
        titulo={
          todosLosMeses ? "Cuotas vencidas de todos los meses" : "Vencimientos del mes"
        }
        bajada="Cuotas creadas con saldo pendiente, incluidas las de estadías finalizadas. Se usa el vencimiento confirmado al crear cada cuota."
      />

      <nav aria-label="Alcance de vencimientos" className="flex flex-wrap gap-2">
        <Link
          href="/contabilidad/vencimientos"
          aria-current={!todosLosMeses ? "page" : undefined}
          className={cn(
            CLASES_ALCANCE,
            !todosLosMeses ? ALCANCE_ACTIVO : ALCANCE_INACTIVO,
          )}
        >
          Consultar un mes
        </Link>
        <Link
          href="/contabilidad/vencimientos?alcance=todas"
          aria-current={todosLosMeses ? "page" : undefined}
          className={cn(
            CLASES_ALCANCE,
            todosLosMeses ? ALCANCE_ACTIVO : ALCANCE_INACTIVO,
          )}
        >
          Ver todas las cuotas vencidas
        </Link>
      </nav>

      {!todosLosMeses && (
        <Card className="p-4 sm:p-5">
          <form
            action="/contabilidad/vencimientos"
            method="get"
            className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
          >
            <div className="min-w-0">
              <Label htmlFor="mes">Mes de vencimiento</Label>
              <Input
                id="mes"
                name="mes"
                type="month"
                required
                defaultValue={mes}
                key={mes}
              />
            </div>
            <div className="min-w-0">
              <Label htmlFor="estado">Mostrar</Label>
              <Select
                id="estado"
                name="estado"
                defaultValue={vencidas ? "vencidas" : "pendientes"}
                key={String(vencidas)}
              >
                <option value="pendientes">Todas con saldo</option>
                <option value="vencidas">Solo vencidas</option>
              </Select>
            </div>
            <Button type="submit" className="w-full sm:w-auto">
              <Filter className="h-5 w-5" aria-hidden="true" />
              Consultar
            </Button>
          </form>
        </Card>
      )}

      <ListaVencimientos
        vencimientos={vencimientos}
        vencidas={vencidas}
        todosLosMeses={todosLosMeses}
      />

      <PaginacionListado
        pagina={pagina}
        total={total}
        etiqueta="cuotas con saldo"
        anterior={enlaceVencimientos(mes, vencidas, pagina - 1, todosLosMeses)}
        siguiente={enlaceVencimientos(mes, vencidas, pagina + 1, todosLosMeses)}
      />

      <p className="text-sm text-piedra-600">
        {todosLosMeses
          ? "Este listado incluye vencimientos de cualquier mes, pero no períodos sin cuota creada."
          : "Este listado no incluye períodos sin cuota creada ni saldos de otros meses."}
      </p>
    </div>
  );
}
