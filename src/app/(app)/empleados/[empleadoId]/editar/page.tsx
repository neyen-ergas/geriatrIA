import { notFound } from "next/navigation";
import { Aviso, BotonEnlace, EncabezadoPagina } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { obtenerEmpleado } from "@/lib/empleados-datos";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { guardarEmpleado } from "../../actions";
import { FormularioEmpleado } from "../../formulario-empleado";

export default async function EditarEmpleadoPage({
  params,
}: {
  params: Promise<{ empleadoId: string }>;
}): Promise<React.ReactElement> {
  await requerirSesion("administration");
  const empleado = await obtenerEmpleado((await params).empleadoId);
  if (!empleado) notFound();
  const volver = `/empleados/${empleado.id}`;
  if (empleado.terminated_at)
    return (
      <div className="mx-auto max-w-3xl">
        <Aviso
          tono="info"
          titulo="La ficha está dada de baja."
          accion={
            <BotonEnlace href={volver} variant="outline">
              Ver ficha
            </BotonEnlace>
          }
        />
      </div>
    );
  return (
    <div className="mx-auto max-w-3xl">
      <EncabezadoPagina
        titulo="Editar empleado"
        bajada={`${empleado.last_name}, ${empleado.first_name}`}
        volver={{ href: volver, texto: "Volver a la ficha" }}
      />
      <FormularioEmpleado
        key={empleado.updated_at}
        hoy={hoyEnArgentina()}
        volver={volver}
        action={guardarEmpleado.bind(null, empleado.id, empleado.updated_at)}
        valores={{
          first_name: empleado.first_name,
          last_name: empleado.last_name,
          dni: empleado.dni,
          job_title: empleado.job_title,
          hired_at: empleado.hired_at,
          birth_date: empleado.birth_date ?? "",
          phone: empleado.phone ?? "",
          email: empleado.email ?? "",
          notes: empleado.notes ?? "",
        }}
      />
    </div>
  );
}
