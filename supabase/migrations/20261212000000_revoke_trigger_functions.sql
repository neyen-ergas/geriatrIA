-- Las funciones de trigger no se llaman por la API: Postgres no revisa EXECUTE al
-- dispararlas, solo al crear el trigger. Quedaban expuestas como /rpc/... (el
-- asesor de seguridad de Supabase marcaba guard_interview, que es SECURITY
-- DEFINER, como ejecutable sin sesión). Se cierran sin cambiar ningún trigger.
begin;

revoke all on function public.guard_interview() from public, anon, authenticated;
revoke all on function public.consulta_tocar_actualizado_en() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;

commit;
