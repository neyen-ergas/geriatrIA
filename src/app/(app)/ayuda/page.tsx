import type { Metadata } from "next";
import { MostrarPrimerosPasos } from "@/components/primeros-pasos";
import { requerirSesion } from "@/lib/auth";
import { GLOSARIO, PREGUNTAS } from "@/lib/ayuda";

export const metadata: Metadata = { title: "Ayuda · geriatrIA" };

export default async function AyudaPage(): Promise<React.ReactElement> {
  await requerirSesion();
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-piedra-950">Ayuda</h1>
        <p className="mt-2 max-w-2xl text-base text-piedra-700">
          Qué significa cada palabra del sistema y respuestas a las dudas más comunes.
        </p>
      </header>

      <section aria-labelledby="preguntas-titulo">
        <h2 id="preguntas-titulo" className="mb-3 text-xl font-bold text-piedra-950">
          Preguntas frecuentes
        </h2>
        <div className="divide-y divide-piedra-200 rounded-md border border-piedra-200 bg-white">
          {PREGUNTAS.map(({ pregunta, respuesta }) => (
            <details key={pregunta} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center px-4 text-base font-semibold text-piedra-950 marker:hidden hover:bg-piedra-50">
                <span
                  className="mr-3 text-casona-700 group-open:rotate-90"
                  aria-hidden="true"
                >
                  ›
                </span>
                {pregunta}
              </summary>
              <p className="px-4 pb-4 pl-10 text-base text-piedra-700">{respuesta}</p>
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
              <dd className="mt-1 text-base text-piedra-700">{significado}</dd>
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
