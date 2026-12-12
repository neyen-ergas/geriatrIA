import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge, EncabezadoPagina } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import {
  COLORES_CONCLUSION,
  COLORES_ESTADO_ENTREVISTA,
  ETIQUETAS_CONCLUSION,
  ETIQUETAS_ESTADO_ENTREVISTA,
  type EstadoEntrevista,
  type ConclusionEntrevista,
} from "@/lib/entrevistas";
import {
  listarConsultasParaEntrevista,
  listarEntrevistadores,
  obtenerEntrevistaPorId,
} from "@/lib/entrevistas-datos";
import { formatearFechaPago } from "@/lib/pagos";
import { FormularioEntrevista } from "../formulario-entrevista";
import { AccionesRapidasEntrevista } from "./acciones-rapidas";

export const metadata: Metadata = {
  title: "Detalle de entrevista · geriatrIA",
};

interface EntrevistaDetallePageProps {
  params: Promise<{
    entrevistaId: string;
  }>;
}

export default async function EntrevistaDetallePage({
  params,
}: EntrevistaDetallePageProps): Promise<React.ReactElement> {
  await requerirSesion("administration");
  const { entrevistaId } = await params;

  const [entrevista, consultas, entrevistadores] = await Promise.all([
    obtenerEntrevistaPorId(entrevistaId),
    listarConsultasParaEntrevista(),
    listarEntrevistadores(),
  ]);

  if (!entrevista) {
    notFound();
  }

  const estado = entrevista.status as EstadoEntrevista;
  const conclusion = entrevista.conclusion as ConclusionEntrevista;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <EncabezadoPagina
        volver={{ href: "/entrevistas", texto: "Volver a entrevistas" }}
        titulo={entrevista.candidate_name}
        bajada={
          <>
            Fecha de entrevista:{" "}
            <time
              dateTime={entrevista.interview_date}
              className="font-semibold text-piedra-900 tabular-nums"
            >
              {formatearFechaPago(entrevista.interview_date)}
            </time>
            {entrevista.interviewer && (
              <>
                {" · "}
                Profesional:{" "}
                <span className="font-semibold text-piedra-900">
                  {entrevista.interviewer.last_name}, {entrevista.interviewer.first_name}
                </span>
              </>
            )}
          </>
        }
        acciones={
          <AccionesRapidasEntrevista
            id={entrevista.id}
            estado={estado}
            version={entrevista.updated_at}
          />
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <Badge className={COLORES_ESTADO_ENTREVISTA[estado]?.badge || ""}>
          {ETIQUETAS_ESTADO_ENTREVISTA[estado] || estado}
        </Badge>
        <Badge className={COLORES_CONCLUSION[conclusion]?.badge || ""}>
          {ETIQUETAS_CONCLUSION[conclusion] || conclusion}
        </Badge>
      </div>

      <FormularioEntrevista
        entrevista={entrevista}
        consultas={consultas}
        entrevistadores={entrevistadores}
      />
    </div>
  );
}
