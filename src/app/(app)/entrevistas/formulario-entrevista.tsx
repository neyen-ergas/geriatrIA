"use client";

import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { useActionState, useState } from "react";
import { ChevronRight } from "lucide-react";
import {
  Aviso,
  BotonEnlace,
  Button,
  Card,
  Input,
  Label,
  Select,
  Textarea,
} from "@/components/ui";
import { FechaLegible } from "@/components/fecha-legible";
import {
  type ConsultaParaEntrevista,
  type Entrevista,
  type Entrevistador,
  ESTADOS_ENTREVISTA,
  EVALUACIONES_COGNITIVAS,
  EVALUACIONES_MOVILIDAD,
  CONCLUSIONES_ENTREVISTA,
  ETIQUETAS_COGNITIVA,
  ETIQUETAS_CONCLUSION,
  ETIQUETAS_ESTADO_ENTREVISTA,
  ETIQUETAS_MOVILIDAD,
  type ConclusionEntrevista,
} from "@/lib/entrevistas";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { guardarEntrevistaAction, type ResultadoEntrevista } from "./actions";

interface FormularioEntrevistaProps {
  idSolicitud?: string;
  entrevista?: Entrevista | null;
  consultas: ConsultaParaEntrevista[];
  entrevistadores: Entrevistador[];
  preselectedConsultaId?: string;
}

const estadoInicial: ResultadoEntrevista = {
  ok: false,
};

export function FormularioEntrevista(props: FormularioEntrevistaProps) {
  const [state, formAction, isPending] = useActionState(
    guardarEntrevistaAction,
    estadoInicial,
  );
  return (
    <CamposEntrevista
      key={props.entrevista?.updated_at ?? "nueva"}
      {...props}
      state={state}
      formAction={formAction}
      isPending={isPending}
    />
  );
}

function CamposEntrevista({
  idSolicitud,
  entrevista,
  consultas,
  entrevistadores,
  preselectedConsultaId,
  state,
  formAction,
  isPending,
}: FormularioEntrevistaProps & {
  state: ResultadoEntrevista;
  formAction: (formData: FormData) => void;
  isPending: boolean;
}) {
  const [conclusionSeleccionada, setConclusionSeleccionada] =
    useState<ConclusionEntrevista>(
      (entrevista?.conclusion as ConclusionEntrevista) || "pendiente",
    );

  const [nombreCandidato, setNombreCandidato] = useState(
    entrevista?.candidate_name || "",
  );
  const [telefonoAcompanante, setTelefonoAcompanante] = useState(
    entrevista?.companion_phone || "",
  );
  const [notasSociales, setNotasSociales] = useState(entrevista?.social_notes || "");
  const [consultaIdSeleccionada, setConsultaIdSeleccionada] = useState(
    entrevista?.consultation_id || preselectedConsultaId || "",
  );

  const handleConsultaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    setConsultaIdSeleccionada(selectedId);

    if (selectedId) {
      const encontrada = consultas.find(c => c.id === selectedId);
      if (encontrada) {
        if (!nombreCandidato) {
          setNombreCandidato(encontrada.nombre);
        }
        if (!telefonoAcompanante) {
          setTelefonoAcompanante(encontrada.telefono);
        }
        if (!notasSociales && encontrada.mensaje) {
          setNotasSociales(`Mensaje inicial de consulta: ${encontrada.mensaje}`);
        }
      }
    }
  };

  const hoyStr = hoyEnArgentina();

  return (
    <form action={formAction} className="space-y-8">
      {entrevista?.id && <input type="hidden" name="id" value={entrevista.id} />}
      {!entrevista && <input type="hidden" name="request_id" value={idSolicitud ?? ""} />}
      {entrevista && (
        <input type="hidden" name="expected_updated_at" value={entrevista.updated_at} />
      )}

      {/* Alerta de error global */}
      {!state.ok && state.error && (
        <Aviso
          tono="error"
          titulo={state.error}
          accion={
            pideRecargar(state.error) ? (
              <BotonRecargar mensaje={state.error} />
            ) : undefined
          }
        />
      )}

      {/* Alerta de éxito */}
      {state.ok && state.mensaje && (
        <Aviso
          tono="exito"
          titulo={state.mensaje}
          accion={
            <BotonEnlace href="/entrevistas" variant="outline">
              Volver al listado de entrevistas
            </BotonEnlace>
          }
        />
      )}

      {/* Sección 1: Vinculación y Postulante */}
      <Card className="p-5 sm:p-6">
        <h2 className="text-xl font-bold text-piedra-950">
          1. Postulante y entorno familiar
        </h2>
        <p className="mt-1 text-base text-piedra-700">
          Datos de la persona mayor interesada y su contacto de referencia familiar.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {/* Vinculación con Consulta */}
          <div className="sm:col-span-2">
            <Label htmlFor="consultation_id">
              Vincular con consulta de admisión (opcional)
            </Label>
            <Select
              id="consultation_id"
              name="consultation_id"
              value={consultaIdSeleccionada}
              onChange={handleConsultaChange}
            >
              <option value="">Sin consulta previa vinculada</option>
              {consultas.map(c => (
                <option key={c.id} value={c.id}>
                  {c.nombre} ({c.telefono}) - Estado: {c.estado}
                </option>
              ))}
            </Select>
            <p className="mt-1 text-base text-piedra-700">
              Al seleccionar una consulta, se precargan los datos de contacto inicial.
            </p>
          </div>

          {/* Nombre del Postulante */}
          <div>
            <Label htmlFor="candidate_name">
              Nombre y apellido del postulante{" "}
              <span className="font-normal text-piedra-600">(obligatorio)</span>
            </Label>
            <Input
              id="candidate_name"
              name="candidate_name"
              required
              value={nombreCandidato}
              onChange={e => setNombreCandidato(e.target.value)}
              placeholder="Ej: Rosa Martínez"
              aria-invalid={Boolean(state.errores?.candidate_name)}
              aria-describedby={
                state.errores?.candidate_name ? "candidate_name-error" : undefined
              }
            />
            {state.errores?.candidate_name && (
              <p
                id="candidate_name-error"
                role="alert"
                className="mt-1.5 text-base font-semibold text-oxido-700"
              >
                {state.errores.candidate_name}
              </p>
            )}
          </div>

          {/* DNI */}
          <div>
            <Label htmlFor="candidate_dni">DNI / Documento</Label>
            <Input
              id="candidate_dni"
              name="candidate_dni"
              defaultValue={entrevista?.candidate_dni || ""}
              placeholder="Ej: 4.892.110"
              aria-invalid={Boolean(state.errores?.candidate_dni)}
              aria-describedby={
                state.errores?.candidate_dni ? "candidate_dni-error" : undefined
              }
            />
            {state.errores?.candidate_dni && (
              <p
                id="candidate_dni-error"
                role="alert"
                className="mt-1.5 text-base font-semibold text-oxido-700"
              >
                {state.errores.candidate_dni}
              </p>
            )}
          </div>

          {/* Fecha de nacimiento */}
          <div>
            <Label htmlFor="candidate_birth_date">Fecha de nacimiento</Label>
            <Input
              id="candidate_birth_date"
              name="candidate_birth_date"
              type="date"
              max={hoyStr}
              defaultValue={entrevista?.candidate_birth_date || ""}
              aria-invalid={Boolean(state.errores?.candidate_birth_date)}
              aria-describedby={
                state.errores?.candidate_birth_date
                  ? "candidate_birth_date-error"
                  : undefined
              }
            />
            <FechaLegible id="candidate_birth_date" />
            {state.errores?.candidate_birth_date && (
              <p
                id="candidate_birth_date-error"
                role="alert"
                className="mt-1.5 text-base font-semibold text-oxido-700"
              >
                {state.errores.candidate_birth_date}
              </p>
            )}
          </div>

          {/* Nombre del Acompañante */}
          <div>
            <Label htmlFor="companion_name">Familiar o acompañante de contacto</Label>
            <Input
              id="companion_name"
              name="companion_name"
              defaultValue={entrevista?.companion_name || ""}
              placeholder="Ej: Laura Gómez"
              aria-invalid={Boolean(state.errores?.companion_name)}
              aria-describedby={
                state.errores?.companion_name ? "companion_name-error" : undefined
              }
            />
            {state.errores?.companion_name && (
              <p
                id="companion_name-error"
                role="alert"
                className="mt-1.5 text-base font-semibold text-oxido-700"
              >
                {state.errores.companion_name}
              </p>
            )}
          </div>

          {/* Teléfono del acompañante */}
          <div>
            <Label htmlFor="companion_phone">Teléfono del acompañante</Label>
            <Input
              id="companion_phone"
              name="companion_phone"
              value={telefonoAcompanante}
              onChange={e => setTelefonoAcompanante(e.target.value)}
              placeholder="Ej: +54 11 5555-1234"
              aria-invalid={Boolean(state.errores?.companion_phone)}
              aria-describedby={
                state.errores?.companion_phone ? "companion_phone-error" : undefined
              }
            />
            {state.errores?.companion_phone && (
              <p
                id="companion_phone-error"
                role="alert"
                className="mt-1.5 text-base font-semibold text-oxido-700"
              >
                {state.errores.companion_phone}
              </p>
            )}
          </div>

          {/* Vínculo */}
          <div>
            <Label htmlFor="companion_relationship">Vínculo con el postulante</Label>
            <Input
              id="companion_relationship"
              name="companion_relationship"
              defaultValue={entrevista?.companion_relationship || ""}
              placeholder="Ej: Hija, Cónyuge, Sobrino, Apoderado"
              aria-invalid={Boolean(state.errores?.companion_relationship)}
              aria-describedby={
                state.errores?.companion_relationship
                  ? "companion_relationship-error"
                  : undefined
              }
            />
            {state.errores?.companion_relationship && (
              <p
                id="companion_relationship-error"
                role="alert"
                className="mt-1.5 text-base font-semibold text-oxido-700"
              >
                {state.errores.companion_relationship}
              </p>
            )}
          </div>
        </div>
      </Card>

      {/* Sección 2: Encuentro y Coordinación */}
      <Card className="p-5 sm:p-6">
        <h2 className="text-xl font-bold text-piedra-950">
          2. Coordinación de la entrevista
        </h2>
        <p className="mt-1 text-base text-piedra-700">
          Fecha de realización, profesional interviniente y estado de la entrevista.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {/* Fecha de la entrevista */}
          <div>
            <Label htmlFor="interview_date">
              Fecha de la entrevista{" "}
              <span className="font-normal text-piedra-600">(obligatorio)</span>
            </Label>
            <Input
              id="interview_date"
              name="interview_date"
              type="date"
              required
              defaultValue={entrevista?.interview_date || hoyStr}
              aria-invalid={Boolean(state.errores?.interview_date)}
              aria-describedby={
                state.errores?.interview_date ? "interview_date-error" : undefined
              }
            />
            <FechaLegible id="interview_date" />
            {state.errores?.interview_date && (
              <p
                id="interview_date-error"
                role="alert"
                className="mt-1.5 text-base font-semibold text-oxido-700"
              >
                {state.errores.interview_date}
              </p>
            )}
          </div>

          {/* Profesional Entrevistador */}
          <div>
            <Label htmlFor="interviewer_employee_id">Profesional asignado</Label>
            <Select
              id="interviewer_employee_id"
              name="interviewer_employee_id"
              defaultValue={entrevista?.interviewer_employee_id || ""}
            >
              <option value="">Sin profesional asignado</option>
              {entrevistadores.map(e => (
                <option key={e.id} value={e.id}>
                  {e.last_name}, {e.first_name} ({e.job_title})
                </option>
              ))}
            </Select>
          </div>

          {/* Estado de la Entrevista */}
          <div>
            <Label htmlFor="status">Estado del encuentro</Label>
            <Select
              id="status"
              name="status"
              defaultValue={entrevista?.status || "scheduled"}
            >
              {ESTADOS_ENTREVISTA.map(est => (
                <option key={est} value={est}>
                  {ETIQUETAS_ESTADO_ENTREVISTA[est]}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      <details
        className="group rounded-md border border-piedra-200 bg-white p-2 sm:p-3"
        open={entrevista ? true : undefined}
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md px-2 text-base font-bold text-casona-800 hover:bg-casona-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700 [&::-webkit-details-marker]:hidden">
          <ChevronRight
            className="h-5 w-5 shrink-0 transition-transform duration-150 group-open:rotate-90"
            aria-hidden="true"
          />
          Agregar evaluación y dictamen (podés hacerlo después de programar)
        </summary>
        <div className="mt-3 space-y-5">
          {/* Sección 3: Evaluación Integral Interdisciplinaria */}
          <Card className="p-5 sm:p-6">
            <h2 className="text-xl font-bold text-piedra-950">
              3. Evaluación integral interdisciplinaria
            </h2>
            <p className="mt-1 text-base text-piedra-700">
              Valoración de la autonomía motriz, estado cognitivo, necesidades clínicas y
              perfil psicosocial.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {/* Movilidad */}
              <div>
                <Label htmlFor="mobility_assessment">Autonomía y movilidad</Label>
                <Select
                  id="mobility_assessment"
                  name="mobility_assessment"
                  defaultValue={entrevista?.mobility_assessment || ""}
                >
                  <option value="">-- No evaluado aún --</option>
                  {EVALUACIONES_MOVILIDAD.map(m => (
                    <option key={m} value={m}>
                      {ETIQUETAS_MOVILIDAD[m]}
                    </option>
                  ))}
                </Select>
              </div>

              {/* Cognitivo */}
              <div>
                <Label htmlFor="cognitive_assessment">
                  Estado cognitivo y orientación
                </Label>
                <Select
                  id="cognitive_assessment"
                  name="cognitive_assessment"
                  defaultValue={entrevista?.cognitive_assessment || ""}
                >
                  <option value="">-- No evaluado aún --</option>
                  {EVALUACIONES_COGNITIVAS.map(c => (
                    <option key={c} value={c}>
                      {ETIQUETAS_COGNITIVA[c]}
                    </option>
                  ))}
                </Select>
              </div>

              {/* Notas Médicas */}
              <div className="sm:col-span-2">
                <Label htmlFor="medical_notes">
                  Antecedentes médicos y cuidados clínicos
                </Label>
                <Textarea
                  id="medical_notes"
                  name="medical_notes"
                  rows={3}
                  defaultValue={entrevista?.medical_notes || ""}
                  placeholder="Diagnósticos previos, medicación habitual, alergias, requerimiento de oxígeno, sondas, cuidados de enfermería..."
                  aria-invalid={Boolean(state.errores?.medical_notes)}
                  aria-describedby={
                    state.errores?.medical_notes ? "medical_notes-error" : undefined
                  }
                />
                {state.errores?.medical_notes && (
                  <p
                    id="medical_notes-error"
                    role="alert"
                    className="mt-1.5 text-base font-semibold text-oxido-700"
                  >
                    {state.errores.medical_notes}
                  </p>
                )}
              </div>

              {/* Notas Sociales */}
              <div className="sm:col-span-2">
                <Label htmlFor="social_notes">Dinámica familiar y aspecto social</Label>
                <Textarea
                  id="social_notes"
                  name="social_notes"
                  rows={3}
                  value={notasSociales}
                  onChange={e => setNotasSociales(e.target.value)}
                  placeholder="Motivo de consulta, entorno de contención familiar, hábitos personales, expectativas y preferencias..."
                  aria-invalid={Boolean(state.errores?.social_notes)}
                  aria-describedby={
                    state.errores?.social_notes ? "social_notes-error" : undefined
                  }
                />
                {state.errores?.social_notes && (
                  <p
                    id="social_notes-error"
                    role="alert"
                    className="mt-1.5 text-base font-semibold text-oxido-700"
                  >
                    {state.errores.social_notes}
                  </p>
                )}
              </div>
            </div>
          </Card>

          {/* Sección 4: Dictamen y Aptitud */}
          <Card className="p-5 sm:p-6">
            <h2 className="text-xl font-bold text-piedra-950">
              4. Dictamen de admisión y conclusión
            </h2>
            <p className="mt-1 text-base text-piedra-700">
              Determinación de compatibilidad con el perfil asistencial de la residencia.
            </p>

            <div className="mt-6 space-y-6">
              {/* Conclusión */}
              <div>
                <Label htmlFor="conclusion">
                  Dictamen de aptitud{" "}
                  <span className="font-normal text-piedra-600">(obligatorio)</span>
                </Label>
                <Select
                  id="conclusion"
                  name="conclusion"
                  value={conclusionSeleccionada}
                  onChange={e =>
                    setConclusionSeleccionada(e.target.value as ConclusionEntrevista)
                  }
                >
                  {CONCLUSIONES_ENTREVISTA.map(c => (
                    <option key={c} value={c}>
                      {ETIQUETAS_CONCLUSION[c]}
                    </option>
                  ))}
                </Select>
              </div>

              {/* Motivo de No Apto (condicional obligatorio) */}
              {conclusionSeleccionada === "no_apto" && (
                <div className="rounded-md border border-piedra-200 bg-piedra-50 p-4">
                  <Label htmlFor="rejection_reason">
                    Motivo del dictamen no apto{" "}
                    <span className="font-normal text-piedra-600">(obligatorio)</span>
                  </Label>
                  <p
                    id="rejection_reason-ayuda"
                    className="mb-2 text-base leading-relaxed text-piedra-700"
                  >
                    Detallá las razones técnicas o asistenciales por las cuales el perfil
                    excede las capacidades de atención de la residencia (ej. requerimiento
                    de internación psiquiátrica monovalente).
                  </p>
                  <Textarea
                    id="rejection_reason"
                    name="rejection_reason"
                    required
                    rows={3}
                    defaultValue={entrevista?.rejection_reason || ""}
                    placeholder="Indique con claridad los motivos clínicos o de seguridad..."
                    aria-invalid={Boolean(state.errores?.rejection_reason)}
                    aria-describedby={
                      state.errores?.rejection_reason
                        ? "rejection_reason-ayuda rejection_reason-error"
                        : "rejection_reason-ayuda"
                    }
                  />
                  {state.errores?.rejection_reason && (
                    <p
                      id="rejection_reason-error"
                      role="alert"
                      className="mt-1.5 text-base font-semibold text-oxido-700"
                    >
                      {state.errores.rejection_reason}
                    </p>
                  )}
                </div>
              )}
            </div>
          </Card>
        </div>
      </details>

      {/* Acciones */}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
        <BotonEnlace
          href="/entrevistas"
          variant="outline"
          aria-disabled={isPending || undefined}
          tabIndex={isPending ? -1 : undefined}
          className="w-full sm:w-auto"
        >
          Cancelar
        </BotonEnlace>
        <Button
          type="submit"
          disabled={isPending || (state.ok && !entrevista)}
          className="w-full sm:w-auto"
        >
          {isPending
            ? "Guardando..."
            : entrevista?.id
              ? "Actualizar entrevista"
              : "Programar entrevista"}
        </Button>
      </div>
    </form>
  );
}
