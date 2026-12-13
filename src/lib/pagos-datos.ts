import "server-only";

import { createClient } from "@/lib/supabase/server";
import { esCuota, resumirCobro, totalVencido, type Cobro, type Cuota } from "@/lib/pagos";
import { REGISTROS_POR_PAGINA, paginaListado } from "@/lib/paginacion";
import type { Tables } from "@/types/database";
import { filtroBusquedaPersonas } from "@/lib/busqueda-personas";

export type Cuenta = Pick<
  Tables<"admissions">,
  | "id"
  | "resident_id"
  | "admitted_at"
  | "discharged_at"
  | "monthly_fee"
  | "due_day"
  | "currency"
> & { residents: Pick<Tables<"residents">, "first_name" | "last_name" | "dni"> };

const COLUMNAS_CUENTA = `
  id, resident_id, admitted_at, discharged_at, monthly_fee, due_day, currency,
  residents!inner (first_name, last_name, dni)
`;
const COLUMNAS_CUOTA = `
  id, period, due_date, amount_due, paid_amount, balance,
  currency, payment_status, is_overdue, cancelled_reason
`;

export async function listarCuentas(
  bajas: boolean,
  paginaParam: unknown,
  busqueda = "",
): Promise<{ cuentas: Cuenta[]; total: number; pagina: number }> {
  const supabase = await createClient();
  let conteo = supabase
    .from("admissions")
    .select("id,residents!inner(first_name,last_name,dni)", {
      count: "exact",
      head: true,
    });
  const filtro = filtroBusquedaPersonas(busqueda);
  if (filtro) conteo = conteo.or(filtro, { referencedTable: "residents" });
  const { count, error: errorConteo } = await (bajas
    ? conteo.not("discharged_at", "is", null)
    : conteo.is("discharged_at", null));
  if (errorConteo || count === null) {
    throw new Error("No se pudieron contar las cuentas.");
  }
  const pagina = paginaListado(paginaParam, count);
  const inicio = (pagina - 1) * REGISTROS_POR_PAGINA;
  let consulta = supabase.from("admissions").select(COLUMNAS_CUENTA);
  if (filtro) consulta = consulta.or(filtro, { referencedTable: "residents" });
  const { data, error } = await (
    bajas ? consulta.not("discharged_at", "is", null) : consulta.is("discharged_at", null)
  )
    .order("residents(last_name)", { ascending: true })
    .order("residents(first_name)", { ascending: true })
    .order("admitted_at", { ascending: false })
    .order("id", { ascending: true })
    .range(inicio, inicio + REGISTROS_POR_PAGINA - 1);
  if (error) throw new Error("No se pudieron leer las cuentas.");
  return { cuentas: data ?? [], total: count, pagina };
}

export async function obtenerCuenta(admissionId: string): Promise<Cuenta | null> {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(admissionId)
  )
    return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("admissions")
    .select(COLUMNAS_CUENTA)
    .eq("id", admissionId)
    .maybeSingle();
  if (error) throw new Error("No se pudo leer la cuenta.");
  return data;
}

export async function listarCuotas(
  admissionId: string,
  paginaParam: unknown,
): Promise<{ cuotas: Cuota[]; total: number; pagina: number }> {
  const supabase = await createClient();
  const { count, error: errorConteo } = await supabase
    .from("monthly_charge_balances")
    .select("id", { count: "exact", head: true })
    .eq("admission_id", admissionId);
  if (errorConteo || count === null) {
    throw new Error("No se pudieron contar las cuotas.");
  }
  const pagina = paginaListado(paginaParam, count);
  const inicio = (pagina - 1) * REGISTROS_POR_PAGINA;
  const { data, error } = await supabase
    .from("monthly_charge_balances")
    .select(COLUMNAS_CUOTA)
    .eq("admission_id", admissionId)
    .order("period", { ascending: false })
    .order("id", { ascending: false })
    .range(inicio, inicio + REGISTROS_POR_PAGINA - 1);
  if (error) throw new Error("No se pudieron leer las cuotas.");
  const cuotas: Cuota[] = [];
  for (const cuota of data ?? []) {
    if (!esCuota(cuota)) throw new Error("No se pudo interpretar una cuota.");
    cuotas.push(cuota);
  }
  return { cuotas, total: count, pagina };
}

export async function obtenerCuota(
  admissionId: string,
  cuotaId: string,
): Promise<Cuota | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cuotaId))
    return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("monthly_charge_balances")
    .select(COLUMNAS_CUOTA)
    .eq("admission_id", admissionId)
    .eq("id", cuotaId)
    .maybeSingle();
  if (error) throw new Error("No se pudo leer la cuota.");
  if (!data) return null;
  if (!esCuota(data)) throw new Error("No se pudo interpretar la cuota.");
  return data;
}

/** Límite de lectura: una residencia tiene decenas de cuentas, no miles. */
const MAXIMO_DEUDORES = 1000;

function enTandas<T>(elementos: readonly T[], tamanio = 50): T[][] {
  const tandas: T[][] = [];
  for (let inicio = 0; inicio < elementos.length; inicio += tamanio) {
    tandas.push(elementos.slice(inicio, inicio + tamanio));
  }
  return tandas;
}

/**
 * Lo que debe cada cuenta y a quién llamar para cobrarla. Lee solo las cuotas
 * con saldo y los familiares de las personas de la página que se muestra.
 */
export async function listarCobros(
  cuentas: readonly Pick<Cuenta, "id" | "resident_id">[],
): Promise<Record<string, Cobro>> {
  if (cuentas.length === 0) return {};
  const supabase = await createClient();
  const [saldos, familiares] = await Promise.all([
    supabase
      .from("monthly_charge_balances")
      .select("admission_id, balance, currency, is_overdue")
      .in(
        "admission_id",
        cuentas.map(cuenta => cuenta.id),
      )
      .gt("balance", 0),
    supabase
      .from("family_contacts")
      .select(
        "resident_id, first_name, last_name, relationship, phone, is_payment_responsible, is_emergency_contact",
      )
      .in("resident_id", [...new Set(cuentas.map(cuenta => cuenta.resident_id))])
      .order("created_at", { ascending: true })
      .order("id", { ascending: true }),
  ]);
  if (saldos.error || familiares.error) {
    throw new Error("No se pudo leer lo que debe cada cuenta.");
  }
  return Object.fromEntries(
    cuentas.map(cuenta => [
      cuenta.id,
      resumirCobro(
        (saldos.data ?? []).filter(saldo => saldo.admission_id === cuenta.id),
        (familiares.data ?? []).filter(
          familiar => familiar.resident_id === cuenta.resident_id,
        ),
      ),
    ]),
  );
}

/**
 * Cuentas con cuotas vencidas sin pagar, activas o finalizadas, de la que más
 * debe a la que menos. Se ordenan acá porque la deuda no es una columna.
 */
export async function listarDeudores(
  paginaParam: unknown,
  busqueda = "",
): Promise<{
  cuentas: Cuenta[];
  cobros: Record<string, Cobro>;
  total: number;
  pagina: number;
}> {
  const supabase = await createClient();
  const { data: vencidas, error: errorVencidas } = await supabase
    .from("monthly_charge_balances")
    .select("admission_id")
    .eq("is_overdue", true)
    .gt("balance", 0)
    .limit(MAXIMO_DEUDORES);
  if (errorVencidas) throw new Error("No se pudieron leer las cuotas vencidas.");
  const ids = [
    ...new Set(
      (vencidas ?? []).flatMap(fila => (fila.admission_id ? [fila.admission_id] : [])),
    ),
  ];
  if (ids.length === 0) return { cuentas: [], cobros: {}, total: 0, pagina: 1 };
  // De a tandas cortas: la lista de ids viaja en la URL del pedido.
  const filtro = filtroBusquedaPersonas(busqueda);
  const tandas = enTandas(ids);
  const lecturas = await Promise.all(
    tandas.map(tanda => {
      let consulta = supabase.from("admissions").select(COLUMNAS_CUENTA).in("id", tanda);
      if (filtro) consulta = consulta.or(filtro, { referencedTable: "residents" });
      return consulta;
    }),
  );
  if (lecturas.some(lectura => lectura.error)) {
    throw new Error("No se pudieron leer las cuentas.");
  }
  const todas = lecturas.flatMap(lectura => lectura.data ?? []);
  const cobros = Object.assign(
    {},
    ...(await Promise.all(enTandas(todas).map(tanda => listarCobros(tanda)))),
  ) as Record<string, Cobro>;
  const ordenadas = [...todas].sort(
    (a, b) =>
      totalVencido(cobros[b.id]) - totalVencido(cobros[a.id]) ||
      a.residents.last_name.localeCompare(b.residents.last_name, "es") ||
      a.residents.first_name.localeCompare(b.residents.first_name, "es") ||
      a.id.localeCompare(b.id),
  );
  const pagina = paginaListado(paginaParam, ordenadas.length);
  const inicio = (pagina - 1) * REGISTROS_POR_PAGINA;
  const cuentas = ordenadas.slice(inicio, inicio + REGISTROS_POR_PAGINA);
  return {
    cuentas,
    cobros: Object.fromEntries(cuentas.map(cuenta => [cuenta.id, cobros[cuenta.id]])),
    total: ordenadas.length,
    pagina,
  };
}
