import Link from "next/link";
import { ArrowRight, History } from "lucide-react";
import { Badge, CLASES_ENLACE, Card, EstadoVacio } from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  etiquetaAccionAuditoria,
  etiquetaTablaAuditoria,
  formatearMomentoAuditoria,
  type ResumenAuditoria,
} from "@/lib/auditoria";
import { etiquetaCampoAuditoria } from "@/lib/auditoria-campos";

export function ListaAuditoria({
  eventos,
  volver,
}: {
  eventos: ResumenAuditoria[];
  volver: string;
}): React.ReactElement {
  if (!eventos.length)
    return (
      <EstadoVacio
        icono={History}
        titulo="No hay eventos para estos filtros."
        className="mt-6"
        accion={
          volver !== "/auditoria" && (
            <Link
              href="/auditoria"
              className={cn(CLASES_ENLACE, "inline-flex min-h-11 items-center text-base")}
            >
              Limpiar filtros
            </Link>
          )
        }
      />
    );
  return (
    <ol className="mt-6 space-y-3">
      {eventos.map(evento => (
        <li key={evento.id}>
          <Card className="p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-piedra-200 pb-3">
              <div className="min-w-0">
                <span className="inline-flex flex-wrap items-center gap-x-1.5 text-base font-semibold text-casona-800">
                  <span>{etiquetaTablaAuditoria(evento.table_name)}</span>
                  <span className="text-piedra-500" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-piedra-700">
                    {etiquetaAccionAuditoria(evento.action)}
                  </span>
                </span>
                <h2 className="mt-1 text-lg font-bold break-words text-piedra-950">
                  {evento.record_label || "Registro sin referencia de nombre"}
                </h2>
              </div>
              <time
                dateTime={evento.occurred_at}
                className="rounded-sm border border-piedra-200 bg-piedra-50 px-2.5 py-1 text-base text-piedra-700 tabular-nums"
              >
                {formatearMomentoAuditoria(evento.occurred_at)}
              </time>
            </div>
            <p className="mt-3 text-base break-words text-piedra-700">
              <span>Autor:</span>{" "}
              <span className="font-semibold text-piedra-800">
                {evento.actor_label ||
                  (evento.actor_id ? "Cuenta histórica" : "Sin usuario identificado")}
              </span>
            </p>
            <p className="mt-1.5 text-base break-words text-piedra-700">
              <span>Campos:</span>{" "}
              {evento.changed_fields.length
                ? evento.changed_fields.map(etiquetaCampoAuditoria).join(" · ")
                : "Evento previo sin detalle de valores"}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-piedra-200 pt-2">
              <Link
                href={`/auditoria/${evento.id}?volver=${encodeURIComponent(volver)}`}
                className={cn(
                  CLASES_ENLACE,
                  "inline-flex min-h-11 items-center gap-1.5 text-base",
                )}
              >
                Ver detalle del cambio
                <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
              </Link>
              {evento.origin === "historical" && (
                <Badge className="border-piedra-300 bg-piedra-100 text-piedra-700">
                  Historial previo
                </Badge>
              )}
            </div>
          </Card>
        </li>
      ))}
    </ol>
  );
}
