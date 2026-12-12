"use client";

import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { useActionState, useState } from "react";
import {
  Aviso,
  BotonEnlace,
  Button,
  Input,
  Label,
  Select,
  Textarea,
} from "@/components/ui";
import { crearConsultaManual, type ResultadoConsultaManual } from "./actions";

const inicial: ResultadoConsultaManual = {
  error: null,
  duplicadoId: null,
  telefonoDuplicado: null,
};

function Obligatorio() {
  return (
    <span aria-hidden="true" className="text-piedra-700">
      {" "}
      *
    </span>
  );
}

export function FormularioConsultaManual(): React.ReactElement {
  const [estado, enviar, pendiente] = useActionState(crearConsultaManual, inicial);
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [motivo, setMotivo] = useState("");
  const [origen, setOrigen] = useState("telefono");
  const [momento, setMomento] = useState("indistinto");
  const [proximoPaso, setProximoPaso] = useState("llamar");
  const duplicadoVigente =
    estado.duplicadoId && estado.telefonoDuplicado === telefono.replace(/\D/g, "");

  return (
    <form
      action={enviar}
      className="space-y-5 rounded-md border border-piedra-200 bg-white p-5 sm:p-7"
    >
      {estado.error && (
        <Aviso tono="error" titulo={estado.error}>
          {pideRecargar(estado.error) && <BotonRecargar mensaje={estado.error} />}
        </Aviso>
      )}
      {duplicadoVigente && (
        <Aviso
          tono="pendiente"
          titulo="Ya hay una consulta abierta con este teléfono."
          accion={
            <BotonEnlace
              href={`/admision/${estado.duplicadoId}`}
              className="w-full sm:w-auto"
            >
              Abrir la consulta existente
            </BotonEnlace>
          }
        >
          Revisala antes de crear otra, para no dividir la historia de la familia.
        </Aviso>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="consulta-nombre">
            Nombre de quien consulta
            <Obligatorio />
          </Label>
          <Input
            id="consulta-nombre"
            name="nombre"
            value={nombre}
            onChange={evento => setNombre(evento.target.value)}
            required
            maxLength={80}
            autoComplete="name"
            placeholder="Ej.: Ana Pérez"
          />
        </div>
        <div>
          <Label htmlFor="consulta-telefono">
            Teléfono de contacto
            <Obligatorio />
          </Label>
          <Input
            id="consulta-telefono"
            name="telefono"
            type="tel"
            value={telefono}
            onChange={evento => setTelefono(evento.target.value)}
            required
            maxLength={30}
            autoComplete="tel"
            placeholder="Ej.: 11 5555 1234"
            aria-invalid={duplicadoVigente ? true : undefined}
            className="tabular-nums"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="consulta-motivo">
          ¿Qué necesita la familia?
          <Obligatorio />
        </Label>
        <Textarea
          id="consulta-motivo"
          name="motivo"
          value={motivo}
          onChange={evento => setMotivo(evento.target.value)}
          required
          maxLength={1000}
          rows={3}
          placeholder="Una frase alcanza; se puede ampliar después."
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="consulta-origen">Llegó por</Label>
          <Select
            id="consulta-origen"
            name="origen"
            value={origen}
            onChange={evento => setOrigen(evento.target.value)}
          >
            <option value="telefono">Llamada telefónica</option>
            <option value="presencial">Visita presencial</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="consulta-momento">Mejor momento para llamar</Label>
          <Select
            id="consulta-momento"
            name="momento"
            value={momento}
            onChange={evento => setMomento(evento.target.value)}
          >
            <option value="indistinto">Cualquier momento</option>
            <option value="manana">Mañana</option>
            <option value="tarde">Tarde</option>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="consulta-proximo-paso">Próximo paso</Label>
        <Select
          id="consulta-proximo-paso"
          name="proximo_paso"
          value={proximoPaso}
          onChange={evento => setProximoPaso(evento.target.value)}
        >
          <option value="llamar">Llamar a la familia</option>
          <option value="visita">Agendar visita</option>
        </Select>
      </div>
      <p className="text-base text-piedra-600">
        * Campos obligatorios. La consulta quedará en Admisión como nueva.
      </p>

      <div className="flex flex-col gap-3 border-t border-piedra-200 pt-4 sm:flex-row sm:flex-wrap">
        {duplicadoVigente ? (
          <Button
            type="submit"
            name="permitir_duplicado"
            value="si"
            variant="outline"
            disabled={pendiente}
            className="w-full sm:w-auto"
          >
            {pendiente ? "Guardando…" : "Es otra familia: crear igual"}
          </Button>
        ) : (
          <Button type="submit" disabled={pendiente} className="w-full sm:w-auto">
            {pendiente ? "Guardando…" : "Registrar consulta"}
          </Button>
        )}
        <BotonEnlace href="/admision" variant="ghost" className="w-full sm:w-auto">
          Cancelar
        </BotonEnlace>
      </div>
    </form>
  );
}
