begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into auth.users (id, email) values
  ('82000000-0000-4000-8000-000000000001', 'admin-borrar@example.invalid'),
  ('82000000-0000-4000-8000-000000000002', 'prueba-borrar@example.invalid'),
  ('82000000-0000-4000-8000-000000000003', 'activa-borrar@example.invalid'),
  ('82000000-0000-4000-8000-000000000004', 'cargo-borrar@example.invalid'),
  ('82000000-0000-4000-8000-000000000005', 'gestion-borrar@example.invalid'),
  ('82000000-0000-4000-8000-000000000006', 'sin-perfil@example.invalid');
insert into user_access (user_id, role, enabled) values
  ('82000000-0000-4000-8000-000000000001', 'admin', true),
  ('82000000-0000-4000-8000-000000000002', 'readonly', false),
  ('82000000-0000-4000-8000-000000000003', 'readonly', true),
  ('82000000-0000-4000-8000-000000000004', 'management', false),
  ('82000000-0000-4000-8000-000000000005', 'management', true);
insert into residents (id, first_name, last_name, dni, birth_date) values
  ('82000000-0000-4000-8000-000000000010', 'Prueba', 'Borrado', 'TEST-BORRAR', '1940-01-01');
insert into admissions (id, resident_id, admitted_at, monthly_fee, due_day) values
  ('82000000-0000-4000-8000-000000000011', '82000000-0000-4000-8000-000000000010', '2025-01-01', 100, 10);
insert into monthly_charges (admission_id, period, due_date, amount_due, created_by) values
  ('82000000-0000-4000-8000-000000000011', '2025-01-01', '2025-01-10', 100,
   '82000000-0000-4000-8000-000000000004');

select ok(not has_function_privilege('anon', 'delete_user_account(uuid,timestamptz)', 'execute'),
  'anon no borra cuentas');
select ok(not has_function_privilege('anon', 'delete_employee(uuid,timestamptz)', 'execute'),
  'anon no borra empleados');

set local role authenticated;

-- Cuentas
select set_config('request.jwt.claim.sub', '82000000-0000-4000-8000-000000000005', true);
select throws_ok(format($$ select delete_user_account('82000000-0000-4000-8000-000000000002', %L) $$,
  (select updated_at from user_access where user_id = '82000000-0000-4000-8000-000000000002')),
  '42501', null, 'Gestión no borra cuentas');

select set_config('request.jwt.claim.sub', '82000000-0000-4000-8000-000000000001', true);
select throws_ok($$ select delete_user_account('82000000-0000-4000-8000-000000000002', '2000-01-01') $$,
  '40001', 'access_changed', 'rechaza una versión vieja');
select throws_ok(format($$ select delete_user_account('82000000-0000-4000-8000-000000000003', %L) $$,
  (select updated_at from user_access where user_id = '82000000-0000-4000-8000-000000000003')),
  '23514', 'account_enabled', 'una cuenta habilitada primero se suspende');
select throws_ok(format($$ select delete_user_account('82000000-0000-4000-8000-000000000001', %L) $$,
  (select updated_at from user_access where user_id = '82000000-0000-4000-8000-000000000001')),
  '42501', 'cannot_delete_own_account', 'no se borra la propia cuenta');
select throws_ok($$ select delete_user_account(gen_random_uuid(), null) $$,
  'P0002', 'account_not_found', 'cuenta inexistente');
select throws_ok(format($$ select delete_user_account('82000000-0000-4000-8000-000000000004', %L) $$,
  (select updated_at from user_access where user_id = '82000000-0000-4000-8000-000000000004')),
  '23503', 'account_has_history', 'una cuenta que cargó cuotas no se borra');
select ok((select count(*) = 1 from user_access where user_id = '82000000-0000-4000-8000-000000000004'),
  'el rechazo no borra nada a medias');

select set_user_access('82000000-0000-4000-8000-000000000002', 'management', false,
  (select updated_at from user_access where user_id = '82000000-0000-4000-8000-000000000002'));
select lives_ok(format($$ select delete_user_account('82000000-0000-4000-8000-000000000002', %L) $$,
  (select updated_at from user_access where user_id = '82000000-0000-4000-8000-000000000002')),
  'borra una cuenta suspendida sin datos, aunque tenga cambios de perfil');
select is((select count(*) from list_user_access() where user_id = '82000000-0000-4000-8000-000000000002'),
  0::bigint, 'deja de aparecer en Accesos');
select lives_ok($$ select delete_user_account('82000000-0000-4000-8000-000000000006', null) $$,
  'borra una cuenta que nunca tuvo perfil');

-- Empleados
select save_employee(null, null, 'Ficticio', 'Prueba', 'TEST-BORRAR-E1', 'Cuidador', '2025-01-01') as empleado \gset
select save_employee(null, null, 'Ficticio', 'Turnos', 'TEST-BORRAR-E2', 'Cuidador', '2025-01-01') as con_turno \gset
select throws_ok(format($$ select delete_employee(%L, (select updated_at from employees where id = %L)) $$,
  :'empleado', :'empleado'), '23514', 'employee_active', 'un empleado activo primero se da de baja');

select set_employee_account('82000000-0000-4000-8000-000000000004',
  (select updated_at from user_access where user_id = '82000000-0000-4000-8000-000000000004'), :'empleado');
select terminate_employee(:'empleado', (select updated_at from employees where id = :'empleado'),
  '2025-02-01', 'Prueba ficticia');

select set_config('request.jwt.claim.sub', '82000000-0000-4000-8000-000000000005', true);
select throws_ok(format($$ select delete_employee(%L, (select updated_at from employees where id = %L)) $$,
  :'empleado', :'empleado'), '42501', null, 'Gestión no borra empleados');

select set_config('request.jwt.claim.sub', '82000000-0000-4000-8000-000000000001', true);
select throws_ok(format($$ select delete_employee(%L, '2000-01-01') $$, :'empleado'),
  '40001', 'employee_changed', 'rechaza una ficha vieja');
select lives_ok(format($$ select delete_employee(%L, (select updated_at from employees where id = %L)) $$,
  :'empleado', :'empleado'), 'borra un empleado dado de baja sin turnos');
select is((select count(*) from employees where id = :'empleado'), 0::bigint, 'la ficha ya no está');
select ok((select employee_id is null and not enabled from user_access
  where user_id = '82000000-0000-4000-8000-000000000004'),
  'su cuenta queda suspendida y sin ficha');

select save_shift(null, :'con_turno', (current_date + 3)::date, 'manana',
  p_request_id := gen_random_uuid()) as turno \gset
reset role;
-- Un turno ya hecho: se fecha en el pasado sin pasar por las reglas de carga.
alter table shifts disable trigger user;
update shifts set shift_date = '2025-01-10' where id = :'turno';
update employees set terminated_at = '2025-02-01', termination_reason = 'Prueba ficticia'
  where id = :'con_turno';
alter table shifts enable trigger user;
set local role authenticated;
select set_config('request.jwt.claim.sub', '82000000-0000-4000-8000-000000000001', true);
select throws_ok(format($$ select delete_employee(%L, (select updated_at from employees where id = %L)) $$,
  :'con_turno', :'con_turno'), '23503', 'employee_has_history',
  'un empleado con turnos queda dado de baja para conservar el historial');
select is((select count(*) from employees where id = :'con_turno'), 1::bigint,
  'el rechazo no borra la ficha');

reset role;
select is((select count(*) from audit_events where table_name = 'employees' and action = 'delete'
  and record_id = :'empleado'), 1::bigint, 'el borrado del empleado queda en la auditoría');
select is((select count(*) from audit_events where table_name = 'user_access' and action = 'delete'
  and record_id = '82000000-0000-4000-8000-000000000002'), 1::bigint,
  'el borrado de la cuenta queda en la auditoría');

select * from finish();
rollback;
