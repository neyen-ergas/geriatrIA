"use client";

import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { useActionState, useState } from "react";
import {
  Aviso,
  BotonEnlace,
  Button,
  Card,
  Input,
  Label,
  Textarea,
  Select,
} from "@/components/ui";
import { FechaLegible } from "@/components/fecha-legible";
import { MAX_COMPROBANTE_BYTES, TIPOS_COMPROBANTE } from "@/lib/comprobantes";
import {
  MEDIOS_PAGO,
  vencimientoSugerido,
  type EstadoCargaPago,
} from "@/lib/cargar-pagos";

export function FormularioCarga({
  modo,
  valoresIniciales,
  diaVencimiento = 10,
  volver,
  formAction,
  hoy,
  moneda,
}: {
  modo: "cuota" | "pago";
  valoresIniciales: Record<string, string>;
  diaVencimiento?: number;
  volver: string;
  hoy: string;
  moneda: string;
  formAction: (anterior: EstadoCargaPago, datos: FormData) => Promise<EstadoCargaPago>;
}): React.ReactElement {
  const [estado, action, pendiente] = useActionState(formAction, {
    errores: {},
    mensaje: null,
    valores: valoresIniciales,
  } as EstadoCargaPago);
  const [periodo, setPeriodo] = useState(valoresIniciales.periodo ?? "");
  const [vencimiento, setVencimiento] = useState(valoresIniciales.vencimiento ?? "");
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);
  const atributos = (campo: string, ...ayudas: (string | false | null)[]) => {
    const descripciones = [
      ...ayudas,
      estado.errores[campo] ? `${campo}-error` : null,
    ].filter(Boolean);
    return {
      id: campo,
      name: campo,
      "aria-invalid": Boolean(estado.errores[campo]),
      "aria-describedby": descripciones.length > 0 ? descripciones.join(" ") : undefined,
    };
  };
  const errorCampo = (campo: string) =>
    estado.errores[campo] && (
      <p id={`${campo}-error`} className="mt-1.5 text-base font-semibold text-oxido-700">
        {estado.errores[campo]}
      </p>
    );
  return (
    <form action={action} className="max-w-2xl space-y-4" noValidate>
      {estado.mensaje && (
        <Aviso
          tono="error"
          titulo={estado.mensaje}
          accion={
            pideRecargar(estado.mensaje) ? (
              <BotonRecargar mensaje={estado.mensaje} />
            ) : undefined
          }
        />
      )}
      <Card className="p-5 sm:p-6">
        <fieldset disabled={pendiente || estado.bloqueado} className="space-y-5">
          <legend className="sr-only">
            {modo === "cuota" ? "Datos de la cuota" : "Datos del pago"}
          </legend>
          <p className="text-base text-piedra-700">
            Los campos marcados con * son obligatorios.
          </p>
          {modo === "cuota" ? (
            <>
              <div>
                <Label htmlFor="periodo">Período *</Label>
                <Input
                  {...atributos("periodo")}
                  type="month"
                  required
                  value={periodo}
                  onChange={evento => {
                    setPeriodo(evento.target.value);
                    setVencimiento(
                      vencimientoSugerido(evento.target.value, diaVencimiento),
                    );
                  }}
                />
                {errorCampo("periodo")}
              </div>
              <div>
                <Label htmlFor="vencimiento">Vencimiento *</Label>
                <Input
                  {...atributos("vencimiento")}
                  type="date"
                  required
                  min={periodo ? `${periodo}-01` : undefined}
                  max={vencimientoSugerido(periodo, 31) || undefined}
                  value={vencimiento}
                  onChange={evento => setVencimiento(evento.target.value)}
                />
                <FechaLegible id="vencimiento" />
                {errorCampo("vencimiento")}
              </div>
            </>
          ) : (
            <div>
              <Label htmlFor="fecha">Fecha del pago *</Label>
              <Input
                {...atributos("fecha")}
                type="date"
                max={hoy}
                required
                defaultValue={estado.valores.fecha}
              />
              <FechaLegible id="fecha" />
              {errorCampo("fecha")}
            </div>
          )}
          <div>
            <Label htmlFor="importe">Importe ({moneda}) *</Label>
            <Input
              {...atributos("importe", "importe-ayuda")}
              inputMode="decimal"
              autoComplete="off"
              required
              defaultValue={estado.valores.importe}
              className="text-lg font-semibold tabular-nums"
            />
            <p id="importe-ayuda" className="mt-1.5 text-base text-piedra-600">
              {modo === "cuota"
                ? "Confirmá o ajustá el importe sugerido. "
                : "Podés registrar un pago total o parcial. "}
              Ejemplo: 150.000,50.
            </p>
            {errorCampo("importe")}
          </div>
          {modo === "pago" && (
            <>
              <div>
                <Label htmlFor="medio">Medio de pago *</Label>
                <Select
                  {...atributos("medio")}
                  required
                  defaultValue={estado.valores.medio}
                  className="w-full"
                >
                  <option value="">Elegí un medio</option>
                  {Object.entries(MEDIOS_PAGO).map(([valor, etiqueta]) => (
                    <option key={valor} value={valor}>
                      {etiqueta}
                    </option>
                  ))}
                </Select>
                {errorCampo("medio")}
              </div>
              <div>
                <Label htmlFor="referencia">Referencia de la operación (opcional)</Label>
                <Input
                  {...atributos("referencia")}
                  defaultValue={estado.valores.referencia}
                />
              </div>
              <div>
                <Label htmlFor="comprobante">Comprobante (opcional)</Label>
                <Input
                  {...atributos(
                    "comprobante",
                    "comprobante-ayuda",
                    errorArchivo && "comprobante-archivo-error",
                  )}
                  type="file"
                  className="py-1.5 file:mr-3 file:min-h-9 file:cursor-pointer file:rounded-sm file:border file:border-piedra-300 file:bg-piedra-100 file:px-3 file:text-base file:font-semibold file:text-piedra-900 hover:file:bg-piedra-200"
                  accept={TIPOS_COMPROBANTE}
                  onChange={evento => {
                    const archivo = evento.target.files?.[0];
                    setErrorArchivo(
                      archivo && archivo.size > MAX_COMPROBANTE_BYTES
                        ? "El comprobante no puede superar los 3 MB."
                        : null,
                    );
                  }}
                />
                <p id="comprobante-ayuda" className="mt-1.5 text-base text-piedra-600">
                  JPG, PNG o PDF, hasta 3 MB. Se guarda de forma privada. Si el envío
                  falla, seleccioná el archivo nuevamente.
                </p>
                {errorArchivo && (
                  <p
                    id="comprobante-archivo-error"
                    role="alert"
                    className="mt-1.5 text-base font-semibold text-oxido-700"
                  >
                    {errorArchivo}
                  </p>
                )}
                {errorCampo("comprobante")}
              </div>
            </>
          )}
          <div>
            <Label htmlFor="notas">
              Observaciones{" "}
              {modo === "pago" ? "(obligatorias para otro medio)" : "(opcional)"}
            </Label>
            <Textarea {...atributos("notas")} defaultValue={estado.valores.notas} />
            {errorCampo("notas")}
          </div>
          <div className="flex flex-col gap-2 border-t border-piedra-200 pt-5 sm:flex-row sm:items-center">
            <Button
              type="submit"
              disabled={Boolean(errorArchivo)}
              className="w-full sm:w-auto"
            >
              {pendiente
                ? "Guardando…"
                : modo === "cuota"
                  ? "Crear cuota"
                  : "Registrar pago"}
            </Button>
            <BotonEnlace href={volver} variant="outline" className="w-full sm:w-auto">
              Cancelar
            </BotonEnlace>
          </div>
        </fieldset>
      </Card>
    </form>
  );
}
