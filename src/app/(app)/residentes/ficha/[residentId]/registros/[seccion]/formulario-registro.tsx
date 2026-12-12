"use client";
import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { useActionState } from "react";
import { Aviso, Button, Card, Input, Label, Select, Textarea } from "@/components/ui";
import {
  camposRegistro,
  type EstadoRegistro,
  type SeccionRegistro,
} from "@/lib/registros-residente";
import { TIPOS_COMPROBANTE } from "@/lib/comprobantes";
import { archivarRegistro, guardarRegistro } from "./actions";

export function FormularioRegistro({
  residenteId,
  seccion,
  registroId,
  version,
  iniciales,
  archivar = false,
}: {
  residenteId: string;
  seccion: SeccionRegistro;
  registroId: string;
  version: string | null;
  iniciales: Record<string, string>;
  archivar?: boolean;
}): React.ReactElement {
  const inicial: EstadoRegistro = { valores: iniciales, errores: {}, mensaje: null };
  const accion = archivar
    ? archivarRegistro.bind(null, residenteId, seccion, registroId, version ?? "")
    : guardarRegistro.bind(null, residenteId, seccion, registroId, version);
  const [estado, enviar, pendiente] = useActionState(accion, inicial);
  return (
    <Card className="mt-6 p-5 sm:p-6">
      <form action={enviar}>
        <fieldset disabled={pendiente} className="space-y-4">
          <legend className="sr-only">Datos del registro</legend>
          {archivar ? (
            <div>
              <Label htmlFor="motivo">Motivo del archivo</Label>
              <Textarea
                id="motivo"
                name="motivo"
                required
                rows={3}
                defaultValue={estado.valores.motivo}
                aria-invalid={!!estado.errores.motivo}
                aria-describedby={estado.errores.motivo ? "motivo-error" : undefined}
              />
              {estado.errores.motivo && (
                <p id="motivo-error" className="mt-1.5 text-base text-oxido-700">
                  {estado.errores.motivo}
                </p>
              )}
            </div>
          ) : (
            <>
              {camposRegistro(seccion).map(campo =>
                campo.tipo === "estadia" ? (
                  <input
                    key={campo.nombre}
                    type="hidden"
                    name={campo.nombre}
                    value={iniciales[campo.nombre]}
                  />
                ) : (
                  <div key={campo.nombre}>
                    <Label htmlFor={campo.nombre}>
                      {campo.etiqueta}
                      {campo.opcional ? " (opcional)" : ""}
                    </Label>
                    {campo.tipo === "textarea" ? (
                      <Textarea
                        id={campo.nombre}
                        name={campo.nombre}
                        required={!campo.opcional}
                        rows={4}
                        defaultValue={estado.valores[campo.nombre]}
                        aria-invalid={!!estado.errores[campo.nombre]}
                        aria-describedby={
                          estado.errores[campo.nombre]
                            ? `${campo.nombre}-error`
                            : undefined
                        }
                      />
                    ) : campo.opciones ? (
                      <Select
                        id={campo.nombre}
                        name={campo.nombre}
                        required
                        defaultValue={estado.valores[campo.nombre] || ""}
                        aria-invalid={!!estado.errores[campo.nombre]}
                        aria-describedby={
                          estado.errores[campo.nombre]
                            ? `${campo.nombre}-error`
                            : undefined
                        }
                      >
                        <option value="">Elegí una opción</option>
                        {Object.entries(campo.opciones).map(([valor, etiqueta]) => (
                          <option key={valor} value={valor}>
                            {etiqueta}
                          </option>
                        ))}
                      </Select>
                    ) : (
                      <Input
                        id={campo.nombre}
                        name={campo.nombre}
                        type={campo.tipo || "text"}
                        required={!campo.opcional}
                        min={campo.tipo === "number" ? 1 : undefined}
                        max={campo.tipo === "number" ? 100000 : undefined}
                        step={campo.tipo === "number" ? 1 : undefined}
                        defaultValue={estado.valores[campo.nombre]}
                        aria-invalid={!!estado.errores[campo.nombre]}
                        aria-describedby={
                          estado.errores[campo.nombre]
                            ? `${campo.nombre}-error`
                            : undefined
                        }
                      />
                    )}
                    {estado.errores[campo.nombre] && (
                      <p
                        id={`${campo.nombre}-error`}
                        className="mt-1.5 text-base text-oxido-700"
                      >
                        {estado.errores[campo.nombre]}
                      </p>
                    )}
                  </div>
                ),
              )}
              {seccion === "documentos" && !version && (
                <div>
                  <Label htmlFor="archivo">Archivo JPG, PNG o PDF (hasta 3 MB)</Label>
                  <Input
                    id="archivo"
                    name="archivo"
                    type="file"
                    accept={TIPOS_COMPROBANTE}
                    required
                    className="py-2"
                    aria-invalid={!!estado.errores.archivo}
                    aria-describedby={
                      estado.errores.archivo
                        ? "archivo-error archivo-ayuda"
                        : "archivo-ayuda"
                    }
                  />
                  <p id="archivo-ayuda" className="mt-1.5 text-base text-piedra-600">
                    Si ocurre un error, volvé a seleccionar el archivo.
                  </p>
                  {estado.errores.archivo && (
                    <p id="archivo-error" className="mt-1 text-base text-oxido-700">
                      {estado.errores.archivo}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </fieldset>
        {estado.mensaje && (
          <Aviso
            tono="error"
            titulo={
              archivar
                ? "No se pudo archivar el registro"
                : "No se pudo guardar el registro"
            }
            className="mt-5"
            accion={
              pideRecargar(estado.mensaje) ? (
                <BotonRecargar mensaje={estado.mensaje} />
              ) : undefined
            }
          >
            {estado.mensaje}
          </Aviso>
        )}
        <Button type="submit" disabled={pendiente} className="mt-5 w-full sm:w-auto">
          {pendiente ? "Guardando…" : archivar ? "Confirmar archivo" : "Guardar registro"}
        </Button>
      </form>
    </Card>
  );
}
