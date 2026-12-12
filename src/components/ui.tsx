// Primitivas de UI estilo shadcn/ui. Mismos patrones: Tailwind + cn().
import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, CircleAlert, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type VarianteBoton = "primary" | "secondary" | "danger" | "ghost" | "outline";
type TamanoBoton = "sm" | "md" | "lg";

const VARIANTES_BOTON: Record<VarianteBoton, string> = {
  primary:
    "border border-casona-800 bg-casona-700 text-white hover:bg-casona-800 active:bg-casona-900",
  secondary:
    "border border-piedra-300 bg-piedra-100 text-piedra-900 hover:bg-piedra-200 active:bg-piedra-300",
  danger:
    "border border-oxido-800 bg-oxido-700 text-white hover:bg-oxido-800 active:bg-oxido-900",
  outline:
    "border border-piedra-300 bg-white text-piedra-900 hover:border-piedra-400 hover:bg-piedra-50 active:bg-piedra-100",
  ghost:
    "border border-transparent text-piedra-700 hover:bg-piedra-200/70 hover:text-piedra-950",
};

const TAMANOS_BOTON: Record<TamanoBoton, string> = {
  sm: "min-h-10 px-3 text-[0.9375rem]",
  md: "min-h-11 px-4 text-base",
  lg: "min-h-12 px-5 text-base",
};

/**
 * Clases de un botón, para usar también en enlaces que se ven como botones
 * (`<Link className={clasesBoton("outline")}>`), así todo control mide lo mismo.
 */
export function clasesBoton(
  variant: VarianteBoton = "primary",
  size: TamanoBoton = "md",
  className?: string,
): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-md text-center font-semibold transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white",
    VARIANTES_BOTON[variant],
    TAMANOS_BOTON[size],
    className,
  );
}

/**
 * Los botones miden al menos 44px de alto en `md`: parte del equipo es mayor y
 * usa el sistema en el celular. El verde de la casona queda reservado para la
 * acción principal de cada pantalla.
 */
export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: VarianteBoton;
  size?: TamanoBoton;
}) {
  return <button className={clasesBoton(variant, size, className)} {...props} />;
}

/** Un enlace con forma de botón, para pasar a otra pantalla. */
export function BotonEnlace({
  className,
  variant = "primary",
  size = "md",
  ...props
}: React.ComponentProps<typeof Link> & {
  variant?: VarianteBoton;
  size?: TamanoBoton;
}) {
  return <Link className={clasesBoton(variant, size, className)} {...props} />;
}

/** Enlace de texto: verde casona, subrayado y con un área táctil cómoda. */
export const CLASES_ENLACE =
  "font-semibold text-casona-800 underline decoration-casona-800/40 underline-offset-[0.2em] hover:text-casona-900 hover:decoration-casona-900 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700";

/** Vuelta a la pantalla anterior, siempre igual y con 44px de alto. */
export function EnlaceVolver({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "-ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-base font-semibold text-casona-800 hover:bg-casona-50 hover:text-casona-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700",
        className,
      )}
    >
      <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
      {children}
    </Link>
  );
}

/**
 * Encabezado de cada pantalla: título, una bajada corta y, a la derecha (abajo
 * en el celular), la acción principal.
 */
export function EncabezadoPagina({
  titulo,
  bajada,
  volver,
  acciones,
  className,
}: {
  titulo: React.ReactNode;
  bajada?: React.ReactNode;
  volver?: { href: string; texto: string };
  acciones?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("space-y-3", className)}>
      {volver && <EnlaceVolver href={volver.href}>{volver.texto}</EnlaceVolver>}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-bold text-piedra-950">{titulo}</h1>
          {bajada && (
            <p className="mt-2 max-w-[70ch] text-base leading-relaxed text-piedra-700">
              {bajada}
            </p>
          )}
        </div>
        {acciones && (
          <div className="flex flex-wrap gap-2 sm:shrink-0 sm:justify-end [&>*]:grow sm:[&>*]:grow-0">
            {acciones}
          </div>
        )}
      </div>
    </header>
  );
}

const TONOS_AVISO = {
  exito: {
    caja: "border-casona-200 bg-casona-50",
    icono: "bg-casona-100 text-casona-700",
    titulo: "text-casona-900",
    texto: "text-casona-800",
    Icono: CheckCircle2,
  },
  error: {
    caja: "border-oxido-200 bg-oxido-50",
    icono: "bg-oxido-100 text-oxido-700",
    titulo: "text-oxido-900",
    texto: "text-oxido-800",
    Icono: TriangleAlert,
  },
  pendiente: {
    caja: "border-ocre-400 bg-ocre-100",
    icono: "bg-ocre-200 text-ocre-900",
    titulo: "text-ocre-950",
    texto: "text-ocre-950",
    Icono: CircleAlert,
  },
  info: {
    caja: "border-cobalto-200 bg-cobalto-50",
    icono: "bg-cobalto-100 text-cobalto-800",
    titulo: "text-cobalto-900",
    texto: "text-cobalto-800",
    Icono: Info,
  },
} as const;

export type TonoAviso = keyof typeof TONOS_AVISO;

/**
 * Aviso dentro de una pantalla: resultado de una acción, error de carga, algo
 * pendiente o un dato a tener en cuenta. Texto a 16px, ícono y color juntos,
 * para que el estado no dependa solo del color.
 */
export function Aviso({
  tono,
  titulo,
  children,
  accion,
  icono,
  className,
  role,
  ...props
}: Omit<React.HTMLAttributes<HTMLDivElement>, "title"> & {
  tono: TonoAviso;
  titulo: React.ReactNode;
  children?: React.ReactNode;
  accion?: React.ReactNode;
  icono?: React.ComponentType<{ className?: string }>;
}) {
  const estilo = TONOS_AVISO[tono];
  const Icono = icono ?? estilo.Icono;
  return (
    <div
      {...props}
      role={role ?? (tono === "error" ? "alert" : "status")}
      className={cn(
        "flex items-start gap-3.5 rounded-md border p-4 sm:p-5",
        estilo.caja,
        className,
      )}
    >
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-md",
          estilo.icono,
        )}
        aria-hidden="true"
      >
        <Icono className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn("text-base font-bold", estilo.titulo)}>{titulo}</p>
        {children && (
          <div className={cn("mt-1 text-base leading-relaxed", estilo.texto)}>
            {children}
          </div>
        )}
        {accion ? (
          <div className="mt-3 flex flex-wrap gap-2 empty:hidden">{accion}</div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Lo que se ve cuando una lista todavía no tiene nada: qué falta, por qué, y el
 * botón para dar el primer paso.
 */
export function EstadoVacio({
  icono: Icono,
  titulo,
  children,
  accion,
  className,
}: {
  icono: React.ComponentType<{ className?: string }>;
  titulo: React.ReactNode;
  children?: React.ReactNode;
  accion?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        "flex min-h-56 flex-col items-center justify-center px-6 py-10 text-center",
        className,
      )}
    >
      <div
        className="flex h-14 w-14 items-center justify-center rounded-md bg-piedra-100 text-piedra-600"
        aria-hidden="true"
      >
        <Icono className="h-7 w-7" />
      </div>
      <h2 className="mt-4 text-lg font-bold text-piedra-900">{titulo}</h2>
      {children && (
        <div className="mt-1.5 max-w-md text-base leading-relaxed text-piedra-700">
          {children}
        </div>
      )}
      {accion ? (
        <div className="mt-5 flex flex-wrap justify-center gap-2 empty:hidden [&>*]:mt-0">
          {accion}
        </div>
      ) : null}
    </Card>
  );
}

/** Una baldosa: superficie blanca con junta fina, sin sombra flotante. */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-md border border-piedra-200 bg-white", className)}
      {...props}
    />
  );
}

const CAMPO =
  "w-full rounded-md border border-piedra-500 bg-white px-3.5 text-base text-piedra-950 placeholder:text-piedra-500 outline-none transition-colors duration-150 hover:border-piedra-700 focus-visible:border-casona-700 focus-visible:ring-2 focus-visible:ring-casona-600/40 focus-visible:outline-none aria-invalid:border-oxido-600 disabled:pointer-events-none disabled:bg-piedra-100 disabled:text-piedra-500";

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(CAMPO, "min-h-11", className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea className={cn(CAMPO, "min-h-28 resize-y py-2.5", className)} {...props} />
  );
}

export function Select({
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(CAMPO, "min-h-11", className)} {...props} />;
}

/** Etiquetas en minúscula de oración: se leen más rápido que las versalitas. */
export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-1.5 block text-base font-semibold text-piedra-800", className)}
      {...props}
    />
  );
}

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-sm font-semibold",
        className,
      )}
      {...props}
    />
  );
}

function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

export function Avatar({
  nombre,
  colorClass = "bg-piedra-700",
  className,
}: {
  nombre: string;
  colorClass?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-sm font-bold text-white",
        colorClass,
        className,
      )}
    >
      {iniciales(nombre)}
    </div>
  );
}

export function StatCard({
  icon: Icon,
  iconClass = "bg-piedra-100 text-piedra-700",
  label,
  value,
  valueClass = "text-piedra-950",
  hint,
  hintClass = "text-piedra-600",
}: {
  icon: React.ComponentType<{ className?: string }>;
  iconClass?: string;
  label: string;
  value: React.ReactNode;
  valueClass?: string;
  hint?: React.ReactNode;
  hintClass?: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2.5">
        <div
          aria-hidden="true"
          className={cn("flex h-8 w-8 items-center justify-center rounded-sm", iconClass)}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="text-base font-semibold text-piedra-700">{label}</div>
      </div>
      <div className={cn("mt-3 text-3xl font-bold tabular-nums", valueClass)}>
        {value}
      </div>
      {hint && <div className={cn("mt-1 text-base", hintClass)}>{hint}</div>}
    </Card>
  );
}
