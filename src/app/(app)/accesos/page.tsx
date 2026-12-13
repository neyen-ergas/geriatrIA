import { Users } from "lucide-react";
import { EncabezadoPagina, EstadoVacio } from "@/components/ui";
import { requerirSesion } from "@/lib/auth";
import { listarAccesos } from "@/lib/accesos-datos";
import { FormularioAcceso } from "./formulario-acceso";
import { FormularioInvitacion } from "./formulario-invitacion";

export const metadata = { title: "Accesos · geriatrIA" };

export default async function AccesosPage() {
  await requerirSesion("administration");
  const accesos = await listarAccesos();
  return (
    <div>
      <EncabezadoPagina
        titulo="Accesos"
        bajada="Invitá a cada persona con su correo y elegí qué puede ver. Más abajo podés cambiar el perfil de una cuenta o suspenderla."
      />
      <ul className="my-5 max-w-[70ch] list-disc space-y-2 pl-5 text-base leading-relaxed text-piedra-700">
        <li>
          <strong>Administrador:</strong> todas las secciones, Empleados y Accesos.
        </li>
        <li>
          <strong>Gestión:</strong> consulta y modifica Admisión, Residentes y Pagos.
        </li>
        <li>
          <strong>Solo lectura:</strong> consulta esas tres secciones sin modificar datos.
        </li>
      </ul>
      <p className="mb-5 max-w-[70ch] text-base leading-relaxed text-piedra-700">
        Los cambios se aplican en el siguiente pedido. Suspender el acceso conserva los
        registros de la persona. Una cuenta suspendida que nunca cargó datos, como una de
        prueba, se puede borrar para siempre. Debe quedar al menos un Administrador
        habilitado.
      </p>
      <FormularioInvitacion />
      <h2 className="mt-8 mb-4 text-xl font-bold text-piedra-950">Cuentas</h2>
      {accesos.length === 0 ? (
        <EstadoVacio icono={Users} titulo="Todavía no hay cuentas">
          Cuando invites a una persona, su cuenta aparece acá.
        </EstadoVacio>
      ) : (
        <div className="space-y-4">
          {accesos.map(acceso => (
            <FormularioAcceso
              key={`${acceso.user_id}-${acceso.updated_at}`}
              acceso={acceso}
            />
          ))}
        </div>
      )}
    </div>
  );
}
