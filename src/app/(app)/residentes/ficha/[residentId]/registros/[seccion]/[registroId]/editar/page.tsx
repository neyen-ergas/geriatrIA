import { Aviso, EncabezadoPagina } from "@/components/ui";
import { notFound } from "next/navigation";
import { requerirSesion } from "@/lib/auth";
import { obtenerFormularioFamiliar } from "@/lib/familiares-datos";
import { obtenerRegistroResidente } from "@/lib/registros-residente-datos";
import {
  CONFIG_REGISTRO,
  esSeccionRegistro,
  rutaRegistros,
  valoresRegistro,
} from "@/lib/registros-residente";
import { FormularioRegistro } from "../../formulario-registro";

export const metadata = { title: "Editar registro · geriatrIA" };
export default async function EditarRegistroPage({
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
        titulo={`Editar ${CONFIG_REGISTRO[seccion].singular}`}
        bajada={
          <>
            <span className="block break-words font-semibold text-piedra-900">
              {persona.residente.first_name} {persona.residente.last_name}
            </span>
            <span className="block">{CONFIG_REGISTRO[seccion].descripcion}</span>
          </>
        }
      />
      {registro.archived_at ? (
        <Aviso
          tono="info"
          titulo="Este registro está archivado y es solo de consulta."
          className="mt-6"
        />
      ) : (
        <FormularioRegistro
          residenteId={residentId}
          seccion={seccion}
          registroId={registroId}
          version={registro.updated_at}
          iniciales={valoresRegistro(registro)}
        />
      )}
      {seccion === "documentos" && (
        <p className="mt-4 text-base text-piedra-700">
          El archivo original se conserva. Para incorporar otra imagen, agregá un nuevo
          documento.
        </p>
      )}
    </div>
  );
}
