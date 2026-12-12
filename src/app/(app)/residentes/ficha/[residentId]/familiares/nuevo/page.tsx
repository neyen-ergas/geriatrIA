import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { EncabezadoPagina } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { obtenerFormularioFamiliar } from "@/lib/familiares-datos";
import { FormularioFamiliar } from "../formulario-familiar";

export const metadata = { title: "Agregar contacto · geriatrIA" };

export default async function NuevoFamiliarPage({
  params,
}: {
  params: Promise<{ residentId: string }>;
}): Promise<React.ReactElement> {
  await requerirSesion("operational.write");
  const { residentId } = await params;
  const datos = await obtenerFormularioFamiliar(residentId);
  if (!datos) notFound();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <EncabezadoPagina
        volver={{
          href: `/residentes/ficha/${residentId}#familiares`,
          texto: "Volver a la ficha",
        }}
        titulo="Agregar contacto"
        bajada={
          <>
            Familiar o persona de referencia de {datos.residente.first_name}{" "}
            {datos.residente.last_name}. Se conserva entre sus estadías.
          </>
        }
      />
      <FormularioFamiliar
        residenteId={residentId}
        contactoId={randomUUID()}
        contacto={null}
      />
    </div>
  );
}
