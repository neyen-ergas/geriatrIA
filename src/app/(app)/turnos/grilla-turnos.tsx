"use client";

import { useState } from "react";
import { Plus, UserCheck, AlertCircle, Clock, Users } from "lucide-react";
import {
  BotonEnlace,
  Card,
  clasesBoton,
  EstadoVacio,
  Label,
  Select,
} from "@/components/ui";
import {
  COLORES_FRANJA,
  ETIQUETAS_CORTAS_FRANJA,
  etiquetaDiaSemana,
  horarioTurno,
  type EmpleadoTurno,
  type FranjaTurno,
  type SemanaTurnos,
  type Turno,
} from "@/lib/turnos";
import { ModalTurno } from "./modal-turno";

type GrillaTurnosProps = {
  semana: SemanaTurnos;
  turnos: Turno[];
  empleados: EmpleadoTurno[];
  hoy: string;
  esAdmin: boolean;
};

export function GrillaTurnos({
  semana,
  turnos,
  empleados,
  hoy,
  esAdmin,
}: GrillaTurnosProps) {
  const [modalAbierto, setModalAbierto] = useState<{
    modo: "asignar" | "cubrir";
    fecha?: string;
    empleadoId?: string;
    franja?: FranjaTurno;
    turno?: Turno;
    idSolicitud?: string;
  } | null>(null);
  const [diaMovil, setDiaMovil] = useState(
    semana.dias.includes(hoy) ? hoy : semana.dias[0],
  );

  return (
    <div>
      {modalAbierto && (
        <ModalTurno
          modo={modalAbierto.modo}
          fechaInicial={modalAbierto.fecha}
          franjaInicial={modalAbierto.franja}
          empleadoIdInicial={modalAbierto.empleadoId}
          turnoExistente={modalAbierto.turno}
          idSolicitud={modalAbierto.idSolicitud}
          empleados={empleados}
          onCerrar={() => setModalAbierto(null)}
        />
      )}

      {empleados.length === 0 ? (
        <EstadoVacio
          icono={Users}
          titulo="No hay empleados activos para planificar turnos"
          accion={
            <BotonEnlace href="/empleados" variant="outline">
              Ir a empleados
            </BotonEnlace>
          }
        >
          Registrá personal en la sección Empleados para empezar a asignar turnos.
        </EstadoVacio>
      ) : (
        <>
          <div className="space-y-3 lg:hidden">
            <div>
              <Label htmlFor="turnos-dia-movil">Día a revisar</Label>
              <Select
                id="turnos-dia-movil"
                value={diaMovil}
                onChange={evento => setDiaMovil(evento.target.value)}
                className="block w-full"
              >
                {semana.dias.map(dia => (
                  <option key={dia} value={dia}>
                    {etiquetaDiaSemana(dia)}
                    {dia === hoy ? " · Hoy" : ""}
                  </option>
                ))}
              </Select>
            </div>
            {empleados.map(empleado => {
              const turnosDelDia = turnos.filter(
                turno =>
                  (turno.employee_id === empleado.id ||
                    turno.covered_by_employee_id === empleado.id) &&
                  turno.shift_date === diaMovil &&
                  turno.status !== "cancelled",
              );
              return (
                <Card key={empleado.id} className="p-4">
                  <h2 className="break-words text-lg font-bold text-piedra-900">
                    {empleado.last_name}, {empleado.first_name}
                  </h2>
                  <p className="text-base text-piedra-600">{empleado.job_title}</p>
                  {turnosDelDia.length === 0 && (
                    <p className="mt-3 text-base text-piedra-600">Sin turnos ese día.</p>
                  )}
                  <ul className="mt-3 space-y-2">
                    {turnosDelDia.map(turno => (
                      <li
                        key={turno.id}
                        className="rounded-md border border-piedra-200 bg-piedra-50 p-3"
                      >
                        <p className="text-base font-bold text-piedra-900 tabular-nums">
                          {ETIQUETAS_CORTAS_FRANJA[turno.shift_type as FranjaTurno] ||
                            turno.shift_type}{" "}
                          · {horarioTurno(turno)}
                        </p>
                        {turno.status === "absent" && (
                          <p className="mt-1 flex items-center gap-1.5 text-base font-bold text-oxido-700">
                            <AlertCircle
                              className="h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                            Ausente
                            {turno.covered_by
                              ? ` · Cubre ${turno.covered_by.last_name}`
                              : " · Sin cobertura"}
                          </p>
                        )}
                        {turno.covered_by_employee_id === empleado.id && (
                          <p className="mt-1 flex items-center gap-1.5 text-base font-semibold text-casona-800">
                            <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                            Cubre a {turno.employee?.last_name || "otro empleado"}
                          </p>
                        )}
                        {turno.notes && (
                          <p className="mt-1 break-words text-base text-piedra-700">
                            {turno.notes}
                          </p>
                        )}
                        {esAdmin &&
                          turno.employee_id === empleado.id &&
                          ["scheduled", "absent"].includes(turno.status) && (
                            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                              <button
                                type="button"
                                onClick={() =>
                                  setModalAbierto({
                                    modo: "asignar",
                                    turno,
                                    empleadoId: empleado.id,
                                    fecha: diaMovil,
                                  })
                                }
                                className={clasesBoton("outline", "md")}
                              >
                                Editar
                              </button>
                              {turno.shift_type !== "franco" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setModalAbierto({ modo: "cubrir", turno })
                                  }
                                  className={clasesBoton("outline", "md")}
                                >
                                  {turno.status === "absent"
                                    ? "Cambiar cobertura"
                                    : "Registrar ausencia o cobertura"}
                                </button>
                              )}
                            </div>
                          )}
                      </li>
                    ))}
                  </ul>
                  {esAdmin && (
                    <button
                      type="button"
                      onClick={() =>
                        setModalAbierto({
                          modo: "asignar",
                          fecha: diaMovil,
                          empleadoId: empleado.id,
                          idSolicitud: crypto.randomUUID(),
                        })
                      }
                      className={clasesBoton("outline", "md", "mt-3 w-full")}
                    >
                      <Plus className="h-5 w-5" aria-hidden="true" /> Asignar turno
                    </button>
                  )}
                </Card>
              );
            })}
          </div>
          <div className="hidden overflow-x-auto rounded-md border border-piedra-200 bg-white lg:block">
            <table className="w-full min-w-[56rem] table-fixed border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-piedra-200 bg-piedra-50/80">
                  <th className="sticky left-0 z-10 w-36 bg-piedra-50 p-3 text-sm font-semibold text-piedra-700 xl:w-52">
                    Empleado
                  </th>
                  {semana.dias.map(dia => {
                    const esHoy = dia === hoy;
                    return (
                      <th
                        key={dia}
                        className={`p-2 text-center text-sm font-semibold ${
                          esHoy
                            ? "bg-ocre-100 font-bold text-ocre-950"
                            : "text-piedra-700"
                        }`}
                      >
                        <div className="capitalize">{etiquetaDiaSemana(dia)}</div>
                        {esHoy && (
                          <span className="mt-0.5 inline-block rounded-sm bg-ocre-300 px-1.5 text-sm font-bold text-casona-950">
                            Hoy
                          </span>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-piedra-100">
                {empleados.map(empleado => {
                  return (
                    <tr key={empleado.id} className="hover:bg-piedra-50/50">
                      <td className="sticky left-0 z-10 bg-white p-3.5">
                        <div className="font-semibold text-piedra-900">
                          {empleado.last_name}, {empleado.first_name}
                        </div>
                        <div className="text-sm text-piedra-600">
                          {empleado.job_title}
                        </div>
                      </td>

                      {semana.dias.map(dia => {
                        const turnosDelDia = turnos.filter(
                          t =>
                            (t.employee_id === empleado.id ||
                              t.covered_by_employee_id === empleado.id) &&
                            t.shift_date === dia &&
                            t.status !== "cancelled",
                        );
                        const esHoy = dia === hoy;

                        return (
                          <td
                            key={dia}
                            className={`p-1.5 align-top text-sm ${
                              esHoy ? "bg-ocre-50" : ""
                            }`}
                          >
                            {turnosDelDia.map(turnoDelDia => (
                              <div
                                key={turnoDelDia.id}
                                className={`group relative mb-2 rounded-md border p-2 transition ${
                                  turnoDelDia.status === "absent" &&
                                  turnoDelDia.employee_id === empleado.id
                                    ? "border-oxido-200 bg-oxido-50/60"
                                    : COLORES_FRANJA[
                                        turnoDelDia.shift_type as FranjaTurno
                                      ]?.badge || "border-piedra-200 bg-piedra-50"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-bold">
                                    {ETIQUETAS_CORTAS_FRANJA[
                                      turnoDelDia.shift_type as FranjaTurno
                                    ] || turnoDelDia.shift_type}
                                  </span>
                                  {turnoDelDia.status === "absent" &&
                                  turnoDelDia.employee_id === empleado.id ? (
                                    <AlertCircle
                                      className="h-4 w-4 shrink-0 text-oxido-700"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Clock
                                      className="h-4 w-4 shrink-0 opacity-70"
                                      aria-hidden="true"
                                    />
                                  )}
                                </div>

                                <div className="mt-1 text-sm tabular-nums">
                                  <HorarioSinCortes texto={horarioTurno(turnoDelDia)} />
                                </div>
                                {turnoDelDia.covered_by_employee_id === empleado.id && (
                                  <div className="mt-1 font-semibold text-casona-800">
                                    Cubre a:{" "}
                                    {turnoDelDia.employee?.last_name || "otro empleado"}
                                  </div>
                                )}
                                {turnoDelDia.status === "absent" &&
                                  turnoDelDia.employee_id === empleado.id && (
                                    <div className="mt-1 text-sm text-oxido-700">
                                      <div className="font-medium">Ausente</div>
                                      {turnoDelDia.covered_by && (
                                        <div className="flex items-center gap-1 text-sm text-casona-800">
                                          <UserCheck
                                            className="h-4 w-4 shrink-0"
                                            aria-hidden="true"
                                          />
                                          Cubre: {turnoDelDia.covered_by.last_name}
                                        </div>
                                      )}
                                    </div>
                                  )}

                                {turnoDelDia.notes && (
                                  <div
                                    className="mt-1 truncate text-sm text-piedra-700"
                                    title={turnoDelDia.notes}
                                  >
                                    {turnoDelDia.notes}
                                  </div>
                                )}

                                {esAdmin &&
                                  turnoDelDia.employee_id === empleado.id &&
                                  ["scheduled", "absent"].includes(
                                    turnoDelDia.status,
                                  ) && (
                                    <div className="mt-2 flex flex-wrap gap-1 border-t border-piedra-200 pt-2">
                                      {turnoDelDia.shift_type !== "franco" && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setModalAbierto({
                                              modo: "cubrir",
                                              turno: turnoDelDia,
                                            })
                                          }
                                          className="min-h-10 flex-1 rounded-sm border border-piedra-300 bg-white px-2 text-sm font-semibold text-piedra-800 transition-colors duration-150 hover:bg-piedra-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700"
                                          title="Registrar ausencia o reemplazo"
                                          aria-label={`${
                                            turnoDelDia.status === "absent"
                                              ? "Cambiar cobertura"
                                              : "Cubrir"
                                          } del turno de ${empleado.last_name} el ${etiquetaDiaSemana(dia)}`}
                                        >
                                          {turnoDelDia.status === "absent"
                                            ? "Cambiar cobertura"
                                            : "Cubrir"}
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setModalAbierto({
                                            modo: "asignar",
                                            turno: turnoDelDia,
                                            empleadoId: empleado.id,
                                            fecha: dia,
                                          })
                                        }
                                        aria-label={`Editar turno de ${empleado.last_name} el ${etiquetaDiaSemana(dia)}`}
                                        className="min-h-10 flex-1 rounded-sm border border-piedra-300 bg-white px-2 text-sm font-semibold text-piedra-800 transition-colors duration-150 hover:bg-piedra-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700"
                                      >
                                        Editar
                                      </button>
                                    </div>
                                  )}
                              </div>
                            ))}
                            {turnosDelDia.length === 0 && !esAdmin && (
                              <span className="text-piedra-600">Sin turnos</span>
                            )}
                            {esAdmin && (
                              <button
                                type="button"
                                onClick={() =>
                                  setModalAbierto({
                                    modo: "asignar",
                                    fecha: dia,
                                    empleadoId: empleado.id,
                                    idSolicitud: crypto.randomUUID(),
                                  })
                                }
                                aria-label={`Asignar turno a ${empleado.last_name}, ${empleado.first_name} el ${etiquetaDiaSemana(dia)}`}
                                className={`flex w-full items-center justify-center gap-1 rounded-md border border-dashed border-piedra-300 text-sm font-semibold text-piedra-700 transition-colors duration-150 hover:border-casona-600 hover:bg-casona-50 hover:text-casona-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700 ${
                                  turnosDelDia.length > 0 ? "min-h-10" : "min-h-11"
                                }`}
                              >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                {turnosDelDia.length > 0 ? "Otro turno" : "Asignar"}
                              </button>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

/** El rango horario no se parte entre líneas; «(+1 día)» va entero en la línea siguiente. */
function HorarioSinCortes({ texto }: { texto: string }): React.ReactElement {
  const [rango, ...resto] = texto.split(" (");
  return (
    <>
      <span className="whitespace-nowrap">{rango}</span>
      {resto.length > 0 && (
        <span className="block whitespace-nowrap">({resto.join(" (")}</span>
      )}
    </>
  );
}
