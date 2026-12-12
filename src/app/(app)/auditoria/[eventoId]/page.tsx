import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Clock, User } from "lucide-react";
import { Aviso, Badge, Card, EnlaceVolver, clasesBoton } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { obtenerEventoAuditoria } from "@/lib/auditoria-datos";
import {
  enlaceAuditoria,
  esTablaAuditoria,
  etiquetaAccionAuditoria,
  etiquetaTablaAuditoria,
  formatearMomentoAuditoria,
  regresoAuditoria,
} from "@/lib/auditoria";
import { CambiosAuditoria } from "../cambios-auditoria";

export const metadata = { title: "Detalle de auditoría · geriatrIA" };

export default async function EventoAuditoriaPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventoId: string }>;
  searchParams: Promise<{ volver?: string | string[] }>;
}): Promise<React.ReactElement> {
  await requerirSesion("administration");
  const evento = await obtenerEventoAuditoria((await params).eventoId);
  if (!evento) notFound();
  const volver = regresoAuditoria((await searchParams).volver);
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <EnlaceVolver href={volver}>Volver al historial</EnlaceVolver>
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="border-casona-200 bg-casona-50 text-casona-800">
            {etiquetaTablaAuditoria(evento.table_name)}
          </Badge>
          <Badge className="border-piedra-300 bg-piedra-100 text-piedra-700">
            {etiquetaAccionAuditoria(evento.action)}
          </Badge>
        </div>
        <h1 className="text-3xl font-bold break-words text-piedra-950">
          {evento.record_label || "Registro sin referencia de nombre"}
        </h1>
      </div>

      <Card className="p-5">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-piedra-100 text-piedra-600"
              aria-hidden="true"
            >
              <Clock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <dt className="text-sm font-semibold text-piedra-700">
                Fecha y hora de Argentina
              </dt>
              <dd className="mt-0.5 text-base font-semibold text-piedra-900 tabular-nums">
                <time dateTime={evento.occurred_at}>
                  {formatearMomentoAuditoria(evento.occurred_at)}
                </time>
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-piedra-100 text-piedra-600"
              aria-hidden="true"
            >
              <User className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <dt className="text-sm font-semibold text-piedra-700">Autor</dt>
              <dd className="mt-0.5 text-base font-semibold break-words text-piedra-900">
                {evento.actor_label ||
                  (evento.actor_id ? "Cuenta histórica" : "Sin usuario identificado")}
              </dd>
            </div>
          </div>
        </dl>
      </Card>

      {evento.origin === "historical" && (
        <Aviso tono="info" titulo="Historial previo">
          Se muestra solo lo que estaba registrado. «No registrado» indica un dato
          desconocido, mientras que «Vacío» indica un valor vacío confirmado. Las
          referencias de nombre y correo se incorporaron al importar el historial.
        </Aviso>
      )}

      <CambiosAuditoria evento={evento} />

      <nav
        aria-label="Enlaces relacionados de auditoría"
        className="flex flex-col gap-2 border-t border-piedra-200 pt-4 sm:flex-row sm:flex-wrap sm:items-center"
      >
        {esTablaAuditoria(evento.table_name) && (
          <Link
            href={enlaceAuditoria({
              tabla: evento.table_name,
              registro: evento.record_id,
            })}
            className={clasesBoton("outline", "md", "w-full py-2 sm:w-auto")}
          >
            Todos los cambios de este registro
            <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
          </Link>
        )}
        <Link
          href={enlaceAuditoria({ autor: evento.actor_id || "sin-usuario" })}
          className={clasesBoton("outline", "md", "w-full py-2 sm:w-auto")}
        >
          Más eventos de este autor
          <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
        </Link>
      </nav>
    </div>
  );
}
