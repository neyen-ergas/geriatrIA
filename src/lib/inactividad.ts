/** Tiempos del cierre por inactividad. Una computadora compartida no queda abierta. */
export const MINUTOS_AVISO = 25;
export const MINUTOS_CIERRE = 30;
export const CLAVE_ULTIMA_ACTIVIDAD = "geriatria:ultima-actividad";

const MINUTO = 60_000;

export type EtapaInactividad = "activa" | "aviso" | "cierre";

export function etapaInactividad(
  ahora: number,
  ultimaActividad: number,
): EtapaInactividad {
  const inactivo = ahora - ultimaActividad;
  if (inactivo >= MINUTOS_CIERRE * MINUTO) return "cierre";
  if (inactivo >= MINUTOS_AVISO * MINUTO) return "aviso";
  return "activa";
}

/** Minutos enteros que faltan para el cierre, nunca menos de 1 mientras dura el aviso. */
export function minutosParaCierre(ahora: number, ultimaActividad: number): number {
  const restante = MINUTOS_CIERRE * MINUTO - (ahora - ultimaActividad);
  return Math.max(1, Math.ceil(restante / MINUTO));
}

/** Lee la última actividad compartida entre pestañas; un valor roto cuenta como ahora. */
export function leerUltimaActividad(valor: string | null, ahora: number): number {
  const numero = Number(valor);
  return Number.isFinite(numero) && numero > 0 && numero <= ahora ? numero : ahora;
}
