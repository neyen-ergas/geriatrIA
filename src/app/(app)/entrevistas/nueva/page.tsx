import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import { EncabezadoPagina } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import {
  listarConsultasParaEntrevista,
  listarEntrevistadores,
} from "@/lib/entrevistas-datos";
import { FormularioEntrevista } from "../formulario-entrevista";

export const metadata: Metadata = {
  title: "Nueva entrevista de admisión · geriatrIA",
};

interface NuevaEntrevistaPageProps {
  searchParams: Promise<{
    consulta_id?: string | string[];
  }>;
}

export default async function NuevaEntrevistaPage({
  searchParams,
}: NuevaEntrevistaPageProps): Promise<React.ReactElement> {
  await requerirSesion("administration");
  const params = await searchParams;

  const preselectedConsultaId =
    typeof params.consulta_id === "string" ? params.consulta_id : undefined;

  const [consultas, entrevistadores] = await Promise.all([
    listarConsultasParaEntrevista(),
    listarEntrevistadores(),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <EncabezadoPagina
        volver={{ href: "/entrevistas", texto: "Volver a entrevistas" }}
        titulo="Nueva entrevista de admisión"
        bajada="Evaluación interdisciplinaria inicial, autonomía, cognición y dictamen de aptitud residencial."
      />

      <FormularioEntrevista
        idSolicitud={randomUUID()}
        consultas={consultas}
        entrevistadores={entrevistadores}
        preselectedConsultaId={preselectedConsultaId}
      />
    </div>
  );
}
