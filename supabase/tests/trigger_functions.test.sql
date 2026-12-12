begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

select ok(not has_function_privilege('anon', 'public.guard_interview()', 'execute'),
  'anon no ejecuta guard_interview por la API');
select ok(not has_function_privilege('authenticated', 'public.guard_interview()', 'execute'),
  'authenticated no ejecuta guard_interview por la API');
select ok(not has_function_privilege('anon', 'public.consulta_tocar_actualizado_en()', 'execute'),
  'anon no ejecuta consulta_tocar_actualizado_en');
select ok(not has_function_privilege('authenticated', 'public.set_updated_at()', 'execute'),
  'authenticated no ejecuta set_updated_at');

-- Los triggers siguen funcionando para quien escribe con permiso.
insert into auth.users (id) values ('96000000-0000-4000-8000-000000000001');
insert into public.user_access (user_id, role)
  values ('96000000-0000-4000-8000-000000000001', 'admin');
select set_config('request.jwt.claim.sub', '96000000-0000-4000-8000-000000000001', true);
set local role authenticated;
select lives_ok($$select save_interview(p_candidate_name := 'Prueba de trigger',
  p_interview_date := '2026-12-12', p_request_id := '96000000-0000-4000-8000-000000000002')$$,
  'guardar una entrevista sigue disparando guard_interview');
reset role;
select is((select created_by from interviews where candidate_name = 'Prueba de trigger'),
  '96000000-0000-4000-8000-000000000001'::uuid, 'el trigger completó quién la creó');

select * from finish();
rollback;
