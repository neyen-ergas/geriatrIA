-- Admisión: borrar definitivamente una consulta cargada por error.
--
-- Solo el Administrador puede hacerlo, con la versión que ve en pantalla para no
-- borrar una consulta que otra persona acaba de cambiar. Una consulta que ya se
-- convirtió en ingreso no se borra: su vínculo con la estadía es historia
-- clínica y administrativa. El historial de visitas de la consulta se borra con
-- ella; las entrevistas que la mencionaban la pierden como origen y se
-- conservan. La auditoría operativa guarda la fila borrada.

begin;

create function public.delete_consulta(
  p_id uuid,
  p_expected_updated_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_consulta public.consulta%rowtype;
begin
  perform public.require_permission('administration');

  select * into v_consulta
  from public.consulta
  where id = p_id
  for update;

  if not found then
    raise exception 'consulta_not_found' using errcode = 'P0002';
  end if;

  if p_expected_updated_at is distinct from v_consulta.actualizado_en then
    raise exception 'consulta_changed' using errcode = '40001';
  end if;

  if exists (
    select 1 from public.consultation_admissions where consultation_id = p_id
  ) then
    raise exception 'consulta_converted' using errcode = '23503';
  end if;

  delete from public.visit_events where consultation_id = p_id;
  delete from public.consulta where id = p_id;
  return p_id;
end;
$$;

comment on function public.delete_consulta(uuid, timestamptz) is
  'Borra una consulta que no se convirtió en ingreso. Solo Administrador.';

revoke all on function public.delete_consulta(uuid, timestamptz) from public, anon;
grant execute on function public.delete_consulta(uuid, timestamptz) to authenticated;

commit;
