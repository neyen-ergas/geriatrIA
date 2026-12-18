"use client";
import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { Aviso, Button, Card, Input, Label, Select, Textarea } from "@/components/ui";
import {
  camposRegistro,
  type EstadoRegistro,
  type SeccionRegistro,
} from "@/lib/registros-residente";
import { TIPOS_DOCUMENTO } from "@/lib/documentos";
import { cargarDocumento } from "@/lib/documentos-navegador";
import { archivarRegistro, guardarRegistro } from "./actions";

export function FormularioRegistro({
  residenteId,
  seccion,
  registroId,
  version,
  iniciales,
  archivar = false,
  tieneArchivo = false,
}: {
  residenteId: string;
  seccion: SeccionRegistro;
  registroId: string;
  version: string | null;
  iniciales: Record<string, string>;
  archivar?: boolean;
  /** Si el documento que se edita ya tiene un archivo adjunto. */
  tieneArchivo?: boolean;
}): React.ReactElement {
  const inicial: EstadoRegistro = { valores: iniciales, errores: {}, mensaje: null };
  const accion = archivar
    ? archivarRegistro.bind(null, residenteId, seccion, registroId, version ?? "")
    : guardarRegistro.bind(null, residenteId, seccion, registroId, version);
  const [estado, enviar, guardando] = useActionState(accion, inicial);
  const [cargando, setCargando] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const pendiente = guardando || cargando;
  const conArchivo = seccion === "documentos" && !archivar;
  const errorArchivo = errorCarga ?? estado.errores.archivo;

  // El archivo va directo del navegador al almacenamiento; el formulario solo
  // manda la ruta. Así una foto o un PDF grande no choca con el límite del
  // servidor.
  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    if (!conArchivo) return;
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const archivo = datos.get("archivo");
    datos.delete("archivo");
    setErrorCarga(null);
    if (archivo instanceof File && archivo.size > 0) {
      setCargando(true);
      const carga = await cargarDocumento(residenteId, archivo);
      setCargando(false);
      if (!carga.ok) {
        setErrorCarga(carga.error);
        return;
      }
      datos.set("archivo_ruta", carga.ruta);
    }
    startTransition(() => enviar(datos));
  }

  return (
    <Card className="mt-6 p-5 sm:p-6">
      <form action={enviar} onSubmit={alEnviar}>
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
              {conArchivo && (
                <div>
                  <Label htmlFor="archivo">
                    {!version
                      ? "Archivo (opcional)"
                      : tieneArchivo
                        ? "Reemplazar el archivo (opcional)"
                        : "Adjuntar el archivo (opcional)"}
                  </Label>
                  <Input
                    id="archivo"
                    name="archivo"
                    type="file"
                    accept={TIPOS_DOCUMENTO}
                    className="py-2"
                    aria-invalid={!!errorArchivo}
                    aria-describedby={
                      errorArchivo ? "archivo-error archivo-ayuda" : "archivo-ayuda"
                    }
                  />
                  <p id="archivo-ayuda" className="mt-1.5 text-base text-piedra-600">
                    Foto del celular (JPG, PNG o HEIC) o PDF, hasta 10 MB. Las fotos
                    grandes se achican solas.{" "}
                    {!version
                      ? "Si todavía no lo tenés, guardá el documento y adjuntalo después."
                      : tieneArchivo
                        ? "Si no elegís nada, se conserva el archivo actual."
                        : ""}
                  </p>
                  {errorArchivo && (
                    <p id="archivo-error" className="mt-1 text-base text-oxido-700">
                      {errorArchivo}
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
          {cargando
            ? "Cargando el archivo…"
            : guardando
              ? "Guardando…"
              : archivar
                ? "Confirmar archivo"
                : "Guardar registro"}
        </Button>
      </form>
    </Card>
  );
}
