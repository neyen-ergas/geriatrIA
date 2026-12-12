import { PantallaAcceso } from "@/components/pantalla-acceso";
import { BotonEnlace } from "@/components/ui";

export default function NoEncontrado(): React.ReactElement {
  return (
    <PantallaAcceso
      titulo="No encontramos esta página"
      bajada="El enlace puede estar incompleto o el registro ya no está disponible."
    >
      <BotonEnlace href="/" size="lg" className="w-full">
        Volver al inicio
      </BotonEnlace>
    </PantallaAcceso>
  );
}
