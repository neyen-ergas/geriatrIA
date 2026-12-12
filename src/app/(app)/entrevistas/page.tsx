import type { Metadata } from "next";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Filter,
  Plus,
  RotateCw,
  Search,
  SearchX,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import {
  Aviso,
  Badge,
  BotonEnlace,
  Button,
  Card,
  EncabezadoPagina,
  EstadoVacio,
  Input,
  Label,
  Select,
} from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import {
  calcularKpisEntrevistas,
  COLORES_COGNITIVA,
  COLORES_CONCLUSION,
  COLORES_ESTADO_ENTREVISTA,
  COLORES_MOVILIDAD,
  ETIQUETAS_COGNITIVA,
  ETIQUETAS_CONCLUSION,
  ETIQUETAS_ESTADO_ENTREVISTA,
  ETIQUETAS_MOVILIDAD,
  type ConclusionEntrevista,
  type Entrevista,
  type EstadoEntrevista,
  type EvaluacionCognitiva,
  type EvaluacionMovilidad,
} from "@/lib/entrevistas";
import { listarEntrevistas } from "@/lib/entrevistas-datos";
import { formatearFechaPago } from "@/lib/pagos";

export const metadata: Metadata = {
  title: "Entrevistas de admisión · geriatrIA",
};

interface EntrevistasPageProps {
  searchParams: Promise<{
    estado?: string | string[];
    conclusion?: string | string[];
    busqueda?: string | string[];
  }>;
}

export default async function EntrevistasPage({
  searchParams,
}: EntrevistasPageProps): Promise<React.ReactElement> {
  await requerirSesion("administration");
  const params = await searchParams;

  const estadoFiltro =
    typeof params.estado === "string" ? (params.estado as EstadoEntrevista) : undefined;
  const conclusionFiltro =
    typeof params.conclusion === "string"
      ? (params.conclusion as ConclusionEntrevista)
      : undefined;
  const busquedaFiltro =
    typeof params.busqueda === "string" ? params.busqueda : undefined;

  let entrevistas: Entrevista[] = [];
  let errorCarga: string | null = null;

  try {
    entrevistas = await listarEntrevistas({
      estado: estadoFiltro,
      conclusion: conclusionFiltro,
      busqueda: busquedaFiltro,
    });
  } catch {
    errorCarga =
      "No se pudieron cargar las entrevistas de admisión. Verifique la conexión a la base de datos.";
  }

  const kpis = calcularKpisEntrevistas(entrevistas);

  const hayFiltros = Boolean(estadoFiltro || conclusionFiltro || busquedaFiltro);
  const tarjetasKpi: {
    titulo: string;
    valor: number;
    detalle: string;
    Icono: React.ComponentType<{ className?: string }>;
    icono: string;
    cifra: string;
  }[] = [
    {
      titulo: "Total",
      valor: kpis.total,
      detalle: "Entrevistas",
      Icono: Users,
      icono: "bg-piedra-100 text-piedra-700",
      cifra: "text-piedra-950",
    },
    {
      titulo: "Programadas",
      valor: kpis.programadas,
      detalle: "Por realizar",
      Icono: Clock,
      icono: "bg-cobalto-50 text-cobalto-800",
      cifra: "text-cobalto-800",
    },
    {
      titulo: "Realizadas",
      valor: kpis.completadas,
      detalle: "Completadas",
      Icono: CheckCircle2,
      icono: "bg-casona-50 text-casona-700",
      cifra: "text-casona-700",
    },
    {
      titulo: "Aptas",
      valor: kpis.aptas,
      detalle: "Para ingreso",
      Icono: UserCheck,
      icono: "bg-casona-50 text-casona-700",
      cifra: "text-casona-700",
    },
    {
      titulo: "No aptas",
      valor: kpis.noAptas,
      detalle: "Excede perfil",
      Icono: UserX,
      icono: "bg-piedra-100 text-piedra-700",
      cifra: "text-piedra-900",
    },
    {
      titulo: "Pendientes",
      valor: kpis.pendientes,
      detalle: "En evaluación",
      Icono: Calendar,
      icono: "bg-ocre-100 text-ocre-800",
      cifra: "text-ocre-800",
    },
  ];

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Entrevistas de admisión"
        bajada="Evaluaciones interdisciplinarias para valorar autonomía, cognición y perfil asistencial de postulantes."
        acciones={
          <BotonEnlace href="/entrevistas/nueva">
            <Plus className="h-5 w-5" aria-hidden="true" />
            Nueva entrevista
          </BotonEnlace>
        }
      />

      {errorCarga ? (
        <Aviso
          tono="error"
          titulo={errorCarga}
          accion={
            <BotonEnlace href="/entrevistas" variant="outline">
              <RotateCw className="h-5 w-5" aria-hidden="true" />
              Reintentar carga
            </BotonEnlace>
          }
        >
          Ocurrió un error al comunicarse con el servidor.
        </Aviso>
      ) : (
        <>
          {kpis.total > 0 && (
            <section aria-label="Resumen de entrevistas">
              <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-piedra-200 bg-piedra-200 sm:grid-cols-3 xl:grid-cols-6">
                {tarjetasKpi.map(({ titulo, valor, detalle, Icono, icono, cifra }) => (
                  <li key={titulo} className="min-w-0 bg-white p-4">
                    <div className="flex items-center gap-2 text-base font-semibold text-piedra-800">
                      <span
                        aria-hidden="true"
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-sm ${icono}`}
                      >
                        <Icono className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 break-words">{titulo}</span>
                    </div>
                    <div className={`mt-3 text-3xl font-bold tabular-nums ${cifra}`}>
                      {valor}
                    </div>
                    <div className="mt-0.5 text-base text-piedra-600">{detalle}</div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Card className="p-4">
            <form
              method="get"
              role="search"
              aria-label="Buscar y filtrar entrevistas"
              className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end"
            >
              <div className="min-w-0 flex-1 lg:min-w-64">
                <Label htmlFor="entrevistas-busqueda">Buscar</Label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-piedra-600"
                    aria-hidden="true"
                  />
                  <Input
                    id="entrevistas-busqueda"
                    type="search"
                    name="busqueda"
                    defaultValue={busquedaFiltro || ""}
                    placeholder="Nombre del postulante o familiar"
                    className="pl-11"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
                <div>
                  <Label htmlFor="entrevistas-estado">Estado</Label>
                  <Select
                    id="entrevistas-estado"
                    name="estado"
                    defaultValue={estadoFiltro || "todas"}
                  >
                    <option value="todas">Todos los estados</option>
                    <option value="scheduled">Programadas</option>
                    <option value="completed">Realizadas</option>
                    <option value="cancelled">Canceladas</option>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="entrevistas-conclusion">Dictamen</Label>
                  <Select
                    id="entrevistas-conclusion"
                    name="conclusion"
                    defaultValue={conclusionFiltro || "todas"}
                  >
                    <option value="todas">Todos los dictámenes</option>
                    <option value="pendiente">Pendiente</option>
                    <option value="apto">Apto</option>
                    <option value="apto_con_observaciones">Con observaciones</option>
                    <option value="no_apto">No apto</option>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant="outline" className="grow lg:grow-0">
                  <Filter className="h-5 w-5" aria-hidden="true" />
                  Filtrar
                </Button>
                {hayFiltros && (
                  <BotonEnlace
                    href="/entrevistas"
                    variant="ghost"
                    className="grow lg:grow-0"
                  >
                    Limpiar
                  </BotonEnlace>
                )}
              </div>
            </form>
          </Card>

          {entrevistas.length === 0 ? (
            <EstadoVacio
              icono={hayFiltros ? SearchX : Users}
              titulo="No se encontraron entrevistas"
              accion={
                hayFiltros ? (
                  <BotonEnlace href="/entrevistas" variant="outline">
                    Limpiar filtros
                  </BotonEnlace>
                ) : (
                  <BotonEnlace href="/entrevistas/nueva" variant="outline">
                    <Plus className="h-5 w-5" aria-hidden="true" />
                    Programar primera entrevista
                  </BotonEnlace>
                )
              }
            >
              {hayFiltros
                ? "No hay resultados para los filtros seleccionados."
                : "Todavía no hay entrevistas de admisión registradas."}
            </EstadoVacio>
          ) : (
            <ul className="grid grid-cols-1 gap-4">
              {entrevistas.map(ent => {
                const estado = ent.status as EstadoEntrevista;
                const conclusion = ent.conclusion as ConclusionEntrevista;
                const movilidad = ent.mobility_assessment as EvaluacionMovilidad | null;
                const cognitiva = ent.cognitive_assessment as EvaluacionCognitiva | null;

                return (
                  <li key={ent.id}>
                    <Card className="p-4 sm:p-5">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="min-w-0 space-y-2.5">
                          <div>
                            <h2 className="break-words text-lg font-bold text-piedra-900">
                              <Link
                                href={`/entrevistas/${ent.id}`}
                                className="rounded-sm hover:text-casona-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700"
                              >
                                {ent.candidate_name}
                              </Link>
                            </h2>
                            {ent.candidate_dni && (
                              <p className="text-base text-piedra-700 tabular-nums">
                                DNI {ent.candidate_dni}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              className={COLORES_ESTADO_ENTREVISTA[estado]?.badge || ""}
                            >
                              {ETIQUETAS_ESTADO_ENTREVISTA[estado] || estado}
                            </Badge>
                            <Badge
                              className={COLORES_CONCLUSION[conclusion]?.badge || ""}
                            >
                              {ETIQUETAS_CONCLUSION[conclusion] || conclusion}
                            </Badge>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-sm">
                            {movilidad ? (
                              <span
                                className={`inline-flex items-center rounded-sm border px-2 py-0.5 font-semibold ${COLORES_MOVILIDAD[movilidad]}`}
                              >
                                Movilidad: {ETIQUETAS_MOVILIDAD[movilidad]}
                              </span>
                            ) : (
                              <span className="text-base text-piedra-600">
                                Movilidad no evaluada
                              </span>
                            )}

                            {cognitiva ? (
                              <span
                                className={`inline-flex items-center rounded-sm border px-2 py-0.5 font-semibold ${COLORES_COGNITIVA[cognitiva]}`}
                              >
                                Cognición: {ETIQUETAS_COGNITIVA[cognitiva]}
                              </span>
                            ) : (
                              <span className="text-base text-piedra-600">
                                Cognición no evaluada
                              </span>
                            )}
                          </div>

                          {(ent.companion_name || ent.interviewer) && (
                            <dl className="space-y-0.5 text-base text-piedra-700">
                              {ent.companion_name && (
                                <div className="break-words">
                                  <dt className="inline">Acompañante: </dt>
                                  <dd className="inline">
                                    <strong className="font-semibold text-piedra-900">
                                      {ent.companion_name}
                                    </strong>
                                    {ent.companion_relationship &&
                                      ` (${ent.companion_relationship})`}
                                    {ent.companion_phone && (
                                      <span className="tabular-nums">
                                        {` · Tel: ${ent.companion_phone}`}
                                      </span>
                                    )}
                                  </dd>
                                </div>
                              )}
                              {ent.interviewer && (
                                <div className="break-words">
                                  <dt className="inline">Profesional: </dt>
                                  <dd className="inline">
                                    <strong className="font-semibold text-piedra-900">
                                      {ent.interviewer.last_name},{" "}
                                      {ent.interviewer.first_name}
                                    </strong>
                                    {ent.interviewer.job_title &&
                                      ` (${ent.interviewer.job_title})`}
                                  </dd>
                                </div>
                              )}
                            </dl>
                          )}

                          {conclusion === "no_apto" && ent.rejection_reason && (
                            <p className="rounded-md border border-piedra-200 bg-piedra-50 p-3 text-base text-piedra-800">
                              <strong className="font-semibold">Motivo no apto:</strong>{" "}
                              {ent.rejection_reason}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                          <p className="flex items-center gap-2 text-base text-piedra-700">
                            <Calendar className="h-5 w-5 shrink-0" aria-hidden="true" />
                            <time dateTime={ent.interview_date} className="tabular-nums">
                              {formatearFechaPago(ent.interview_date)}
                            </time>
                          </p>
                          <BotonEnlace
                            href={`/entrevistas/${ent.id}`}
                            variant="outline"
                            className="w-full sm:w-auto"
                            aria-label={`Ver evaluación de ${ent.candidate_name}`}
                          >
                            Ver evaluación
                            <ChevronRight className="h-5 w-5" aria-hidden="true" />
                          </BotonEnlace>
                        </div>
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
