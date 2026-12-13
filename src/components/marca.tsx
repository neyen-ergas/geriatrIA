import { cn } from "@/lib/utils";

// Geometría de la marca en un lienzo de 40×40, compartida con el favicon
// (`src/app/icon.tsx`): la puerta de dos hojas de una casona, con el abanico
// arriba y la luz prendida, sobre su umbral.
export const PUERTA = "M12 32V15.5A8 8 0 0 1 28 15.5V32Z";
export const ABANICO = "M20 15.5L14.3 9.8M20 15.5L25.7 9.8M20 15.5V7";

/**
 * Marca de geriatrIA: una puerta de casona iluminada en ocre y el nombre.
 *
 * El «IA» va al 75% del cuerpo para que sus mayúsculas midan lo mismo que las
 * minúsculas de «geriatr»: en Atkinson Hyperlegible Next la altura de x es 496
 * y la de mayúscula 668 (496 / 668 ≈ 0,75). Así no queda más alto que el resto
 * de la palabra; el ocre y el peso extra lo distinguen.
 */
export function MarcaGeriatria({
  className,
  compacta = false,
}: {
  className?: string;
  /** Versión más chica, para la pastilla de la barra superior en el celular. */
  compacta?: boolean;
}): React.ReactElement {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 40 40"
        className={cn("shrink-0", compacta ? "h-7 w-7" : "h-8 w-8")}
        aria-hidden="true"
      >
        <rect
          x="0.5"
          y="0.5"
          width="39"
          height="39"
          rx="3"
          className="fill-casona-950 stroke-casona-700"
        />
        <path d={PUERTA} className="fill-ocre-300" />
        <path d={ABANICO} className="stroke-casona-950" strokeWidth="1.5" />
        <rect x="12" y="15.5" width="16" height="2" className="fill-casona-950" />
        <rect x="19.25" y="17.5" width="1.5" height="14.5" className="fill-casona-950" />
        <rect x="8" y="32" width="24" height="3" rx="0.5" className="fill-casona-300" />
      </svg>
      <span className={cn("leading-none font-bold", compacta ? "text-lg" : "text-xl")}>
        geriatr
        <span className="text-[0.75em] font-extrabold tracking-[0.04em] text-ocre-300">
          IA
        </span>
      </span>
    </span>
  );
}
