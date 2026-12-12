import { randomUUID } from "node:crypto";
import { EncabezadoPagina } from "@/components/ui";
import { notFound } from "next/navigation";
import { requerirSesion } from "@/lib/auth";
import { obtenerFormularioFamiliar } from "@/lib/familiares-datos";
import { obtenerEstadiaDeRegistro } from "@/lib/registros-residente-datos";
import {
  CONFIG_REGISTRO,
  esSeccionRegistro,
  rutaRegistros,
} from "@/lib/registros-residente";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { formatearFechaPago } from "@/lib/pagos";
import { FormularioRegistro } from "../formulario-registro";

export const metadata = { title: "Nuevo registro · geriatrIA" };
export default async function NuevoRegistroPage({
  params,
  searchParams,
}: {
  params: Promise<{ residentId: string; seccion: string }>;
  searchParams: Promise<{ ingreso?: string }>;
}): Promise<React.ReactElement> {
  await requerirSesion("operational.write");
  const { residentId, seccion } = await params;
  if (!esSeccionRegistro(seccion)) notFound();
  const persona = await obtenerFormularioFamiliar(residentId);
  if (!persona) notFound();
  const ingreso =
    seccion === "pertenencias"
      ? await obtenerEstadiaDeRegistro(residentId, (await searchParams).ingreso ?? "")
      : null;
  if (seccion === "pertenencias" && !ingreso) notFound();
  const config = CONFIG_REGISTRO[seccion],
    hoy = hoyEnArgentina();
  return (
    <div className="mx-auto max-w-2xl">
      <EncabezadoPagina
        volver={{ href: rutaRegistros(residentId, seccion), texto: "Volver al listado" }}
        titulo={`Agregar ${config.singular}`}
        bajada={
          <>
            <span className="block break-words font-semibold text-piedra-900">
              {persona.residente.first_name} {persona.residente.last_name}
            </span>
            <span className="block">{config.descripcion}</span>
            {ingreso && (
              <span className="mt-1 block tabular-nums">
                Estadía iniciada el {formatearFechaPago(ingreso.admitted_at)}.
              </span>
            )}
          </>
        }
      />
      <FormularioRegistro
        residenteId={residentId}
        seccion={seccion}
        registroId={randomUUID()}
        version={null}
        iniciales={{
          starts_on: hoy,
          received_on: hoy,
          quantity: "1",
          admission_id: ingreso?.id ?? "",
        }}
      />
    </div>
  );
}
