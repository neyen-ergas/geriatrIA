import { ShieldAlert } from "lucide-react";
import { BotonEnlace, Card } from "@/components/ui";

export default function SinPermiso() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center py-6">
      <Card className="w-full max-w-lg p-5 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-oxido-50 text-oxido-700"
            aria-hidden="true"
          >
            <ShieldAlert className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold break-words text-piedra-950">
              Tu perfil no permite esta operación
            </h1>
            <p className="mt-2 text-base leading-relaxed text-piedra-700">
              Si necesitás otro acceso, consultá al Administrador de la residencia.
            </p>
            <BotonEnlace href="/" className="mt-6 w-full sm:w-auto">
              Volver a Inicio
            </BotonEnlace>
          </div>
        </div>
      </Card>
    </div>
  );
}
