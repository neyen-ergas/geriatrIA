import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Inbox, SearchX } from "lucide-react";
import {
  BotonEnlace,
  Button,
  CLASES_ENLACE,
  EncabezadoPagina,
  EstadoVacio,
  Input,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import { requerirSesion } from "@/lib/auth";
import { listarTablero, TARJETAS_POR_COLUMNA } from "@/lib/admision-datos";
import { busquedaConsultas } from "@/lib/busqueda-consultas";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { SoloGestion } from "@/components/permisos";
import { TableroAdmision } from "./tablero";

export const metadata: Metadata = {
  title: "Admisión · geriatrIA",
};

export default async function AdmisionPage({
  searchParams,
}: {
  searchParams: Promise<{ buscar?: string | string[] }>;
}) {
  // El layout ya verifica la sesión; acá se repite a propósito antes de leer.
  await requerirSesion("operational.read");

  const { buscar } = await searchParams;
  const busqueda = busquedaConsultas(buscar);
  const columnas = await listarTablero(busqueda);
  const total = Object.values(columnas).reduce(
    (suma, columna) => suma + columna.total,
    0,
  );

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Admisión"
        bajada="Cada tarjeta es una familia que consultó. Usá los botones de la tarjeta para pasarla a la etapa siguiente; en la computadora también podés arrastrarla."
        acciones={
          <>
            <SoloGestion>
              <BotonEnlace href="/admision/nueva">Registrar consulta</BotonEnlace>
            </SoloGestion>
            <BotonEnlace href="/admision/agenda" variant="outline">
              Ver agenda semanal
            </BotonEnlace>
          </>
        }
      />

      <form
        action="/admision"
        role="search"
        className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
      >
        <label className="block w-full text-base font-semibold text-piedra-800 sm:w-80">
          Buscar por nombre o teléfono
          <Input
            key={busqueda}
            name="buscar"
            type="search"
            maxLength={80}
            defaultValue={busqueda}
            className="mt-1.5"
          />
        </label>
        <Button type="submit" variant="outline" className="w-full sm:w-auto">
          Buscar
        </Button>
        {busqueda && (
          <Link
            href="/admision"
            className={cn(CLASES_ENLACE, "inline-flex min-h-11 items-center self-start")}
          >
            Limpiar búsqueda
          </Link>
        )}
      </form>

      {busqueda && total > 0 && (
        <p role="status" className="text-base text-piedra-600">
          Resultados para «{busqueda}».
        </p>
      )}

      {total === 0 ? (
        busqueda ? (
          <EstadoVacio
            icono={SearchX}
            titulo="No hay consultas que coincidan con la búsqueda."
            accion={
              <BotonEnlace href="/admision" variant="outline">
                Limpiar búsqueda
              </BotonEnlace>
            }
          >
            Revisá cómo está escrito el nombre o probá con el teléfono.
          </EstadoVacio>
        ) : (
          <EstadoVacio
            icono={Inbox}
            titulo="Todavía no entró ninguna consulta"
            accion={
              <SoloGestion>
                <BotonEnlace href="/admision/nueva">
                  Registrar la primera consulta
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </BotonEnlace>
              </SoloGestion>
            }
          >
            Cuando una familia llame o escriba, registrala acá para hacerle el
            seguimiento.
          </EstadoVacio>
        )
      ) : (
        <TableroAdmision
          columnas={columnas}
          porColumna={TARJETAS_POR_COLUMNA}
          hoy={hoyEnArgentina()}
        />
      )}
    </div>
  );
}
