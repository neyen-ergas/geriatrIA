import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CLASES_ENLACE } from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  camposRegistro,
  type RegistroResidente,
  type SeccionRegistro,
  valoresRegistro,
} from "@/lib/registros-residente";
import { formatearFechaPago } from "@/lib/pagos";

export function DetalleRegistro({
  seccion,
  registro,
}: {
  seccion: SeccionRegistro;
  registro: RegistroResidente;
}): React.ReactElement {
  const valores = valoresRegistro(registro);
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {camposRegistro(seccion).map(campo => {
        const valor = valores[campo.nombre];
        return (
          <div key={campo.nombre} className="min-w-0">
            <dt className="text-base text-piedra-600">{campo.etiqueta}</dt>
            <dd className="mt-0.5 whitespace-pre-wrap break-words text-base font-semibold text-piedra-950">
              {campo.tipo === "estadia" ? (
                <Link
                  className={cn(
                    CLASES_ENLACE,
                    "inline-flex min-h-11 items-center gap-1.5",
                  )}
                  href={`/contabilidad/${valor}`}
                >
                  Ver cuenta de la estadía asociada
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : !valor ? (
                <span className="font-normal text-piedra-600">Sin registrar</span>
              ) : (
                campo.opciones?.[valor] ||
                (campo.tipo === "date" ? formatearFechaPago(valor) : valor)
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
