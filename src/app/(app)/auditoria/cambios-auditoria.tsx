import Link from "next/link";
import { Aviso, CLASES_ENLACE, Card } from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  enlaceAuditoria,
  esIdentificadorAuditoria,
  valoresAuditoria,
  type EventoAuditoria,
} from "@/lib/auditoria";
import {
  etiquetaCampoAuditoria,
  formatearValorAuditoria,
  RELACIONES_AUDITORIA,
} from "@/lib/auditoria-campos";

export function CambiosAuditoria({
  evento,
}: {
  evento: EventoAuditoria;
}): React.ReactElement {
  const anterior = valoresAuditoria(evento.old_values);
  const nuevo = valoresAuditoria(evento.new_values);
  if (!evento.changed_fields.length)
    return (
      <Aviso tono="info" titulo="Este evento conserva su fecha y autor.">
        No se guardaron los valores anteriores y nuevos, por lo que no es posible
        reconstruirlos.
      </Aviso>
    );
  return (
    <div className="space-y-3">
      {evento.changed_fields.map(campo => (
        <Card key={campo} className="p-4 sm:p-5">
          <h2 className="text-lg font-bold break-words text-piedra-950">
            {etiquetaCampoAuditoria(campo)}
          </h2>
          <dl className="mt-3 grid gap-px overflow-hidden rounded-md border border-piedra-200 bg-piedra-200 sm:grid-cols-2">
            <div className="min-w-0 bg-piedra-50 p-3">
              <dt className="text-sm font-semibold text-piedra-700">Anterior</dt>
              <dd className="mt-1 text-base break-words whitespace-pre-wrap text-piedra-900">
                <Valor campo={campo} valor={anterior[campo]} />
              </dd>
            </div>
            <div className="min-w-0 bg-white p-3">
              <dt className="text-sm font-semibold text-piedra-700">Nuevo</dt>
              <dd className="mt-1 text-base break-words whitespace-pre-wrap text-piedra-900">
                <Valor campo={campo} valor={nuevo[campo]} />
              </dd>
            </div>
          </dl>
        </Card>
      ))}
    </div>
  );
}

function Valor({ campo, valor }: { campo: string; valor: unknown }): React.ReactNode {
  const relacion = RELACIONES_AUDITORIA[campo];
  if (relacion && typeof valor === "string" && esIdentificadorAuditoria(valor)) {
    return (
      <>
        <span className="block text-sm break-all text-piedra-600">
          Referencia: {valor}
        </span>
        <Link
          href={enlaceAuditoria({ tabla: relacion, registro: valor })}
          className={cn(CLASES_ENLACE, "inline-flex min-h-11 items-center")}
        >
          Ver historial del registro vinculado
        </Link>
      </>
    );
  }
  return formatearValorAuditoria(campo, valor);
}
