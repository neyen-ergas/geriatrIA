import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, Inbox, Receipt, UserPlus } from "lucide-react";
import { SoloGestion } from "@/components/permisos";
import { requerirSesion } from "@/lib/auth";
import { obtenerInicio, type BloqueInicio } from "@/lib/inicio-datos";
import { listarCuotasSinCrear, type CuotaSinCrear } from "@/lib/cuotas-sin-crear";
import { generarCuotasPendientes } from "@/lib/cuotas-automaticas";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { formatearFechaPago } from "@/lib/pagos";
import { cn } from "@/lib/utils";
import { Aviso, CLASES_ENLACE, clasesBoton } from "@/components/ui";
import { Baldosa } from "@/components/baldosa";
import { PrimerosPasos } from "@/components/primeros-pasos";
import { RecorridoBienvenida } from "@/components/recorrido-bienvenida";
import type { Estado } from "@/lib/admision";

export const metadata: Metadata = { title: "Inicio · geriatrIA" };

function fechaEnEspanol(fechaIso: string): string {
  try {
    const [y, m, d] = fechaIso.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const formateada = new Intl.DateTimeFormat("es-AR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(date);
    return formateada.charAt(0).toUpperCase() + formateada.slice(1);
  } catch {
    return formatearFechaPago(fechaIso);
  }
}

type Tono = "pendiente" | "critico" | "agenda" | "neutro";

const TONOS: Record<string, Tono> = {
  "Consultas sin llamar": "pendiente",
  "Visitas de hoy": "agenda",
  "Visitas de mañana": "agenda",
  "Cuotas vencidas": "critico",
};

/** Las filas que son familias en el circuito de admisión muestran su baldosa. */
const ESTADO_FILAS: Record<string, Estado> = {
  "Consultas sin llamar": "nuevo",
  "Visitas de hoy": "visita_agendada",
  "Visitas de mañana": "visita_agendada",
};

const COLOR_CANTIDAD: Record<Tono, string> = {
  pendiente: "text-ocre-800",
  critico: "text-oxido-700",
  agenda: "text-casona-700",
  neutro: "text-piedra-800",
};

/** Una baldosa del piso de Inicio: un grupo de pendientes con su cantidad. */
function ResumenBloque({ bloque }: { bloque: BloqueInicio }): React.ReactElement {
  const resumen = bloque.resumen;
  const elementos = resumen?.elementos.slice(0, 3) ?? [];
  const tono = TONOS[bloque.titulo] ?? "neutro";
  const estado = ESTADO_FILAS[bloque.titulo];
  const vacio = resumen?.total === 0;

  return (
    <section
      className="flex min-w-0 flex-col bg-white p-4 sm:p-5"
      aria-labelledby={idBloque(bloque)}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3
            id={idBloque(bloque)}
            className="text-lg font-bold break-words text-piedra-950"
          >
            {bloque.titulo}
          </h3>
          <p className="mt-0.5 text-base text-piedra-600">{bloque.descripcion}</p>
        </div>
        {resumen && (
          <span
            className={cn(
              "shrink-0 text-4xl leading-none font-bold tabular-nums",
              vacio ? "text-piedra-500" : COLOR_CANTIDAD[tono],
            )}
          >
            {resumen.total}
          </span>
        )}
      </div>

      {!resumen ? (
        <Aviso tono="error" titulo="No pudimos cargar este grupo" className="mt-4">
          Abrí la sección para volver a consultar.
        </Aviso>
      ) : vacio ? (
        <p className="mt-4 text-base text-piedra-600">Nada pendiente por ahora.</p>
      ) : (
        <ul className="mt-4 divide-y divide-piedra-200 border-y border-piedra-200">
          {elementos.map(item => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="group -mx-2 flex min-h-12 items-center gap-3 rounded-sm px-2 py-2 hover:bg-piedra-50 focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:outline-none"
              >
                {estado && <Baldosa estado={estado} titulo={false} />}
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-semibold break-words text-piedra-950 group-hover:text-casona-800 group-hover:underline">
                    {item.titulo}
                  </span>
                  <span className="text-base break-words text-piedra-600 tabular-nums">
                    {item.detalle}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-4">
        {resumen && resumen.total > elementos.length && elementos.length > 0 ? (
          <p className="text-base text-piedra-600 tabular-nums">
            Mostrando {elementos.length} de {resumen.total}
          </p>
        ) : (
          <span />
        )}
        <Link
          href={bloque.href}
          className={cn(
            CLASES_ENLACE,
            "-mr-2 ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-base hover:bg-casona-50",
          )}
          aria-label={`Ver ${bloque.titulo}`}
        >
          Abrir
          <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

function idBloque(bloque: BloqueInicio): string {
  return `bloque-${bloque.href.replace(/[^a-z]/gi, "-")}-${bloque.titulo.length}`;
}

/**
 * La única próxima decisión del día, en el orden en que la resuelve el equipo:
 * primero quien espera un llamado, después quien viene hoy, después la deuda.
 */
function proximoPaso(bloques: BloqueInicio[]): {
  texto: string;
  detalle: string;
  href: string;
  tono: Tono;
  accion: string;
  estado?: Estado;
} | null {
  const buscar = (titulo: string) =>
    bloques.find(b => b.titulo === titulo)?.resumen?.elementos[0];
  const llamar = buscar("Consultas sin llamar");
  if (llamar)
    return {
      texto: `Llamar a ${llamar.titulo}`,
      detalle: `Es la consulta que más tiempo lleva esperando · ${llamar.detalle}`,
      href: llamar.href,
      tono: "pendiente",
      accion: "Abrir consulta",
      estado: "nuevo",
    };
  const visita = buscar("Visitas de hoy");
  if (visita)
    return {
      texto: `Recibir a ${visita.titulo}`,
      detalle: `Visita de hoy · ${visita.detalle}`,
      href: visita.href,
      tono: "agenda",
      accion: "Abrir consulta",
      estado: "visita_agendada",
    };
  const cuota = buscar("Cuotas vencidas");
  if (cuota)
    return {
      texto: `Revisar la cuota de ${cuota.titulo}`,
      detalle: cuota.detalle,
      href: cuota.href,
      tono: "critico",
      accion: "Abrir cuota",
    };
  return null;
}

export default async function InicioPage({
  searchParams,
}: {
  searchParams: Promise<{ bienvenida?: string }>;
}): Promise<React.ReactElement> {
  const rol = await requerirSesion("operational.read");
  await generarCuotasPendientes(rol);
  const recienInvitada = (await searchParams).bienvenida === "1";
  const hoy = hoyEnArgentina();
  const bloques = await obtenerInicio(hoy);
  let cuotasSinCrear: CuotaSinCrear[] | null = null;
  try {
    cuotasSinCrear = await listarCuotasSinCrear(hoy.slice(0, 7));
  } catch {
    // Un problema de lectura no debe convertirse en un "todo al día" engañoso.
  }
  const mesActual = new Intl.DateTimeFormat("es-AR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${hoy.slice(0, 7)}-01T12:00:00Z`));

  const paso = proximoPaso(bloques);
  const cargoTodo = bloques.every(b => b.resumen);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-4xl leading-none font-bold break-words text-piedra-950 sm:text-5xl">
          Hoy, {fechaEnEspanol(hoy).replace(/^./, letra => letra.toLowerCase())}
        </h1>
      </header>

      <RecorridoBienvenida abrir={recienInvitada} />
      <PrimerosPasos />

      {paso ? (
        <Link
          href={paso.href}
          aria-label={`Próximo paso: ${paso.texto}. ${paso.accion}`}
          className="group grid gap-4 rounded-md bg-casona-900 p-4 text-white focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:ring-offset-2 focus-visible:ring-offset-piedra-100 focus-visible:outline-none sm:grid-cols-[1fr_auto] sm:items-center sm:p-6"
        >
          <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
            {paso.estado && (
              <Baldosa
                estado={paso.estado}
                className="h-12 w-12 sm:h-14 sm:w-14"
                titulo={false}
              />
            )}
            <div className="min-w-0">
              <p className="text-2xl leading-tight font-bold break-words sm:text-3xl">
                {paso.texto}
              </p>
              <p className="mt-1.5 text-base leading-relaxed break-words text-casona-100">
                {paso.detalle}
              </p>
            </div>
          </div>
          <span className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-ocre-300 px-5 text-base font-bold text-casona-950 group-hover:bg-ocre-200 sm:w-auto">
            {paso.accion}
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </span>
        </Link>
      ) : (
        cargoTodo && (
          <div role="status" className="rounded-md bg-casona-900 p-4 text-white sm:p-6">
            <p className="text-2xl font-bold">Todo al día</p>
            <p className="mt-1 text-base text-casona-100">
              No hay llamados, visitas de hoy ni cuotas vencidas pendientes.
            </p>
          </div>
        )
      )}

      {cuotasSinCrear === null ? (
        <Aviso tono="pendiente" titulo="No pudimos verificar las cuotas de este mes">
          No pudimos verificar si faltan cuotas por crear este mes. Revisá cada cuenta en
          Pagos.
        </Aviso>
      ) : cuotasSinCrear.length > 0 ? (
        <section
          aria-label="Cuotas sin crear"
          className="rounded-md border border-ocre-400 bg-ocre-100 p-4 sm:p-5"
        >
          <h2 className="text-lg font-bold break-words text-ocre-950 tabular-nums">
            {cuotasSinCrear.length}{" "}
            {cuotasSinCrear.length === 1 ? "cuota sin crear" : "cuotas sin crear"} en{" "}
            {mesActual}
          </h2>
          <p className="mt-1 text-base text-ocre-900">
            Las cuotas se crean solas cada mes. Si falta una, suele ser porque se anuló:
            creá la nueva desde la cuenta.
          </p>
          <ul className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {cuotasSinCrear.slice(0, 5).map(cuota => (
              <li key={cuota.admissionId}>
                <Link
                  href={`/contabilidad/${cuota.admissionId}`}
                  className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md border border-ocre-400 bg-white px-3.5 py-2 text-base font-semibold text-ocre-950 hover:bg-ocre-50 focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:outline-none sm:inline-flex sm:w-auto"
                >
                  <span className="min-w-0 break-words">
                    Revisar cuenta de {cuota.nombre}
                  </span>
                  <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          {cuotasSinCrear.length > 5 && (
            <p className="mt-3 text-base text-ocre-900">
              Hay más cuentas por revisar en Pagos.
            </p>
          )}
        </section>
      ) : null}

      <section aria-labelledby="resumen-titulo">
        <h2 id="resumen-titulo" className="mb-3 text-xl font-bold text-piedra-950">
          Resumen del día
        </h2>
        <div className="grid gap-px overflow-hidden rounded-md border border-piedra-200 bg-piedra-200 md:grid-cols-2 xl:grid-cols-3">
          {bloques.map(bloque => (
            <ResumenBloque key={bloque.titulo} bloque={bloque} />
          ))}
          <section
            className="flex min-w-0 flex-col bg-piedra-50 p-4 sm:p-5"
            aria-labelledby="accesos-titulo"
          >
            <h3 id="accesos-titulo" className="text-lg font-bold text-piedra-950">
              Accesos rápidos
            </h3>
            <nav aria-labelledby="accesos-titulo" className="mt-4 grid gap-2">
              <SoloGestion>
                <AccesoRapido href="/admision/nueva" icono={Inbox}>
                  Registrar consulta
                </AccesoRapido>
              </SoloGestion>
              <AccesoRapido href="/admision/agenda" icono={CalendarDays}>
                Ver agenda
              </AccesoRapido>
              <SoloGestion>
                <AccesoRapido href="/residentes/nuevo" icono={UserPlus}>
                  Registrar ingreso
                </AccesoRapido>
              </SoloGestion>
              <AccesoRapido
                href="/contabilidad/vencimientos?alcance=todas"
                icono={Receipt}
              >
                Ver cuotas vencidas
              </AccesoRapido>
            </nav>
          </section>
        </div>
      </section>

      <p className="text-sm text-piedra-600">
        Las cuotas vencidas incluyen solo cuotas ya creadas. Los datos se actualizan al
        volver a abrir esta página.
      </p>
    </div>
  );
}

function AccesoRapido({
  href,
  icono: Icono,
  children,
}: {
  href: string;
  icono: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <Link
      href={href}
      className={clasesBoton("outline", "md", "justify-start py-2 text-left")}
    >
      <Icono className="h-5 w-5 shrink-0 text-piedra-600" aria-hidden="true" />
      <span className="min-w-0 break-words">{children}</span>
    </Link>
  );
}
