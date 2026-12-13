import type { Metadata } from "next";
import { Pencil, UserMinus } from "lucide-react";
import { notFound } from "next/navigation";
import { BotonEnlace, Card, EncabezadoPagina } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { obtenerEmpleado } from "@/lib/empleados-datos";
import { listarAccesos } from "@/lib/accesos-datos";
import { formatearFechaPago } from "@/lib/pagos";
import { CuentaEmpleado } from "../cuenta-empleado";
import { borrarEmpleado } from "../actions";
import { BorrarParaSiempre } from "@/components/borrar-para-siempre";

export const metadata: Metadata = { title: "Ficha de empleado · geriatrIA" };
export default async function EmpleadoPage({
  params,
}: {
  params: Promise<{ empleadoId: string }>;
}): Promise<React.ReactElement> {
  await requerirSesion("administration");
  const empleado = await obtenerEmpleado((await params).empleadoId);
  if (!empleado) notFound();
  const cuentas = await listarAccesos();
  const campos = [
    ["DNI", empleado.dni],
    ["Puesto", empleado.job_title],
    ["Fecha de alta", formatearFechaPago(empleado.hired_at)],
    [
      "Nacimiento",
      empleado.birth_date ? formatearFechaPago(empleado.birth_date) : "Sin informar",
    ],
    ["Teléfono", empleado.phone || "Sin informar"],
    ["Correo", empleado.email || "Sin informar"],
    ["Observaciones", empleado.notes || "Sin observaciones"],
    ...(empleado.terminated_at
      ? [
          ["Fecha de baja", formatearFechaPago(empleado.terminated_at)],
          ["Motivo", empleado.termination_reason ?? ""],
        ]
      : []),
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <EncabezadoPagina
        volver={{
          href: empleado.terminated_at ? "/empleados?estado=bajas" : "/empleados",
          texto: "Volver a Empleados",
        }}
        titulo={`${empleado.last_name}, ${empleado.first_name}`}
        bajada={empleado.terminated_at ? "Baja · Ficha de consulta" : "Empleado activo"}
        acciones={
          empleado.terminated_at ? (
            <BorrarParaSiempre
              accion={borrarEmpleado.bind(null, empleado.id, empleado.updated_at)}
              pregunta={`¿Borrar la ficha de ${empleado.first_name} ${empleado.last_name} para siempre? No se puede deshacer.`}
            />
          ) : (
            <>
              <BotonEnlace href={`/empleados/${empleado.id}/editar`}>
                <Pencil className="h-5 w-5" aria-hidden="true" />
                Editar ficha
              </BotonEnlace>
              <BotonEnlace
                href={`/empleados/${empleado.id}/baja`}
                variant="outline"
                className="text-oxido-800 hover:text-oxido-900"
              >
                <UserMinus className="h-5 w-5" aria-hidden="true" />
                Dar de baja
              </BotonEnlace>
            </>
          )
        }
      />
      <Card className="p-5 sm:p-6">
        <dl className="grid gap-5 sm:grid-cols-2">
          {campos.map(([etiqueta, valor]) => (
            <div
              key={etiqueta}
              className={
                etiqueta === "Observaciones" || etiqueta === "Motivo"
                  ? "sm:col-span-2"
                  : undefined
              }
            >
              <dt className="text-base font-semibold text-piedra-700">{etiqueta}</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words text-base text-piedra-950">
                {valor}
              </dd>
            </div>
          ))}
        </dl>
      </Card>
      <CuentaEmpleado
        empleadoId={empleado.id}
        inactivo={empleado.terminated_at !== null}
        cuentas={cuentas}
      />
    </div>
  );
}
