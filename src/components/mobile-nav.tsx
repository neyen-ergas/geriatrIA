"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { esRutaActiva } from "@/components/sidebar";
import { cn } from "@/lib/utils";
import { NAV } from "@/lib/nav";
import { puedeVerSeccion, type Rol } from "@/lib/permisos";

const PRINCIPALES = new Set(["/", "/admision", "/residentes", "/contabilidad"]);

type ItemNav = (typeof NAV)[number];

/**
 * Cada destino toma el ancho que necesita su nombre (flex-auto) y reparte el
 * resto; si la pantalla es muy angosta o hay zoom, el nombre pasa a dos líneas
 * en lugar de cortarse.
 */
const estiloItem = (activo: boolean) =>
  cn(
    "flex min-h-14 w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-md px-1 py-1 text-sm leading-tight font-semibold transition-colors duration-150",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocre-300",
    activo ? "bg-ocre-300 text-casona-950" : "text-casona-50 hover:bg-casona-800",
  );

function Nombre({ children }: { children: React.ReactNode }) {
  return (
    <span className="max-w-full text-center break-words hyphens-auto">{children}</span>
  );
}

/**
 * Barra inferior para el celular: queda al alcance del pulgar y cada botón
 * lleva ícono y nombre, porque parte del equipo no reconoce los íconos solos.
 */
export function MobileNav({ rol }: { rol: Rol }) {
  const pathname = usePathname();
  const visibles = NAV.filter(item => puedeVerSeccion(rol, item.href));
  const principales = visibles.filter(item => PRINCIPALES.has(item.href));
  const adicionales = visibles.filter(item => !PRINCIPALES.has(item.href));

  return (
    <nav
      aria-label="Navegación móvil"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-casona-950 bg-casona-900 px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <ul className="flex gap-1">
        {principales.map(item => {
          const Icono = item.icon;
          const activo = esRutaActiva(pathname, item.href);
          return (
            <li key={item.href} className="flex min-w-0 flex-auto">
              <Link
                href={item.href}
                aria-current={activo ? "page" : undefined}
                className={estiloItem(activo)}
              >
                <Icono className="h-5 w-5 shrink-0" aria-hidden="true" />
                <Nombre>{item.label}</Nombre>
              </Link>
            </li>
          );
        })}
        {adicionales.length > 0 && (
          <li className="flex min-w-0 flex-auto">
            {/* Se vuelve a montar al cambiar de página, así el menú queda cerrado. */}
            <MenuMas key={pathname} pathname={pathname} items={adicionales} />
          </li>
        )}
      </ul>
    </nav>
  );
}

/**
 * El menú "Más" es un `<details>`: funciona sin JavaScript. Con JavaScript,
 * además se cierra con Escape (y devuelve el foco al botón) o al tocar afuera.
 */
function MenuMas({ pathname, items }: { pathname: string; items: ItemNav[] }) {
  const detalles = useRef<HTMLDetailsElement>(null);
  const [abierto, setAbierto] = useState(false);
  const hayActivo = items.some(item => esRutaActiva(pathname, item.href));

  const cerrar = useCallback((devolverFoco: boolean) => {
    const elemento = detalles.current;
    if (!elemento) return;
    elemento.open = false;
    if (devolverFoco) elemento.querySelector("summary")?.focus();
  }, []);

  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        cerrar(true);
      }
    };
    const alTocar = (evento: PointerEvent) => {
      if (!detalles.current?.contains(evento.target as Node)) cerrar(false);
    };
    document.addEventListener("keydown", alTeclear);
    document.addEventListener("pointerdown", alTocar);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      document.removeEventListener("pointerdown", alTocar);
    };
  }, [abierto, cerrar]);

  return (
    <details
      ref={detalles}
      onToggle={evento => setAbierto(evento.currentTarget.open)}
      className="group flex w-full min-w-0"
    >
      <summary
        aria-label="Más secciones"
        className={cn(
          estiloItem(hayActivo),
          !hayActivo && "group-open:bg-casona-800",
          "cursor-pointer list-none marker:hidden [&::-webkit-details-marker]:hidden",
        )}
      >
        <MoreHorizontal className="h-5 w-5 shrink-0" aria-hidden="true" />
        <Nombre>Más</Nombre>
      </summary>
      <div className="fixed inset-x-2 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-md border border-piedra-300 bg-white p-1.5 shadow-[0_12px_32px_-8px_oklch(0.2_0.04_165/0.35)]">
        <ul>
          {items.map(item => {
            const Icono = item.icon;
            const activo = esRutaActiva(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={activo ? "page" : undefined}
                  onClick={() => cerrar(false)}
                  className={cn(
                    "flex min-h-12 items-center gap-3 rounded-sm px-3 py-2 text-base font-semibold",
                    "focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:outline-none",
                    activo
                      ? "bg-ocre-100 text-ocre-950"
                      : "text-piedra-900 hover:bg-piedra-100",
                  )}
                >
                  <Icono
                    className="h-5 w-5 shrink-0 text-piedra-600"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 break-words">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </details>
  );
}
