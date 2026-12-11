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
      <h1 className="text-3xl font-bold text-piedra-950">Accesos</h1>
      <p className="mt-2 text-base text-piedra-600">
        Invitá a cada persona con su correo y elegí qué puede ver. Más abajo podés cambiar
        el perfil de una cuenta o suspenderla.
      </p>
      <ul className="my-5 list-disc space-y-2 pl-5 text-sm text-piedra-600">
        <li>
          <strong>Administrador:</strong> todas las secciones, Empleados y Accesos.
        </li>
        <li>
          <strong>Gestión:</strong> consulta y modifica Admisión, Residentes y
          Contabilidad.
        </li>
        <li>
          <strong>Solo lectura:</strong> consulta esas tres secciones sin modificar datos.
        </li>
      </ul>
      <p className="mb-5 text-sm text-piedra-600">
        Los cambios se aplican en el siguiente pedido. Suspender el acceso conserva los
        registros de la persona. Debe quedar al menos un Administrador habilitado.
      </p>
      <FormularioInvitacion />
      <h2 className="mt-8 mb-4 text-xl font-bold text-piedra-950">Cuentas</h2>
      <div className="space-y-4">
        {accesos.map(acceso => (
          <FormularioAcceso
            key={`${acceso.user_id}-${acceso.updated_at}`}
            acceso={acceso}
          />
        ))}
      </div>
    </div>
  );
}
