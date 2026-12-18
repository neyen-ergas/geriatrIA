/**
 * Modelo compartido del módulo de admisión: tipos y etiquetas que necesitan
 * tanto el servidor como los componentes cliente.
 *
 * Las consultas a la base viven aparte, en `admision-datos.ts`, porque usan
 * la sesión del servidor y no pueden entrar al bundle del navegador.
 *
 * El esquema está documentado en docs/admision-consultas-modelo.md.
 */

export type Consulta = {
  id: string;
  ingreso_id?: string | null;
  creado_en: string;
  actualizado_en: string;
  nombre: string;
  telefono: string;
  momento_llamado: MomentoLlamado;
  mensaje: string | null;
  origen: string;
  estado: Estado;
  notas_internas: string | null;
  visita_fecha: string | null;
  visita_franja: Franja | null;
};

export const ESTADOS = [
  "nuevo",
  "contactado",
  "visita_agendada",
  "ingreso",
  "descartada",
] as const;

export type Estado = (typeof ESTADOS)[number];

export function esEstado(valor: unknown): valor is Estado {
  return ESTADOS.includes(valor as Estado);
}

/**
 * Estados a los que se puede saltar cambiando solo la columna `estado`.
 *
 * `visita_agendada` queda afuera a propósito: llegar ahí exige escribir también
 * `visita_fecha` y `visita_franja`, así que tiene su propia acción.
 */
export const ESTADOS_DIRECTOS = [
  "nuevo",
  "contactado",
  "ingreso",
  "descartada",
] as const satisfies readonly Estado[];

export type EstadoDirecto = (typeof ESTADOS_DIRECTOS)[number];

/** Transiciones directas compartidas por los botones y la validación. */
export const TRANSICIONES: Record<Estado, readonly EstadoDirecto[]> = {
  nuevo: ["contactado", "descartada"],
  contactado: ["nuevo", "descartada"],
  visita_agendada: ["ingreso", "descartada"],
  ingreso: ["contactado"],
  descartada: ["nuevo"],
};

export function esEstadoDirecto(valor: unknown): valor is EstadoDirecto {
  return ESTADOS_DIRECTOS.includes(valor as EstadoDirecto);
}

// `momento_llamado` es el espejo de `momentosLlamado` en `lib/content.ts` de la
// landing y de la restricción CHECK de la tabla. Son dos aplicaciones deployadas
// por separado que no comparten código: agregar un valor obliga a tocar los tres
// lugares. Ver "Contrato compartido con la landing" en el documento del módulo.
export type MomentoLlamado = "manana" | "tarde" | "indistinto";

export const MOMENTOS_LLAMADO: Record<MomentoLlamado, string> = {
  manana: "Mañana (9 a 12 h)",
  tarde: "Tarde (14 a 19 h)",
  indistinto: "Indistinto",
};

/** `visita_franja` solo la escribe el CRM: no existe en la landing. */
export type Franja = "manana" | "tarde";

export const FRANJAS: Record<Franja, string> = {
  manana: "Mañana (9 a 12 h)",
  tarde: "Tarde (14 a 19 h)",
};

export function esFranja(valor: unknown): valor is Franja {
  return valor === "manana" || valor === "tarde";
}

export const ETIQUETAS_ESTADO: Record<Estado, string> = {
  nuevo: "Nueva",
  contactado: "Contactada",
  visita_agendada: "Visita agendada",
  ingreso: "Ingresó",
  descartada: "Descartada",
};

export const COLORES_ESTADO: Record<Estado, string> = {
  nuevo: "border-ocre-300 bg-ocre-100 text-ocre-950",
  contactado: "border-cobalto-200 bg-cobalto-50 text-cobalto-800",
  visita_agendada: "border-ocre-200 bg-white text-ocre-900",
  ingreso: "border-casona-700 bg-casona-700 text-white",
  descartada: "border-piedra-300 bg-piedra-100 text-piedra-700",
};

const fechaLarga = new Intl.DateTimeFormat("es-AR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/**
 * `visita_fecha` es un `date` sin horario. Pasarlo directo a `new Date()` lo
 * interpreta como UTC y en Argentina lo corre un día para atrás.
 */
export function formatearDia(fecha: string): string {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return fechaLarga.format(new Date(anio, mes - 1, dia));
}

/**
 * Una visita agendada para un día que ya pasó sigue en «Visita agendada» hasta
 * que alguien la resuelve. `hoy` es la fecha de Argentina en formato AAAA-MM-DD.
 */
export function visitaPasada(
  consulta: Pick<Consulta, "estado" | "visita_fecha">,
  hoy: string,
): boolean {
  return (
    consulta.estado === "visita_agendada" &&
    Boolean(consulta.visita_fecha) &&
    Boolean(hoy) &&
    (consulta.visita_fecha as string) < hoy
  );
}

/** Desde estos estados se puede registrar el ingreso de la consulta. */
export const ESTADOS_PARA_INGRESO: readonly Estado[] = [
  "contactado",
  "visita_agendada",
  "ingreso",
];

/**
 * Columnas del tablero de Admisión, en el orden en que avanza una consulta.
 * Los títulos coinciden con `ETIQUETAS_ESTADO` para que la consulta se llame
 * igual en el tablero, en su detalle y en la agenda; la ayuda dice qué falta.
 */
export const COLUMNAS_TABLERO: readonly {
  estado: Estado;
  titulo: string;
  ayuda: string;
  vacia: string;
  borde: string;
}[] = [
  {
    estado: "nuevo",
    titulo: "Nuevas",
    ayuda: "Hay que llamarlas.",
    vacia: "No hay consultas para llamar.",
    borde: "border-ocre-300",
  },
  {
    estado: "contactado",
    titulo: "Contactadas",
    ayuda: "Ya hablamos; falta agendar la visita o registrar el ingreso.",
    vacia: "Nadie espera que le agenden la visita.",
    borde: "border-cobalto-200",
  },
  {
    estado: "visita_agendada",
    titulo: "Visita agendada",
    ayuda: "Vienen a conocer la casa.",
    vacia: "No hay visitas agendadas.",
    borde: "border-casona-200",
  },
  {
    estado: "ingreso",
    titulo: "Ingresaron",
    ayuda: "Ya son residentes.",
    vacia: "Todavía no ingresó nadie desde una consulta.",
    borde: "border-casona-300",
  },
  {
    estado: "descartada",
    titulo: "Descartadas",
    ayuda: "No siguieron adelante.",
    vacia: "No hay consultas descartadas.",
    borde: "border-piedra-300",
  },
];
