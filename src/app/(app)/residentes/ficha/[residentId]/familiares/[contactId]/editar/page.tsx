import { notFound } from "next/navigation";
import { EncabezadoPagina } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { obtenerFormularioFamiliar } from "@/lib/familiares-datos";
import { FormularioFamiliar } from "../../formulario-familiar";

export const metadata = { title: "Editar contacto · geriatrIA" };

export default async function EditarFamiliarPage({
  params,
}: {
  params: Promise<{ residentId: string; contactId: string }>;
}): Promise<React.ReactElement> {
  await requerirSesion("operational.write");
  const { residentId, contactId } = await params;
  const datos = await obtenerFormularioFamiliar(residentId, contactId);
  if (!datos?.contacto) notFound();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <EncabezadoPagina
        volver={{
          href: `/residentes/ficha/${residentId}#familiares`,
          texto: "Volver a la ficha",
        }}
        titulo="Editar contacto"
        bajada={
          <>
            Contacto de {datos.residente.first_name} {datos.residente.last_name}. Los
            cambios actualizan sus datos actuales y quedan en Auditoría.
          </>
        }
      />
      <FormularioFamiliar
        residenteId={residentId}
        contactoId={contactId}
        contacto={datos.contacto}
      />
    </div>
  );
}
