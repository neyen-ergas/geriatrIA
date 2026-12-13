import Link from "next/link";
import { notFound } from "next/navigation";
import { Archive, ClipboardList, Download, Pencil, Plus } from "lucide-react";
import {
  Aviso,
  Badge,
  BotonEnlace,
  Card,
  EncabezadoPagina,
  EstadoVacio,
  clasesBoton,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import { PaginacionListado } from "@/components/paginacion-listado";
import { requerirSesion } from "@/lib/auth";
import { tienePermiso } from "@/lib/permisos";
import { obtenerFormularioFamiliar } from "@/lib/familiares-datos";
import { listarRegistrosResidente } from "@/lib/registros-residente-datos";
import {
  CONFIG_REGISTRO,
  esSeccionRegistro,
  estadoRegistro,
  rutaRegistros,
} from "@/lib/registros-residente";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { DetalleRegistro } from "./detalle-registro";

export const metadata = { title: "Registros del residente · geriatrIA" };

export default async function RegistrosPage({
  params,
  searchParams,
}: {
  params: Promise<{ residentId: string; seccion: string }>;
  searchParams: Promise<{
    estado?: string;
    pagina?: string | string[];
    guardado?: string;
  }>;
}): Promise<React.ReactElement> {
  const rol = await requerirSesion("operational.read");
  const { residentId, seccion } = await params;
  if (!esSeccionRegistro(seccion)) notFound();
  const persona = await obtenerFormularioFamiliar(residentId);
  if (!persona) notFound();
  const parametros = await searchParams,
    archivados = parametros.estado === "archivados";
  const listado = await listarRegistrosResidente(
    residentId,
    seccion,
    archivados,
    parametros.pagina,
  );
  const config = CONFIG_REGISTRO[seccion],
    ruta = rutaRegistros(residentId, seccion);
  const gestionar = tienePermiso(rol, "operational.write"),
    hoy = hoyEnArgentina();
  const alta =
    seccion === "pertenencias"
      ? {
          href: `/residentes/ficha/${residentId}#estadias`,
          texto: "Elegir estadía para agregar",
        }
      : { href: `${ruta}/nuevo`, texto: `Agregar ${config.singular}` };
  const pagina = (numero: number) =>
    `${ruta}?estado=${archivados ? "archivados" : "actuales"}&pagina=${numero}`;
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        volver={{ href: `/residentes/ficha/${residentId}`, texto: "Volver a la ficha" }}
        titulo={config.titulo}
        bajada={
          <>
            <span className="block break-words font-semibold text-piedra-900">
              {persona.residente.first_name} {persona.residente.last_name}
            </span>
            <span className="block">{config.descripcion}</span>
          </>
        }
        acciones={
          gestionar && (
            <BotonEnlace href={alta.href}>
              <Plus className="h-5 w-5" aria-hidden="true" />
              {alta.texto}
            </BotonEnlace>
          )
        }
      />

      {parametros.guardado === "1" && <Aviso tono="exito" titulo="Cambio guardado." />}

      <nav
        aria-label="Estado de los registros"
        className="inline-flex gap-1 rounded-md border border-piedra-200 bg-white p-1 text-base font-semibold"
      >
        <Link
          href={ruta}
          aria-current={!archivados ? "page" : undefined}
          className={claseFiltro(!archivados)}
        >
          Vigentes
        </Link>
        <Link
          href={`${ruta}?estado=archivados`}
          aria-current={archivados ? "page" : undefined}
          className={claseFiltro(archivados)}
        >
          Archivados
        </Link>
      </nav>

      {!listado.registros.length ? (
        <EstadoVacio
          icono={archivados ? Archive : ClipboardList}
          titulo={
            archivados
              ? `No hay ${config.titulo.toLowerCase()} archivados para esta persona.`
              : `Todavía no hay ${config.titulo.toLowerCase()} cargados para esta persona.`
          }
          accion={
            gestionar &&
            !archivados && (
              <BotonEnlace href={alta.href} variant="outline">
                <Plus className="h-5 w-5" aria-hidden="true" />
                {alta.texto}
              </BotonEnlace>
            )
          }
        />
      ) : (
        <ul className="space-y-4">
          {listado.registros.map(registro => (
            <li key={registro.id}>
              <Card className="p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <Badge className="border-piedra-300 bg-piedra-50 text-piedra-800">
                    {estadoRegistro(registro, hoy)}
                  </Badge>
                  {registro.updated_at && (
                    <span className="text-base text-piedra-600 tabular-nums">
                      Actualizado:{" "}
                      {new Date(registro.updated_at).toLocaleDateString("es-AR", {
                        timeZone: "America/Argentina/Buenos_Aires",
                      })}
                    </span>
                  )}
                </div>

                <DetalleRegistro seccion={seccion} registro={registro} />

                {registro.archived_at && (
                  <p className="mt-4 rounded-md border border-piedra-200 bg-piedra-50 p-3 text-base text-piedra-800">
                    <span className="font-bold">Motivo del archivo:</span>{" "}
                    {registro.archived_reason}
                  </p>
                )}

                {(seccion === "documentos" || (gestionar && !registro.archived_at)) && (
                  <div className="mt-5 flex flex-col gap-2 border-t border-piedra-200 pt-4 sm:flex-row sm:flex-wrap">
                    {seccion === "documentos" &&
                      ("file_path" in registro && registro.file_path ? (
                        <Link
                          href={`${ruta}/${registro.id}/archivo`}
                          className={clasesBoton("outline")}
                        >
                          <Download className="h-5 w-5" aria-hidden="true" />
                          Descargar archivo
                        </Link>
                      ) : (
                        <p className="flex min-h-11 items-center text-base font-semibold text-ocre-900">
                          Falta adjuntar el archivo.
                          {gestionar &&
                            !registro.archived_at &&
                            " Tocá «Editar» para sumarlo."}
                        </p>
                      ))}
                    {gestionar && !registro.archived_at && (
                      <>
                        <Link
                          href={`${ruta}/${registro.id}/editar`}
                          className={clasesBoton("outline")}
                        >
                          <Pencil className="h-5 w-5" aria-hidden="true" />
                          Editar
                        </Link>
                        <Link
                          href={`${ruta}/${registro.id}/archivar`}
                          className={clasesBoton(
                            "ghost",
                            "md",
                            "text-oxido-800 hover:bg-oxido-50 hover:text-oxido-900 focus-visible:ring-oxido-700",
                          )}
                        >
                          <Archive className="h-5 w-5" aria-hidden="true" />
                          Archivar con motivo
                        </Link>
                      </>
                    )}
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}

      <PaginacionListado
        pagina={listado.pagina}
        total={listado.total}
        etiqueta="registros"
        anterior={pagina(listado.pagina - 1)}
        siguiente={pagina(listado.pagina + 1)}
      />
    </div>
  );
}

/** Filtro segmentado: el activo va en ocre, como todo "estás acá". */
function claseFiltro(activo: boolean): string {
  return cn(
    "inline-flex min-h-11 items-center rounded-md px-5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700",
    activo
      ? "bg-ocre-300 text-casona-950"
      : "text-piedra-700 hover:bg-piedra-100 hover:text-piedra-950",
  );
}
