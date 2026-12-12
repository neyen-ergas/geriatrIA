import { Construction } from "lucide-react";
import { EstadoVacio } from "@/components/ui";

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <div>
      <h1 className="text-3xl font-bold break-words text-piedra-950">{title}</h1>
      <EstadoVacio
        icono={Construction}
        titulo="Todavía no hay nada acá"
        className="mt-6"
      />
    </div>
  );
}
