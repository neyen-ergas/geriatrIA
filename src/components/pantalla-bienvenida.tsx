import { MarcaGeriatria } from "@/components/baldosa";
import { TOTAL_PASOS_BIENVENIDA } from "@/lib/bienvenida";
import { cn } from "@/lib/utils";

/** Clases del botón grande de la bienvenida: ancho completo y fácil de tocar. */
export const BOTON_BIENVENIDA = "min-h-14 w-full text-xl";

/**
 * Marco de los pasos del alta. Pensado para alguien que nunca usó un sistema y
 * entra desde el celular: una sola cosa por pantalla, letra grande y el paso en
 * el que está siempre a la vista.
 */
export function PantallaBienvenida({
  paso,
  titulo,
  bajada,
  children,
}: {
  paso?: number;
  titulo: React.ReactNode;
  bajada?: React.ReactNode;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div className="flex min-h-dvh flex-col bg-piedra-100">
      <header className="bg-casona-900 px-5 py-4 text-white">
        <MarcaGeriatria />
      </header>
      <main className="flex flex-1 justify-center px-4 py-8 sm:py-14">
        <div className="w-full max-w-xl">
          {paso && <Progreso paso={paso} />}
          <h1 className="mt-4 text-4xl leading-tight font-bold text-piedra-950 sm:text-5xl">
            {titulo}
          </h1>
          {bajada && <div className="mt-3 text-xl text-piedra-800">{bajada}</div>}
          <div className="mt-7 rounded-md border border-piedra-200 bg-white p-5 text-lg sm:p-7">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

function Progreso({ paso }: { paso: number }): React.ReactElement {
  return (
    <div>
      <p className="text-lg font-semibold text-casona-800">
        Paso {paso} de {TOTAL_PASOS_BIENVENIDA}
      </p>
      <ol className="mt-2 flex gap-2" aria-hidden="true">
        {Array.from({ length: TOTAL_PASOS_BIENVENIDA }, (_, indice) => (
          <li
            key={indice}
            className={cn(
              "h-2.5 flex-1 rounded-full",
              indice < paso ? "bg-casona-700" : "bg-piedra-300",
            )}
          />
        ))}
      </ol>
    </div>
  );
}
