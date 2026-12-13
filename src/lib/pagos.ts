import type { Tables } from "@/types/database";

export const ESTADOS_CUOTA = ["pending", "partial", "paid", "cancelled"] as const;
export type EstadoCuota = (typeof ESTADOS_CUOTA)[number];
export const ETIQUETAS_CUOTA: Record<EstadoCuota, string> = {
  pending: "Pendiente",
  partial: "Parcial",
  paid: "Pagada",
  cancelled: "Anulada",
};
export const COLORES_CUOTA: Record<EstadoCuota, string> = {
  pending: "border-piedra-200 bg-piedra-50 text-piedra-700",
  partial: "border-cobalto-200 bg-cobalto-50 text-cobalto-700",
  paid: "border-casona-200 bg-casona-50 text-casona-700",
  cancelled: "border-piedra-200 bg-piedra-100 text-piedra-500",
};

type SaldoCuota = Pick<
  Tables<"monthly_charge_balances">,
  | "id"
  | "period"
  | "due_date"
  | "amount_due"
  | "paid_amount"
  | "balance"
  | "currency"
  | "payment_status"
  | "is_overdue"
  | "cancelled_reason"
>;
export type Cuota = {
  [Campo in keyof Omit<SaldoCuota, "cancelled_reason" | "payment_status">]: NonNullable<
    SaldoCuota[Campo]
  >;
} & { payment_status: EstadoCuota; cancelled_reason: string | null };

/** La vista genera tipos anulables; un dato incompleto no equivale a saldo cero. */
export function esCuota(valor: SaldoCuota): valor is Cuota {
  return (
    typeof valor.id === "string" &&
    typeof valor.period === "string" &&
    typeof valor.due_date === "string" &&
    typeof valor.currency === "string" &&
    typeof valor.is_overdue === "boolean" &&
    typeof valor.amount_due === "number" &&
    Number.isFinite(valor.amount_due) &&
    typeof valor.paid_amount === "number" &&
    Number.isFinite(valor.paid_amount) &&
    typeof valor.balance === "number" &&
    Number.isFinite(valor.balance) &&
    ESTADOS_CUOTA.some(estado => estado === valor.payment_status)
  );
}

export function formatearImporte(importe: number, moneda: string): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: moneda,
    currencyDisplay: "code",
  }).format(importe);
}

export function formatearFechaPago(fecha: string, periodo = false): string {
  return new Intl.DateTimeFormat("es-AR", {
    ...(periodo
      ? { month: "long" as const }
      : {
          day: "2-digit" as const,
          month: "2-digit" as const,
        }),
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${fecha}T00:00:00Z`));
}

/** Qué lista de cuentas se ve en Pagos. */
export type VistaCuentas = "activos" | "bajas" | "deben";

export function vistaCuentas(valor: unknown): VistaCuentas {
  return valor === "bajas" || valor === "deben" ? valor : "activos";
}

export function enlaceContabilidad(
  pagina: number,
  vista: VistaCuentas | boolean = "activos",
  busqueda = "",
): string {
  const parametros = new URLSearchParams();
  const destino = vista === true ? "bajas" : vista === false ? "activos" : vista;
  if (destino !== "activos") parametros.set("estado", destino);
  if (busqueda) parametros.set("buscar", busqueda);
  if (pagina > 1) parametros.set("pagina", String(pagina));
  const consulta = parametros.toString();
  return `/contabilidad${consulta ? `?${consulta}` : ""}`;
}

/** Contacto al que se llama para cobrar una cuenta. */
export type ContactoCobro = {
  nombre: string;
  relacion: string;
  telefono: string;
  /** Falso si nadie figura como responsable de pago y se muestra otro familiar. */
  responsable: boolean;
};

/** Lo que debe una cuenta, separado entre vencido y por vencer, por moneda. */
export type Cobro = {
  vencido: Record<string, number>;
  porVencer: Record<string, number>;
  contacto: ContactoCobro | null;
};

type SaldoParaCobro = {
  balance: number | null;
  currency: string | null;
  is_overdue: boolean | null;
};
type FamiliarParaCobro = {
  first_name: string;
  last_name: string;
  relationship: string;
  phone: string;
  is_payment_responsible: boolean;
  is_emergency_contact: boolean;
};

/**
 * Suma los saldos de una cuenta y elige a quién llamar: primero el responsable
 * de pago, después el contacto de emergencia y, si no hay ninguno, el primer
 * familiar cargado. Un saldo incompleto no se suma como cero: se ignora la fila
 * y el detalle de la cuenta sigue mostrando la cuota tal como está.
 */
export function resumirCobro(
  saldos: readonly SaldoParaCobro[],
  familiares: readonly FamiliarParaCobro[],
): Cobro {
  const cobro: Cobro = { vencido: {}, porVencer: {}, contacto: null };
  for (const saldo of saldos) {
    if (
      typeof saldo.balance !== "number" ||
      !Number.isFinite(saldo.balance) ||
      saldo.balance <= 0 ||
      !saldo.currency
    )
      continue;
    const destino = saldo.is_overdue ? cobro.vencido : cobro.porVencer;
    destino[saldo.currency] =
      Math.round(((destino[saldo.currency] ?? 0) + saldo.balance) * 100) / 100;
  }
  const elegido =
    familiares.find(familiar => familiar.is_payment_responsible) ??
    familiares.find(familiar => familiar.is_emergency_contact) ??
    familiares[0];
  if (elegido) {
    cobro.contacto = {
      nombre: `${elegido.first_name} ${elegido.last_name}`.trim(),
      relacion: elegido.relationship,
      telefono: elegido.phone,
      responsable: elegido.is_payment_responsible,
    };
  }
  return cobro;
}

export function totalVencido(cobro: Cobro | undefined): number {
  return cobro
    ? Object.values(cobro.vencido).reduce((suma, valor) => suma + valor, 0)
    : 0;
}

export function formatearMontos(montos: Record<string, number>): string {
  return Object.entries(montos)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([moneda, importe]) => formatearImporte(importe, moneda))
    .join(" + ");
}

/** El enlace `tel:` solo admite dígitos y un + inicial. */
export function enlaceTelefono(telefono: string): string | null {
  const limpio = telefono.replace(/[^+\d]/g, "").replace(/(?!^)\+/g, "");
  return /\d{6,}/.test(limpio) ? `tel:${limpio}` : null;
}
