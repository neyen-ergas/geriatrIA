import Link from "next/link";
import { notFound } from "next/navigation";
import { Aviso, BotonEnlace, CLASES_ENLACE, EncabezadoPagina } from "@/components/ui";
import { cn } from "@/lib/utils";
import { requerirSesion } from "@/lib/auth";
import {
  obtenerConsultaConversion,
  listarVinculosConsultas,
} from "@/lib/conversion-consulta-datos";
import { ESTADOS_PARA_INGRESO } from "@/lib/admision";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { obtenerResidenteParaReingreso } from "@/lib/residentes-datos";
import { FormularioPrimerIngreso } from "@/app/(app)/residentes/nuevo/formulario-primer-ingreso";
import { FormularioReingreso } from "@/app/(app)/residentes/reingreso/[residentId]/formulario-reingreso";
import { convertirPersonaNueva, convertirReingreso } from "./actions";
import { BuscarPersona } from "./buscar-persona";

export default async function IngresoConsultaPage({
  params,
  searchParams,
}: {
  params: Promise<{ consultaId: string }>;
  searchParams: Promise<{ residente?: string }>;
}): Promise<React.ReactElement> {
  await requerirSesion("operational.write");
  const { consultaId } = await params;
  const consulta = await obtenerConsultaConversion(consultaId);
  if (!consulta) notFound();
  const vinculo = (await listarVinculosConsultas([consultaId]))[consultaId];
  if (vinculo)
    return (
      <div className="mx-auto max-w-4xl">
        <EncabezadoPagina
          titulo="Esta consulta ya tiene un ingreso registrado"
          volver={{ href: "/admision", texto: "Volver a Admisión" }}
          acciones={
            <BotonEnlace href={`/contabilidad/${vinculo}`}>
              Ver cuenta de la estadía
            </BotonEnlace>
          }
        />
      </div>
    );
  if (!(ESTADOS_PARA_INGRESO as readonly string[]).includes(consulta.estado))
    return (
      <div className="mx-auto max-w-4xl">
        <EncabezadoPagina
          titulo="La consulta no está disponible para registrar un ingreso"
          bajada="El ingreso se registra cuando ya se habló con la familia. Pasá la consulta a Contactada y volvé a intentarlo."
          volver={{ href: "/admision", texto: "Volver a Admisión" }}
          acciones={
            <BotonEnlace href={`/admision/${consultaId}`} variant="outline">
              Abrir la consulta
            </BotonEnlace>
          }
        />
      </div>
    );
  const { residente: residentId } = await searchParams;
  if (residentId && !/^[0-9a-f-]{36}$/i.test(residentId)) notFound();
  const existente = residentId ? await obtenerResidenteParaReingreso(residentId) : null;
  const hoy = hoyEnArgentina();
  return (
    <div className="mx-auto max-w-4xl">
      <EncabezadoPagina
        titulo="Registrar ingreso desde consulta"
        volver={{ href: "/admision", texto: "Volver a Admisión" }}
        bajada={
          <>
            Consulta de <span className="font-semibold">{consulta.nombre}</span> ·{" "}
            <span className="tabular-nums">{consulta.telefono}</span>
          </>
        }
      />
      <Aviso
        tono="info"
        titulo="Al confirmar, el ingreso quedará vinculado a esta consulta."
        className="mt-5"
      />
      <BuscarPersona consultaId={consultaId} />
      {residentId ? (
        existente ? (
          <>
            <h2 className="mt-8 break-words text-xl font-bold text-piedra-950">
              Reingreso: {existente.resident.first_name} {existente.resident.last_name}
            </h2>
            <FormularioReingreso
              hoy={hoy}
              ultimaBaja={existente.lastAdmission.dischargedAt}
              formAction={convertirReingreso.bind(
                null,
                consultaId,
                consulta.actualizado_en,
                residentId,
              )}
              valoresIniciales={{
                monthly_fee: String(existente.lastAdmission.monthlyFee),
                due_day: String(existente.lastAdmission.dueDay),
                room: existente.lastAdmission.room ?? "",
              }}
            />
          </>
        ) : (
          <Aviso
            tono="pendiente"
            titulo="No se puede registrar un reingreso para esta persona."
            className="mt-6"
            accion={
              <BotonEnlace href="/residentes" variant="outline">
                Revisar Residentes
              </BotonEnlace>
            }
          >
            La persona tiene un ingreso activo o no hay una baja anterior disponible.
          </Aviso>
        )
      ) : (
        <>
          <h2 className="mt-8 text-xl font-bold text-piedra-950">Persona nueva</h2>
          <p className="mt-1 max-w-[70ch] text-base text-piedra-700">
            Revisá el nombre y apellido del contacto sugerido. Los datos del residente se
            completan por separado.
          </p>
          <FormularioPrimerIngreso
            hoy={hoy}
            formAction={convertirPersonaNueva.bind(
              null,
              consultaId,
              consulta.actualizado_en,
            )}
            valoresIniciales={{
              contact_first_name: consulta.nombre,
              contact_phone: consulta.telefono,
            }}
          />
        </>
      )}
      {residentId && (
        <Link
          href={`/admision/${consultaId}/ingreso`}
          className={cn(CLASES_ENLACE, "mt-5 inline-flex min-h-11 items-center")}
        >
          Registrar otra persona nueva
        </Link>
      )}
    </div>
  );
}
