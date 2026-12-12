import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Inbox, Phone, SearchX } from "lucide-react";
import { Baldosa } from "@/components/baldosa";
import {
  Badge,
  BotonEnlace,
  Button,
  CLASES_ENLACE,
  clasesBoton,
  EncabezadoPagina,
  EstadoVacio,
  Input,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import { requerirSesion } from "@/lib/auth";
import {
  COLORES_ESTADO,
  ESTADOS,
  ETIQUETAS_ESTADO,
  esEstado,
  type Consulta,
  type Estado,
} from "@/lib/admision";
import { contarPorEstado, listarConsultas } from "@/lib/admision-datos";
import { paginaAdmision } from "@/lib/paginacion-admision";
import { busquedaConsultas } from "@/lib/busqueda-consultas";
import { enlaceAdmision } from "@/lib/paginacion-admision";
import { Paginacion } from "./paginacion";
import { SoloGestion } from "@/components/permisos";

export const metadata: Metadata = {
  title: "Admisión · geriatrIA",
};

const fechaRecibida = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "America/Argentina/Buenos_Aires",
});

function ConsultaFila({ consulta }: { consulta: Consulta }): React.ReactElement {
  const pendiente = consulta.estado === "nuevo";
  return (
    <li className="grid grid-cols-[auto_1fr] gap-x-4 bg-white p-4 sm:px-5">
      <Baldosa estado={consulta.estado} className="mt-0.5 h-9 w-9" titulo={false} />
      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <Link
            href={`/admision/${consulta.id}`}
            className="min-w-0 break-words rounded-sm text-lg font-bold text-piedra-950 hover:text-casona-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700"
          >
            {consulta.nombre}
          </Link>
          <Badge className={COLORES_ESTADO[consulta.estado]}>
            {ETIQUETAS_ESTADO[consulta.estado]}
          </Badge>
        </div>
        <p className="mt-0.5 text-base text-piedra-600">
          Recibida el {fechaRecibida.format(new Date(consulta.creado_en))}
          {consulta.origen === "telefono"
            ? " · Llamada"
            : consulta.origen === "presencial"
              ? " · Presencial"
              : " · Web"}
        </p>
        {consulta.mensaje && (
          <p className="mt-2 line-clamp-2 max-w-[70ch] text-base text-piedra-800">
            {consulta.mensaje}
          </p>
        )}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <a
            href={`tel:${consulta.telefono.replace(/[^+\d]/g, "")}`}
            className={clasesBoton(
              pendiente ? "primary" : "outline",
              "md",
              "w-full sm:w-auto",
            )}
          >
            <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">Llamar al {consulta.telefono}</span>
          </a>
          <Link
            href={`/admision/${consulta.id}`}
            className={cn(
              CLASES_ENLACE,
              "inline-flex min-h-11 items-center gap-1.5 self-start rounded-md px-2 sm:self-auto",
            )}
          >
            Abrir consulta
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </li>
  );
}

export default async function AdmisionPage({
  searchParams,
}: {
  searchParams: Promise<{
    estado?: string | string[];
    pagina?: string | string[];
    buscar?: string | string[];
  }>;
}) {
  // El cliente admin saltea RLS, así que la sesión es lo único que separa estos
  // datos de cualquiera. El layout ya la verifica; acá se repite a propósito.
  await requerirSesion("operational.read");

  const { estado: estadoParam, pagina: paginaParam, buscar } = await searchParams;
  const busqueda = busquedaConsultas(buscar);
  const filtro: Estado | undefined = esEstado(estadoParam) ? estadoParam : undefined;

  const conteo = await contarPorEstado(busqueda);
  const totalConsultas = Object.values(conteo).reduce(
    (suma, cantidad) => suma + cantidad,
    0,
  );
  const total = filtro ? conteo[filtro] : totalConsultas;
  const pagina = paginaAdmision(paginaParam, total);
  const consultas = await listarConsultas(filtro, pagina, busqueda);

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Admisión"
        bajada="Elegí una consulta para registrar el llamado, la visita o el ingreso."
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

      <nav aria-label="Filtros por estado" className="flex flex-wrap gap-2">
        <FiltroLink activo={!filtro} busqueda={busqueda} cantidad={totalConsultas}>
          Todas
        </FiltroLink>
        {ESTADOS.map(estado => (
          <FiltroLink
            key={estado}
            estado={estado}
            activo={filtro === estado}
            busqueda={busqueda}
            cantidad={conteo[estado]}
          >
            {ETIQUETAS_ESTADO[estado]}
          </FiltroLink>
        ))}
      </nav>

      <form
        action="/admision"
        role="search"
        className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
      >
        {filtro && <input type="hidden" name="estado" value={filtro} />}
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
            href={enlaceAdmision(1, filtro)}
            className={cn(CLASES_ENLACE, "inline-flex min-h-11 items-center self-start")}
          >
            Limpiar búsqueda
          </Link>
        )}
      </form>

      {busqueda && (
        <p role="status" className="text-base text-piedra-600">
          Resultados para «{busqueda}». Los contadores corresponden a esta búsqueda.
        </p>
      )}
      {consultas.length > 0 && (
        <Paginacion pagina={pagina} total={total} estado={filtro} busqueda={busqueda} />
      )}

      {consultas.length === 0 ? (
        busqueda ? (
          <EstadoVacio
            icono={SearchX}
            titulo="No hay consultas que coincidan con la búsqueda."
            accion={
              <BotonEnlace href={enlaceAdmision(1, filtro)} variant="outline">
                Limpiar búsqueda
              </BotonEnlace>
            }
          >
            Revisá cómo está escrito el nombre o probá con el teléfono.
          </EstadoVacio>
        ) : filtro ? (
          <EstadoVacio
            icono={Inbox}
            titulo={`No hay consultas en «${ETIQUETAS_ESTADO[filtro]}».`}
            accion={
              <BotonEnlace href={enlaceAdmision(1)} variant="outline">
                Ver todas las consultas
              </BotonEnlace>
            }
          />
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
        <ul className="grid gap-px overflow-hidden rounded-md border border-piedra-200 bg-piedra-200">
          {consultas.map(consulta => (
            <ConsultaFila key={consulta.id} consulta={consulta} />
          ))}
        </ul>
      )}
      {consultas.length > 0 && (
        <Paginacion pagina={pagina} total={total} estado={filtro} busqueda={busqueda} />
      )}
    </div>
  );
}

function FiltroLink({
  estado,
  activo,
  children,
  busqueda,
  cantidad,
}: {
  estado?: Estado;
  activo: boolean;
  children: React.ReactNode;
  busqueda?: string;
  cantidad: number;
}) {
  return (
    <Link
      href={enlaceAdmision(1, estado, busqueda)}
      aria-current={activo ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-md border px-3.5 text-base font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:ring-offset-2",
        activo
          ? "border-ocre-400 bg-ocre-300 text-casona-950"
          : "border-piedra-200 bg-white text-piedra-700 hover:border-piedra-300 hover:bg-piedra-50 hover:text-piedra-900",
      )}
    >
      {children}
      <span
        className={cn("tabular-nums", activo ? "text-casona-900" : "text-piedra-600")}
      >
        {cantidad}
      </span>
    </Link>
  );
}
