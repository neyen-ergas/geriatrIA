import { notFound } from "next/navigation";
import { Aviso, Card, EncabezadoPagina } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { obtenerFormularioFamiliar } from "@/lib/familiares-datos";
import { obtenerRegistroResidente } from "@/lib/registros-residente-datos";
import {
  CONFIG_REGISTRO,
  esSeccionRegistro,
  rutaRegistros,
} from "@/lib/registros-residente";
import { FormularioRegistro } from "../../formulario-registro";
import { DetalleRegistro } from "../../detalle-registro";

export const metadata = { title: "Archivar registro · geriatrIA" };
export default async function ArchivarRegistroPage({
  params,
}: {
  params: Promise<{ residentId: string; seccion: string; registroId: string }>;
}): Promise<React.ReactElement> {
  await requerirSesion("operational.write");
  const { residentId, seccion, registroId } = await params;
  if (!esSeccionRegistro(seccion)) notFound();
  const [registro, persona] = await Promise.all([
    obtenerRegistroResidente(residentId, seccion, registroId),
    obtenerFormularioFamiliar(residentId),
  ]);
  if (!registro || !persona) notFound();
  return (
    <div className="mx-auto max-w-2xl">
      <EncabezadoPagina
        volver={{ href: rutaRegistros(residentId, seccion), texto: "Volver al listado" }}
        titulo={`Archivar ${CONFIG_REGISTRO[seccion].singular}`}
        bajada={
          <>
            <span className="block break-words font-semibold text-piedra-900">
              {persona.residente.first_name} {persona.residente.last_name}
            </span>
            <span className="block">
              El registro se conservará en Archivados, con el motivo, y quedará solo de
              consulta.
            </span>
          </>
        }
      />
      <Card className="mt-6 p-5 sm:p-6">
        <DetalleRegistro seccion={seccion} registro={registro} />
      </Card>
      {registro.archived_at ? (
        <Aviso tono="info" titulo="Este registro ya está archivado." className="mt-6" />
      ) : (
        <FormularioRegistro
          residenteId={residentId}
          seccion={seccion}
          registroId={registroId}
          version={registro.updated_at}
          iniciales={{}}
          archivar
        />
      )}
    </div>
  );
}
