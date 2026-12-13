import "server-only";

import { createClient } from "@/lib/supabase/server";
import { tienePermiso, type Rol } from "@/lib/permisos";

/**
 * Crea las cuotas mensuales que falten hasta el mes actual, con la cuota
 * mensual y el día de vencimiento de cada estadía activa. La base no duplica
 * meses ni recrea uno anulado, así que se puede llamar en cada visita.
 *
 * Solo corre para quien puede cargar datos. Si falla, la pantalla sigue: el
 * aviso de cuotas sin crear muestra lo que haya quedado pendiente.
 */
export async function generarCuotasPendientes(rol: Rol): Promise<void> {
  if (!tienePermiso(rol, "operational.write")) return;
  try {
    const cliente = await createClient();
    const { error } = await cliente.rpc("generate_due_monthly_charges");
    if (error) console.error("No se pudieron generar las cuotas del mes.", error.code);
  } catch {
    console.error("No se pudieron generar las cuotas del mes.");
  }
}
