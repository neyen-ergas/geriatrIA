import type { Metadata } from "next";
import { EncabezadoPagina } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { registrarPrimerIngreso } from "./actions";
import { FormularioPrimerIngreso } from "./formulario-primer-ingreso";

export const metadata: Metadata = {
  title: "Nuevo ingreso · geriatrIA",
};

export default async function NuevoIngresoPage() {
  await requerirSesion("operational.write");
  return (
    <div className="mx-auto max-w-4xl">
      <EncabezadoPagina
        volver={{ href: "/residentes", texto: "Volver a residentes" }}
        titulo="Registrar primer ingreso"
        bajada={
          <>
            Los campos marcados con * son obligatorios. Podrás completar la documentación
            y la información médica más adelante.
          </>
        }
      />

      <FormularioPrimerIngreso
        hoy={hoyEnArgentina()}
        formAction={registrarPrimerIngreso}
      />
    </div>
  );
}
