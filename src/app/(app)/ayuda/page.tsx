import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { MostrarPrimerosPasos } from "@/components/primeros-pasos";
import { EncabezadoPagina } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { GLOSARIO, PREGUNTAS } from "@/lib/ayuda";

export const metadata: Metadata = { title: "Ayuda · geriatrIA" };

export default async function AyudaPage(): Promise<React.ReactElement> {
  await requerirSesion();
  return (
    <div className="space-y-8">
      <EncabezadoPagina
        titulo="Ayuda"
        bajada="Qué significa cada palabra del sistema y respuestas a las dudas más comunes."
      />

      <section aria-labelledby="preguntas-titulo">
        <h2 id="preguntas-titulo" className="mb-3 text-xl font-bold text-piedra-950">
          Preguntas frecuentes
        </h2>
        <div className="divide-y divide-piedra-200 rounded-md border border-piedra-200 bg-white">
          {PREGUNTAS.map(({ pregunta, respuesta }) => (
            <details key={pregunta} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 text-base font-semibold text-piedra-950 marker:hidden hover:bg-piedra-50 focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:outline-none focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
                <ChevronRight
                  className="h-5 w-5 shrink-0 text-casona-700 transition-transform duration-150 group-open:rotate-90 motion-reduce:transition-none"
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">{pregunta}</span>
              </summary>
              <p className="max-w-[70ch] px-4 pb-4 pl-12 text-base leading-relaxed text-piedra-700">
                {respuesta}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="glosario-titulo">
        <h2 id="glosario-titulo" className="mb-3 text-xl font-bold text-piedra-950">
          Palabras del sistema
        </h2>
        <dl className="grid gap-px overflow-hidden rounded-md border border-piedra-200 bg-piedra-200 sm:grid-cols-2">
          {GLOSARIO.map(({ palabra, significado }) => (
            <div key={palabra} className="bg-white p-4">
              <dt className="text-base font-bold text-piedra-950">{palabra}</dt>
              <dd className="mt-1 text-base leading-relaxed text-piedra-700">
                {significado}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="guia-titulo">
        <h2 id="guia-titulo" className="mb-3 text-xl font-bold text-piedra-950">
          Guía de primeros pasos
        </h2>
        <p className="mb-3 text-base text-piedra-700">
          Si la ocultaste y querés verla de nuevo en Inicio:
        </p>
        <MostrarPrimerosPasos />
      </section>
    </div>
  );
}
