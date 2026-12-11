import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** Botón para el siguiente paso cuando una lista todavía no tiene nada. */
export function AccionVacio({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md border border-casona-800 bg-casona-700 px-4 text-base font-semibold text-white hover:bg-casona-800"
    >
      {children}
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}
