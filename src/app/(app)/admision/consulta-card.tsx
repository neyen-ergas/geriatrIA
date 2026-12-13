"use client";

import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import Link from "next/link";

import { useActionState, useEffect, useState, type ComponentType } from "react";
import {
  CalendarCheck,
  CalendarClock,
  CalendarX,
  CheckCircle2,
  Phone,
  PhoneCall,
  RotateCcw,
  UserPlus,
  XCircle,
} from "lucide-react";
import { SoloAdmin, SoloGestion, usePuedeGestionar } from "@/components/permisos";
import {
  Aviso,
  Badge,
  BotonEnlace,
  Button,
  Card,
  CLASES_ENLACE,
  clasesBoton,
  Input,
  Label,
  Select,
  Textarea,
} from "@/components/ui";
import { FechaLegible } from "@/components/fecha-legible";
import { CircuitoAdmision } from "@/components/baldosa";
import { cn } from "@/lib/utils";
import {
  COLORES_ESTADO,
  ETIQUETAS_ESTADO,
  FRANJAS,
  MOMENTOS_LLAMADO,
  TRANSICIONES,
  formatearDia,
  visitaPasada,
  type Consulta,
  type EstadoDirecto,
} from "@/lib/admision";
import {
  agendarVisita,
  cambiarEstado,
  cancelarVisita,
  guardarNotas,
  type Resultado,
} from "./actions";

const estadoInicial: Resultado = { error: null, ok: false };

const ACCION_ESTADO: Record<EstadoDirecto, string> = {
  nuevo: "Reabrir",
  contactado: "Marcar contactada",
  ingreso: "Registró ingreso",
  descartada: "Descartar",
};

const ICONO_ESTADO: Record<EstadoDirecto, ComponentType<{ className?: string }>> = {
  nuevo: RotateCcw,
  contactado: PhoneCall,
  ingreso: UserPlus,
  descartada: XCircle,
};

const fechaHora = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Argentina/Buenos_Aires",
});

export function ConsultaCard({ consulta }: { consulta: Consulta }) {
  const puedeGestionar = usePuedeGestionar();
  const [resEstado, enviarEstado, cambiandoEstado] = useActionState(
    cambiarEstado,
    estadoInicial,
  );
  const [resAgenda, enviarAgenda, agendando] = useActionState(
    agendarVisita,
    estadoInicial,
  );
  const [resCancelar, enviarCancelar, cancelando] = useActionState(
    cancelarVisita,
    estadoInicial,
  );
  const [resNotas, enviarNotas, guardando] = useActionState(guardarNotas, estadoInicial);

  const [reprogramando, setReprogramando] = useState(false);

  // El mínimo del selector de fecha se calcula en el navegador: hacerlo al
  // renderizar en el servidor daría un día distinto según la zona horaria y
  // React marcaría un desajuste de hidratación.
  const [hoy, setHoy] = useState("");
  useEffect(() => {
    setHoy(
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Argentina/Buenos_Aires",
      }).format(new Date()),
    );
  }, []);

  const agendada = consulta.estado === "visita_agendada";
  const pasada = visitaPasada(consulta, hoy);
  const cerrada = consulta.estado === "ingreso" || consulta.estado === "descartada";
  const mostrarFormulario = puedeGestionar && !cerrada && (!agendada || reprogramando);

  const destinosEstado = consulta.ingreso_id
    ? []
    : TRANSICIONES[consulta.estado].filter(destino => destino !== "ingreso");
  // Un solo relleno verde por pantalla: llamar cuando la consulta espera el
  // primer llamado, agendar cuando ya hubo contacto y registrar el ingreso
  // cuando la visita está agendada.
  const llamarPrincipal = consulta.estado === "nuevo";
  const agendarPrincipal = consulta.estado === "contactado";
  const idErrorAgenda = `visita-error-${consulta.id}`;

  // La key por versión renueva también los campos no controlados al refrescar
  // los datos: nunca combina valores viejos con un token de escritura nuevo.
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-xl font-bold text-piedra-950">
            {consulta.nombre}
          </h2>
          <p className="mt-1 text-base text-piedra-700">
            Prefiere que la llamen: {MOMENTOS_LLAMADO[consulta.momento_llamado]}
          </p>
        </div>
        <Badge className={COLORES_ESTADO[consulta.estado]}>
          {ETIQUETAS_ESTADO[consulta.estado]}
        </Badge>
      </div>

      <div className="mt-4 border-y border-piedra-200 py-3">
        <CircuitoAdmision estado={consulta.estado} />
      </div>

      <div className="mt-4">
        <a
          href={`tel:${consulta.telefono.replace(/\s/g, "")}`}
          className={clasesBoton(
            llamarPrincipal ? "primary" : "outline",
            "lg",
            "w-full sm:w-auto",
          )}
        >
          <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">Llamar al {consulta.telefono}</span>
        </a>
      </div>

      {consulta.mensaje && (
        <blockquote className="mt-4 rounded-md bg-piedra-100 px-4 py-3 text-base text-piedra-800">
          <p className="max-w-[70ch] whitespace-pre-wrap break-words leading-relaxed">
            {consulta.mensaje}
          </p>
        </blockquote>
      )}

      {/* ── Visita presencial ─────────────────────────────────────────── */}

      {agendada && consulta.visita_fecha && consulta.visita_franja && (
        <div
          className={cn(
            "mt-5 rounded-md border p-4",
            pasada ? "border-oxido-200 bg-oxido-50" : "border-casona-200 bg-casona-50",
          )}
        >
          {pasada && (
            <p className="mb-2 text-base font-semibold text-oxido-900">
              Esta visita ya pasó. Si la familia vino, registrá el ingreso. Si no vino,
              tocá «Cancelar visita» y la consulta vuelve a Contactadas.
            </p>
          )}
          <p className="flex items-start gap-2 text-base text-casona-900">
            <CalendarCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-casona-700"
              aria-hidden="true"
            />
            <span>
              Visita el{" "}
              <span className="font-semibold">{formatearDia(consulta.visita_fecha)}</span>{" "}
              · {FRANJAS[consulta.visita_franja]}
            </span>
          </p>
          <SoloGestion>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                aria-expanded={reprogramando}
                onClick={() => setReprogramando(v => !v)}
              >
                <CalendarClock className="h-5 w-5" aria-hidden="true" />
                {reprogramando ? "No reprogramar" : "Reprogramar"}
              </Button>
              <form
                key={`cancelar-${consulta.actualizado_en}`}
                action={enviarCancelar}
                className="w-full sm:w-auto"
              >
                <VersionConsulta consulta={consulta} />
                <Button
                  type="submit"
                  variant="outline"
                  className="w-full border-oxido-200 text-oxido-800 hover:border-oxido-300 hover:bg-oxido-50 sm:w-auto"
                  disabled={cancelando}
                >
                  <CalendarX className="h-5 w-5" aria-hidden="true" />
                  {cancelando ? "Cancelando…" : "Cancelar visita"}
                </Button>
              </form>
            </div>
          </SoloGestion>
          {resCancelar.error && <ErrorAccion mensaje={resCancelar.error} />}
        </div>
      )}

      {cerrada && consulta.visita_fecha && (
        <p className="mt-4 text-base text-piedra-600">
          Se le había agendado visita el {formatearDia(consulta.visita_fecha)}.
        </p>
      )}

      {mostrarFormulario && (
        <form
          id={`agendar-visita-${consulta.id}`}
          key={`agenda-${consulta.actualizado_en}`}
          action={enviarAgenda}
          className="mt-5 scroll-mt-24"
        >
          <VersionConsulta consulta={consulta} />
          <fieldset>
            <legend className="mb-1.5 block text-base font-semibold text-piedra-800">
              {agendada ? "Nuevo día y franja" : "Agendar visita"}
            </legend>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start">
              <div className="w-full sm:w-auto">
                <label htmlFor={`visita-fecha-${consulta.id}`} className="sr-only">
                  Día de la visita
                </label>
                <Input
                  type="date"
                  id={`visita-fecha-${consulta.id}`}
                  name="visita_fecha"
                  min={hoy || undefined}
                  defaultValue={consulta.visita_fecha ?? ""}
                  required
                  disabled={agendando}
                  aria-describedby={resAgenda.error ? idErrorAgenda : undefined}
                  className="w-full sm:w-auto"
                />
              </div>
              <Select
                name="visita_franja"
                aria-label="Franja de la visita"
                defaultValue={consulta.visita_franja ?? "manana"}
                disabled={agendando}
                aria-describedby={resAgenda.error ? idErrorAgenda : undefined}
                className="w-full sm:w-auto"
              >
                {Object.entries(FRANJAS).map(([valor, etiqueta]) => (
                  <option key={valor} value={valor}>
                    {etiqueta}
                  </option>
                ))}
              </Select>
              <Button
                type="submit"
                variant={agendarPrincipal ? "primary" : "outline"}
                disabled={agendando}
                className="w-full sm:w-auto"
              >
                {agendando ? "Guardando…" : agendada ? "Reprogramar" : "Agendar"}
              </Button>
            </div>
          </fieldset>
          <FechaLegible id={`visita-fecha-${consulta.id}`} />
          {resAgenda.error && (
            <ErrorAccion id={idErrorAgenda} mensaje={resAgenda.error} />
          )}
        </form>
      )}

      {/* ── Estado ────────────────────────────────────────────────────── */}

      <div className="mt-5">
        {consulta.ingreso_id ? (
          <Link
            className={cn(CLASES_ENLACE, "inline-flex min-h-11 items-center")}
            href={`/contabilidad/${consulta.ingreso_id}`}
          >
            Ver cuenta del ingreso
          </Link>
        ) : (
          (consulta.estado === "contactado" ||
            consulta.estado === "visita_agendada" ||
            consulta.estado === "ingreso") && (
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <SoloGestion>
                <BotonEnlace
                  size="lg"
                  variant={consulta.estado === "contactado" ? "outline" : "primary"}
                  className="w-full sm:w-auto"
                  href={`/admision/${consulta.id}/ingreso`}
                >
                  <UserPlus className="h-5 w-5" aria-hidden="true" />
                  Registrar ingreso
                </BotonEnlace>
              </SoloGestion>
              <SoloAdmin>
                <BotonEnlace
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto"
                  href={`/entrevistas/nueva?consulta_id=${consulta.id}`}
                >
                  Programar entrevista
                </BotonEnlace>
              </SoloAdmin>
            </div>
          )
        )}
        {destinosEstado.length > 0 && (
          <SoloGestion>
            <form
              key={`estado-${consulta.actualizado_en}`}
              action={enviarEstado}
              className="mt-4 border-t border-piedra-200 pt-4"
            >
              <VersionConsulta consulta={consulta} />
              <fieldset>
                <legend className="text-base font-semibold text-piedra-800">
                  Cambiar el estado de la consulta
                </legend>
                <div className="mt-2 grid gap-2 sm:flex sm:flex-wrap">
                  {destinosEstado.map(destino => {
                    const Icono = ICONO_ESTADO[destino];
                    return (
                      <Button
                        key={destino}
                        type="submit"
                        name="estado"
                        value={destino}
                        variant="outline"
                        size="lg"
                        className={cn(
                          "w-full sm:w-auto",
                          destino === "descartada" &&
                            "border-oxido-200 text-oxido-800 hover:border-oxido-300 hover:bg-oxido-50",
                        )}
                        disabled={cambiandoEstado}
                      >
                        <Icono className="h-5 w-5" aria-hidden="true" />
                        {ACCION_ESTADO[destino]}
                      </Button>
                    );
                  })}
                </div>
              </fieldset>
            </form>
          </SoloGestion>
        )}
        {resEstado.error && <ErrorAccion mensaje={resEstado.error} />}
      </div>

      {/* ── Notas internas ────────────────────────────────────────────── */}

      {puedeGestionar ? (
        <form
          key={`notas-${consulta.actualizado_en}`}
          action={enviarNotas}
          className="mt-5 border-t border-piedra-200 pt-4"
        >
          <VersionConsulta consulta={consulta} />
          <Label htmlFor={`notas-${consulta.id}`}>Notas internas</Label>
          <Textarea
            id={`notas-${consulta.id}`}
            name="notas_internas"
            rows={2}
            defaultValue={consulta.notas_internas ?? ""}
            placeholder="Qué se habló, con quién, qué falta definir…"
            aria-describedby={resNotas.error ? `notas-error-${consulta.id}` : undefined}
          />
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <Button
              type="submit"
              variant="outline"
              disabled={guardando}
              className="w-full sm:w-auto"
            >
              {guardando ? "Guardando…" : "Guardar notas"}
            </Button>
            {resNotas.ok && !guardando && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 text-base font-semibold text-casona-800"
              >
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                Guardado.
              </span>
            )}
          </div>
          {resNotas.error && (
            <ErrorAccion id={`notas-error-${consulta.id}`} mensaje={resNotas.error} />
          )}
        </form>
      ) : (
        <div className="mt-5 border-t border-piedra-200 pt-4">
          <p className="text-base font-semibold text-piedra-800">Notas internas</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-base text-piedra-700">
            {consulta.notas_internas || "Sin notas."}
          </p>
        </div>
      )}

      <p className="mt-4 border-t border-piedra-200 pt-3 text-base text-piedra-600">
        Recibida el{" "}
        <span className="tabular-nums">
          {fechaHora.format(new Date(consulta.creado_en))}
        </span>{" "}
        ·{" "}
        {consulta.origen === "telefono"
          ? "Llamada telefónica"
          : consulta.origen === "presencial"
            ? "Visita presencial"
            : "Desde la web"}
      </p>
    </Card>
  );
}

/** Error de una acción, junto al control que la disparó. */
function ErrorAccion({ id, mensaje }: { id?: string; mensaje: string }) {
  return (
    <div id={id} className="mt-3">
      <Aviso tono="error" titulo={mensaje}>
        {pideRecargar(mensaje) && <BotonRecargar mensaje={mensaje} />}
      </Aviso>
    </div>
  );
}

/** Estado y versión viajan con los valores que muestra cada formulario. */
function VersionConsulta({ consulta }: { consulta: Consulta }) {
  return (
    <>
      <input type="hidden" name="id" value={consulta.id} />
      <input type="hidden" name="estado_esperado" value={consulta.estado} />
      <input type="hidden" name="actualizado_en" value={consulta.actualizado_en} />
    </>
  );
}
