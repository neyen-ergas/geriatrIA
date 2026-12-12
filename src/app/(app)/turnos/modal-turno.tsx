"use client";

import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { useActionState, useEffect, useRef, useState } from "react";
import { X, Calendar, UserCheck, AlertTriangle } from "lucide-react";
import { Aviso, Button, Input, Label, Textarea, Select } from "@/components/ui";
import { FechaLegible } from "@/components/fecha-legible";
import {
  FRANJAS_TURNO,
  ETIQUETAS_FRANJA_TURNO,
  type EmpleadoTurno,
  type FranjaTurno,
  type Turno,
} from "@/lib/turnos";
import {
  asignarTurnoAction,
  cubrirTurnoAction,
  cancelarTurnoAction,
  type ResultadoTurno,
} from "./actions";

type ModalProps = {
  modo: "asignar" | "cubrir";
  fechaInicial?: string;
  franjaInicial?: FranjaTurno;
  empleadoIdInicial?: string;
  turnoExistente?: Turno;
  idSolicitud?: string;
  empleados: EmpleadoTurno[];
  onCerrar: () => void;
};

const ESTADO_INICIAL: ResultadoTurno = { ok: false };

export function ModalTurno({
  modo,
  fechaInicial,
  franjaInicial = "manana",
  empleadoIdInicial,
  turnoExistente,
  idSolicitud,
  empleados,
  onCerrar,
}: ModalProps) {
  const [estadoAsignar, accionAsignar, pendienteAsignar] = useActionState(
    asignarTurnoAction,
    ESTADO_INICIAL,
  );
  const [estadoCubrir, accionCubrir, pendienteCubrir] = useActionState(
    cubrirTurnoAction,
    ESTADO_INICIAL,
  );
  const [estadoCancelar, accionCancelar, pendienteCancelar] = useActionState(
    cancelarTurnoAction,
    ESTADO_INICIAL,
  );
  const [franja, setFranja] = useState(turnoExistente?.shift_type || franjaInicial);
  const pendiente = pendienteAsignar || pendienteCubrir || pendienteCancelar;

  const refVentana = useRef<HTMLDivElement>(null);
  const refCerrar = useRef(onCerrar);
  useEffect(() => {
    refCerrar.current = onCerrar;
  }, [onCerrar]);

  // Al abrir: foco dentro de la ventana, el fondo no se desplaza, Escape cierra y
  // Tab no se escapa. Al cerrar, el foco vuelve al botón que la abrió.
  useEffect(() => {
    const anterior =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const ventana = refVentana.current;
    const enfocables = (): HTMLElement[] =>
      ventana
        ? Array.from(
            ventana.querySelectorAll<HTMLElement>(
              'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          )
        : [];
    const primerCampo = ventana?.querySelector<HTMLElement>(
      'form input:not([type="hidden"]), form select, form textarea',
    );
    (primerCampo ?? ventana)?.focus();

    const desbordeAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const alPresionar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        refCerrar.current();
        return;
      }
      if (evento.key !== "Tab") return;
      const lista = enfocables();
      if (lista.length === 0) return;
      const primero = lista[0];
      const ultimo = lista[lista.length - 1];
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    };
    window.addEventListener("keydown", alPresionar);
    return () => {
      window.removeEventListener("keydown", alPresionar);
      document.body.style.overflow = desbordeAnterior;
      if (anterior?.isConnected) anterior.focus();
    };
  }, []);

  useEffect(() => {
    if (estadoAsignar.ok || estadoCubrir.ok || estadoCancelar.ok) onCerrar();
  }, [estadoAsignar.ok, estadoCubrir.ok, estadoCancelar.ok, onCerrar]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-turno-titulo"
      aria-describedby="modal-turno-desc"
      className="fixed inset-0 z-50 flex items-end justify-center bg-piedra-900/50 p-0 sm:items-center sm:p-4"
    >
      <div
        ref={refVentana}
        tabIndex={-1}
        className="max-h-[100dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-md border border-piedra-200 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_12px_32px_-8px_oklch(0.2_0.04_165/0.35)] focus:outline-none sm:max-h-[calc(100dvh-2rem)] sm:rounded-md sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-piedra-200 pb-4">
          <div className="flex min-w-0 items-start gap-3">
            {modo === "asignar" ? (
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-cobalto-50 text-cobalto-800"
                aria-hidden="true"
              >
                <Calendar className="h-5 w-5" />
              </div>
            ) : (
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-ocre-100 text-ocre-800"
                aria-hidden="true"
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <h2
                id="modal-turno-titulo"
                className="break-words text-xl font-bold text-piedra-950"
              >
                {modo === "asignar" ? "Asignar turno" : "Registrar ausencia y cobertura"}
              </h2>
              <p id="modal-turno-desc" className="mt-0.5 text-base text-piedra-700">
                {modo === "asignar"
                  ? "Programá el horario de un empleado para la jornada."
                  : "Marcá el motivo de ausencia y asigná quién cubre el turno."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="-mr-2 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-piedra-700 transition-colors duration-150 hover:bg-piedra-100 hover:text-piedra-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700"
            aria-label="Cerrar ventana"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        {turnoExistente?.status === "scheduled" && (
          <form id="cancelar-turno" action={accionCancelar}>
            <input type="hidden" name="shift_id" value={turnoExistente.id} />
            <input
              type="hidden"
              name="expected_updated_at"
              value={turnoExistente.updated_at}
            />
          </form>
        )}
        {estadoCancelar.error && (
          <Aviso
            tono="error"
            titulo={estadoCancelar.error}
            className="mt-4"
            accion={
              pideRecargar(estadoCancelar.error) ? (
                <BotonRecargar mensaje={estadoCancelar.error} />
              ) : undefined
            }
          />
        )}
        {modo === "asignar" ? (
          <form action={accionAsignar} className="mt-5 space-y-4">
            {!turnoExistente && (
              <input type="hidden" name="request_id" value={idSolicitud} />
            )}
            {turnoExistente?.id && (
              <input type="hidden" name="id" value={turnoExistente.id} />
            )}
            <input
              type="hidden"
              name="expected_updated_at"
              value={turnoExistente?.updated_at || ""}
            />

            <div>
              <Label htmlFor="employee_id">Empleado</Label>
              <Select
                id="employee_id"
                name="employee_id"
                required
                defaultValue={empleadoIdInicial || turnoExistente?.employee_id || ""}
                className="w-full"
              >
                <option value="" disabled>
                  Seleccioná un empleado
                </option>
                {empleados.map(emp => (
                  <option key={emp.id} value={emp.id}>
                    {emp.last_name}, {emp.first_name} ({emp.job_title})
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="shift_date">Fecha</Label>
                <Input
                  id="shift_date"
                  name="shift_date"
                  type="date"
                  required
                  defaultValue={fechaInicial || turnoExistente?.shift_date || ""}
                />
                <FechaLegible id="shift_date" />
              </div>

              <div>
                <Label htmlFor="shift_type">Franja horaria</Label>
                <Select
                  id="shift_type"
                  name="shift_type"
                  required
                  value={franja}
                  onChange={evento => setFranja(evento.target.value)}
                  className="w-full"
                >
                  {FRANJAS_TURNO.map(franja => (
                    <option key={franja} value={franja}>
                      {ETIQUETAS_FRANJA_TURNO[franja]}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {franja === "guardia" && (
              <div>
                <Label htmlFor="guard_start">Inicio de la guardia de 12 horas</Label>
                <Input
                  id="guard_start"
                  name="guard_start"
                  type="time"
                  required
                  defaultValue={turnoExistente?.guard_start?.slice(0, 5) || ""}
                />
                <p className="mt-1 text-base text-piedra-700">
                  La hora de inicio corresponde a la fecha indicada. Puede terminar al día
                  siguiente.
                </p>
              </div>
            )}
            {franja === "franco" && (
              <p className="text-base text-piedra-700">
                El franco reserva todo el día, de 00:00 a 24:00, y no permite turnos ni
                coberturas superpuestos.
              </p>
            )}

            <div>
              <Label htmlFor="notes">Observaciones (opcional)</Label>
              <Textarea
                id="notes"
                name="notes"
                maxLength={1000}
                defaultValue={turnoExistente?.notes || ""}
                placeholder="Notas sobre el turno o sector asignado..."
                className="min-h-20"
              />
            </div>

            {estadoAsignar.error && (
              <Aviso
                tono="error"
                titulo={estadoAsignar.error}
                accion={
                  pideRecargar(estadoAsignar.error) ? (
                    <BotonRecargar mensaje={estadoAsignar.error} />
                  ) : undefined
                }
              />
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-piedra-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
              {turnoExistente?.status === "scheduled" ? (
                <Button
                  type="submit"
                  form="cancelar-turno"
                  formNoValidate
                  variant="danger"
                  size="md"
                  disabled={pendiente}
                  className="w-full sm:w-auto"
                >
                  {pendienteCancelar ? "Cancelando..." : "Cancelar turno"}
                </Button>
              ) : (
                <div className="hidden sm:block" />
              )}

              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCerrar}
                  className="w-full sm:w-auto"
                >
                  Volver
                </Button>
                <Button
                  type="submit"
                  disabled={pendiente || (!turnoExistente && !idSolicitud)}
                  className="w-full sm:w-auto"
                >
                  {pendienteAsignar ? "Guardando..." : "Guardar turno"}
                </Button>
              </div>
            </div>
          </form>
        ) : (
          <form action={accionCubrir} className="mt-5 space-y-4">
            <input type="hidden" name="shift_id" value={turnoExistente?.id || ""} />
            <input
              type="hidden"
              name="expected_updated_at"
              value={turnoExistente?.updated_at || ""}
            />

            <div className="rounded-md border border-piedra-200 bg-piedra-50 p-3.5 text-base text-piedra-700">
              <div className="font-semibold text-piedra-900 tabular-nums">
                Turno: {turnoExistente?.shift_date} ·{" "}
                {turnoExistente &&
                  ETIQUETAS_FRANJA_TURNO[turnoExistente.shift_type as FranjaTurno]}
              </div>
              <div className="mt-1 text-piedra-700">
                Titular: {turnoExistente?.employee?.last_name},{" "}
                {turnoExistente?.employee?.first_name}
              </div>
            </div>

            <div>
              <Label htmlFor="absence_reason">Motivo de ausencia</Label>
              <Input
                id="absence_reason"
                name="absence_reason"
                required
                maxLength={500}
                defaultValue={turnoExistente?.absence_reason || ""}
                placeholder="Ej. Licencia médica, enfermedad, imprevisto personal..."
              />
            </div>

            <div>
              <Label htmlFor="covered_by_employee_id">Empleado que cubre el turno</Label>
              <Select
                id="covered_by_employee_id"
                name="covered_by_employee_id"
                required
                defaultValue={turnoExistente?.covered_by_employee_id || ""}
                className="w-full"
              >
                <option value="" disabled>
                  Seleccioná quién realizará la cobertura
                </option>
                {empleados
                  .filter(emp => emp.id !== turnoExistente?.employee_id)
                  .map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.last_name}, {emp.first_name} ({emp.job_title})
                    </option>
                  ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="notes">Notas de cobertura (opcional)</Label>
              <Textarea
                id="notes"
                name="notes"
                maxLength={1000}
                placeholder="Observaciones de la reasignación..."
                className="min-h-20"
              />
            </div>

            {estadoCubrir.error && (
              <Aviso
                tono="error"
                titulo={estadoCubrir.error}
                accion={
                  pideRecargar(estadoCubrir.error) ? (
                    <BotonRecargar mensaje={estadoCubrir.error} />
                  ) : undefined
                }
              />
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-piedra-200 pt-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={onCerrar}
                className="w-full sm:w-auto"
              >
                Volver
              </Button>
              <Button type="submit" disabled={pendiente} className="w-full sm:w-auto">
                <UserCheck className="h-5 w-5" aria-hidden="true" />
                {pendienteCubrir ? "Registrando..." : "Confirmar cobertura"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
