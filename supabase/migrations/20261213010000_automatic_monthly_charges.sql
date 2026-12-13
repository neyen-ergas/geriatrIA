-- Cuotas automáticas: cada estadía activa con cuota mensual mayor a cero tiene
-- su cuota de cada mes sin que nadie la cree a mano. El importe es la cuota
-- mensual vigente de la estadía y el vencimiento es su día de vencimiento,
-- ajustado al último día en los meses más cortos.
--
-- La aplicación llama a esta función al abrir Inicio y Pagos. Es idempotente:
-- nunca duplica un mes y nunca vuelve a crear un mes que ya tuvo una cuota,
-- aunque esté anulada, para respetar una anulación hecha a propósito.
--
-- Los meses anteriores a diciembre de 2026 no se generan: hasta entonces las
-- cuotas se creaban a mano y completar meses viejos sorprendería con deudas
-- que nadie cargó.
create or replace function public.generate_due_monthly_charges()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_current_month date := date_trunc(
    'month',
    (now() at time zone 'America/Argentina/Buenos_Aires')::date
  )::date;
  v_created integer;
begin
  perform public.require_permission('operational.write');
  if v_user_id is null then
    raise exception 'authentication_required' using errcode = '42501';
  end if;

  insert into public.monthly_charges (
    admission_id,
    period,
    due_date,
    amount_due,
    currency,
    created_by
  )
  select
    a.id,
    meses.period,
    meses.period + (
      least(
        a.due_day,
        extract(day from (meses.period + interval '1 month - 1 day'))::integer
      ) - 1
    ),
    a.monthly_fee,
    a.currency,
    v_user_id
  from public.admissions a
  cross join lateral (
    select serie::date as period
    from generate_series(
      greatest(date_trunc('month', a.admitted_at)::date, date '2026-12-01'),
      v_current_month,
      interval '1 month'
    ) as serie
  ) meses
  where a.discharged_at is null
    and a.monthly_fee > 0
    and not exists (
      select 1
      from public.monthly_charges c
      where c.admission_id = a.id
        and c.period = meses.period
    )
  on conflict (admission_id, period) where cancelled_at is null do nothing;

  get diagnostics v_created = row_count;
  return v_created;
end;
$$;

comment on function public.generate_due_monthly_charges() is
  'Crea las cuotas que faltan desde diciembre de 2026 hasta el mes actual para las estadías activas, con la cuota mensual y el día de vencimiento de cada estadía. No repite meses que ya tuvieron cuota, ni siquiera anulada.';

revoke all on function public.generate_due_monthly_charges() from public;
revoke all on function public.generate_due_monthly_charges() from anon;
grant execute on function public.generate_due_monthly_charges() to authenticated;
