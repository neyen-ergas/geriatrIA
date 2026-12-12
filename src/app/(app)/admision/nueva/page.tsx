import type { Metadata } from "next";
import { EncabezadoPagina } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { FormularioConsultaManual } from "./formulario-consulta-manual";

export const metadata: Metadata = { title: "Registrar consulta · geriatrIA" };

export default async function NuevaConsultaPage(): Promise<React.ReactElement> {
  await requerirSesion("operational.write");
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <EncabezadoPagina
        titulo="Registrar consulta"
        volver={{ href: "/admision", texto: "Volver a Admisión" }}
        bajada="Anotá una llamada o visita espontánea. Después podrás llamar, agendar una visita o programar una entrevista desde su ficha."
      />
      <FormularioConsultaManual />
    </div>
  );
}
