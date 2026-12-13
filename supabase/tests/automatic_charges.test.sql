begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into auth.users (id) values
  ('31000000-0000-4000-8000-000000000099'),
  ('31000000-0000-4000-8000-000000000098');
insert into public.user_access (user_id, role) values
  ('31000000-0000-4000-8000-000000000099', 'management'),
  ('31000000-0000-4000-8000-000000000098', 'readonly');

select date_trunc('month', (now() at time zone 'America/Argentina/Buenos_Aires')::date)::date
  as mes \gset

insert into residents (id, first_name, last_name, dni, birth_date) values
  ('31000000-0000-4000-8000-000000000001', 'Prueba', 'Activa', 'TEST-AUTO-1', '1940-01-01'),
  ('31000000-0000-4000-8000-000000000003', 'Prueba', 'Sin cuota', 'TEST-AUTO-3', '1940-01-01'),
  ('31000000-0000-4000-8000-000000000005', 'Prueba', 'Baja', 'TEST-AUTO-5', '1940-01-01'),
  ('31000000-0000-4000-8000-000000000007', 'Prueba', 'Vieja', 'TEST-AUTO-7', '1940-01-01');
insert into admissions (id, resident_id, admitted_at, discharged_at, monthly_fee, due_day) values
  ('31000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000001',
    :'mes'::date, null, 1500, 31),
  ('31000000-0000-4000-8000-000000000004', '31000000-0000-4000-8000-000000000003',
    :'mes'::date, null, 0, 10),
  ('31000000-0000-4000-8000-000000000006', '31000000-0000-4000-8000-000000000005',
    '2025-01-10', '2025-06-30', 900, 10),
  ('31000000-0000-4000-8000-000000000008', '31000000-0000-4000-8000-000000000007',
    '2025-03-10', null, 700, 5);

set local role authenticated;
select ok(not has_function_privilege('anon', 'generate_due_monthly_charges()', 'execute'),
  'anon no puede generar cuotas');

select set_config('request.jwt.claim.sub', '', true);
select throws_ok($$ select generate_due_monthly_charges() $$, '42501', null,
  'generar cuotas exige sesión');

select set_config('request.jwt.claim.sub', '31000000-0000-4000-8000-000000000098', true);
select throws_ok($$ select generate_due_monthly_charges() $$, '42501', null,
  'solo lectura no genera cuotas');

select set_config('request.jwt.claim.sub', '31000000-0000-4000-8000-000000000099', true);
select ok(generate_due_monthly_charges() >= 2, 'genera las cuotas que faltan');

select is((select amount_due from monthly_charges
  where admission_id = '31000000-0000-4000-8000-000000000002' and period = :'mes'::date),
  1500::numeric, 'usa la cuota mensual de la estadía');
select is((select due_date from monthly_charges
  where admission_id = '31000000-0000-4000-8000-000000000002' and period = :'mes'::date),
  (:'mes'::date + interval '1 month - 1 day')::date,
  'un día 31 vence el último día en meses cortos');
select is((select created_by from monthly_charges
  where admission_id = '31000000-0000-4000-8000-000000000002'),
  '31000000-0000-4000-8000-000000000099'::uuid, 'registra quién abrió la pantalla');
select is((select count(*) from monthly_charges
  where admission_id = '31000000-0000-4000-8000-000000000004'), 0::bigint,
  'sin cuota mensual no genera nada');
select is((select count(*) from monthly_charges
  where admission_id = '31000000-0000-4000-8000-000000000006'), 0::bigint,
  'una estadía dada de baja no genera cuotas');
select is((select min(period) from monthly_charges
  where admission_id = '31000000-0000-4000-8000-000000000008'), '2026-12-01'::date,
  'no completa meses anteriores a diciembre de 2026');
select is((select due_date from monthly_charges
  where admission_id = '31000000-0000-4000-8000-000000000008' and period = '2026-12-01'),
  '2026-12-05'::date, 'vence el día elegido');
select is((select count(*) from monthly_charges
  where admission_id = '31000000-0000-4000-8000-000000000008'),
  ((extract(year from age(:'mes'::date, '2026-12-01')) * 12
    + extract(month from age(:'mes'::date, '2026-12-01')))::bigint + 1),
  'genera un mes por cada mes desde diciembre de 2026');

select is(generate_due_monthly_charges(), 0, 'volver a abrir no duplica cuotas');

select id as cuota from monthly_charges
  where admission_id = '31000000-0000-4000-8000-000000000002' and period = :'mes'::date \gset
select cancel_monthly_charge(:'cuota', 'Prueba ficticia') as descartado \gset
select is(generate_due_monthly_charges(), 0, 'no vuelve a crear un mes anulado a propósito');

reset role;
update admissions set monthly_fee = 2000
  where id = '31000000-0000-4000-8000-000000000002';
set local role authenticated;
select set_config('request.jwt.claim.sub', '31000000-0000-4000-8000-000000000099', true);
select is((select amount_due from monthly_charges where id = :'cuota'), 1500::numeric,
  'cambiar la cuota mensual no toca cuotas ya creadas');

reset role;
select is((select count(*) from audit_events
  where table_name = 'monthly_charges' and action = 'insert'
    and record_id in (select id from monthly_charges
      where admission_id = '31000000-0000-4000-8000-000000000008')) > 0, true,
  'las cuotas generadas quedan en la auditoría');

select * from finish();
rollback;
