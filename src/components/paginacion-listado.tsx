import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { REGISTROS_POR_PAGINA } from "@/lib/paginacion";
import { clasesBoton } from "@/components/ui";

export function PaginacionListado({
  pagina,
  total,
  anterior,
  siguiente,
  etiqueta,
}: {
  pagina: number;
  total: number;
  anterior: string;
  siguiente: string;
  etiqueta: string;
}): React.ReactElement {
  const ultima = Math.max(1, Math.ceil(total / REGISTROS_POR_PAGINA));
  if (ultima === 1) return <></>;
  const clase = clasesBoton("outline", "md", "flex-1 sm:flex-none");
  const deshabilitado = clasesBoton(
    "outline",
    "md",
    "flex-1 cursor-not-allowed border-piedra-200 bg-piedra-50 text-piedra-500 hover:border-piedra-200 hover:bg-piedra-50 aria-disabled:opacity-100 sm:flex-none",
  );
  return (
    <nav
      aria-label={`Páginas de ${etiqueta}`}
      className="mt-6 flex flex-col gap-3 border-t border-piedra-200 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
    >
      <p className="text-base text-piedra-700">
        <span className="font-semibold text-piedra-900 tabular-nums">{total}</span>{" "}
        {etiqueta} · Página{" "}
        <span className="font-semibold text-piedra-900 tabular-nums">{pagina}</span> de{" "}
        <span className="font-semibold text-piedra-900 tabular-nums">{ultima}</span>
      </p>
      <div className="flex items-center gap-2">
        {pagina > 1 ? (
          <Link href={anterior} className={clase}>
            <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
            Anterior
          </Link>
        ) : (
          <span aria-disabled="true" className={deshabilitado}>
            <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
            Anterior
          </span>
        )}
        {pagina < ultima ? (
          <Link href={siguiente} className={clase}>
            Siguiente
            <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
          </Link>
        ) : (
          <span aria-disabled="true" className={deshabilitado}>
            Siguiente
            <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  );
}
