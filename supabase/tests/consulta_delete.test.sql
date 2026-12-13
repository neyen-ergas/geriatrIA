begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into auth.users (id) values
  ('70000000-0000-4000-8000-000000000099'),
  ('70000000-0000-4000-8000-000000000098');
insert into public.user_access (user_id, role) values
  ('70000000-0000-4000-8000-000000000099', 'admin'),
  ('70000000-0000-4000-8000-000000000098', 'management');
insert into consulta (id, nombre, telefono, estado, visita_fecha, visita_franja) values
  ('70000000-0000-4000-8000-000000000001', 'Cargada por error', '0000000', 'nuevo', null, null),
  ('70000000-0000-4000-8000-000000000002', 'Con visita', '0000000', 'visita_agendada',
    (now() at time zone 'America/Argentina/Buenos_Aires')::date + 9, 'tarde'),
  ('70000000-0000-4000-8000-000000000003', 'Para ingresar', '0000000', 'visita_agendada', '2025-01-01', 'manana');
select actualizado_en as v1 from consulta where id = '70000000-0000-4000-8000-000000000001' \gset
select actualizado_en as v3 from consulta where id = '70000000-0000-4000-8000-000000000003' \gset

select ok(not has_function_privilege('anon', 'public.delete_consulta(uuid,timestamptz)', 'execute'),
  'anon no puede borrar consultas');

set local role authenticated;

select set_config('request.jwt.claim.sub', '70000000-0000-4000-8000-000000000098', true);
select throws_ok(format($$ select delete_consulta('70000000-0000-4000-8000-000000000001', %L) $$, :'v1'),
  '42501', 'permission_denied', 'Gestión no borra consultas');

select set_config('request.jwt.claim.sub', '70000000-0000-4000-8000-000000000099', true);
select throws_ok($$ select delete_consulta('70000000-0000-4000-8000-000000000001', '2000-01-01') $$,
  '40001', 'consulta_changed', 'no borra con una versión vieja');
select throws_ok(format($$ select delete_consulta(gen_random_uuid(), %L) $$, :'v1'),
  'P0002', 'consulta_not_found', 'avisa si la consulta no existe');

select lives_ok(format($$ select delete_consulta('70000000-0000-4000-8000-000000000001', %L) $$, :'v1'),
  'el Administrador borra una consulta cargada por error');

-- Una visita reprogramada deja historial; el borrado lo lleva con la consulta.
select update_consulta('70000000-0000-4000-8000-000000000002',
  (select actualizado_en from consulta where id = '70000000-0000-4000-8000-000000000002'),
  'visita_agendada', 'schedule_visit', null,
  (now() at time zone 'America/Argentina/Buenos_Aires')::date + 10, 'manana');
select lives_ok($$ select delete_consulta('70000000-0000-4000-8000-000000000002',
  (select actualizado_en from consulta where id = '70000000-0000-4000-8000-000000000002')) $$,
  'borra también una consulta con historial de visitas');

select convert_consultation_admission('70000000-0000-4000-8000-000000000003', :'v3',
  '2025-01-01', 100, 10, p_resident_first_name => 'Ficticio', p_resident_last_name => 'Borrado',
  p_resident_dni => 'TEST-BORRADO', p_resident_birth_date => '1940-01-01',
  p_contact_first_name => 'Familiar', p_contact_last_name => 'Prueba',
  p_contact_relationship => 'Familiar', p_contact_phone => '0000000');
select throws_ok($$ select delete_consulta('70000000-0000-4000-8000-000000000003',
  (select actualizado_en from consulta where id = '70000000-0000-4000-8000-000000000003')) $$,
  '23503', 'consulta_converted', 'no borra una consulta que ya ingresó');

reset role;
select is((select count(*) from consulta where id in (
  '70000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000002')), 0::bigint,
  'las consultas borradas ya no están');
select is((select count(*) from visit_events where consultation_id = '70000000-0000-4000-8000-000000000002'),
  0::bigint, 'no quedan visitas huérfanas');
select is((select count(*) from audit_events where table_name = 'consulta' and action = 'delete'
  and record_id = '70000000-0000-4000-8000-000000000001'), 1::bigint, 'la auditoría registra el borrado');

select * from finish();
rollback;
