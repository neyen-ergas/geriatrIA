import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { clasesBoton } from "@/components/ui";

/** Botón para el siguiente paso cuando una lista todavía no tiene nada. */
export function AccionVacio({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={clasesBoton("primary", "md", "mt-4 max-w-full py-2")}>
      <span className="min-w-0 break-words">{children}</span>
      <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
    </Link>
  );
}
