-- Borrar para siempre cuentas suspendidas y fichas de empleados dados de baja
-- que nunca cargaron nada, por ejemplo las de prueba. Lo que ya tiene historia
-- (pagos, turnos, entrevistas, cambios hechos por esa cuenta) no se borra: las
-- restricciones de clave foránea lo impiden y la función lo explica. Ambas
-- eliminaciones quedan en audit_events, que no tiene claves foráneas.

create or replace function public.delete_user_account(
  p_user_id uuid,
  p_expected_updated_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_access public.user_access%rowtype;
begin
  -- Mismo candado que set_user_access, para no competir con un cambio de perfil.
  perform pg_catalog.pg_advisory_xact_lock(736194, 1);
  perform public.require_permission('administration');

  if p_user_id = auth.uid() then
    raise exception 'cannot_delete_own_account' using errcode = '42501';
  end if;
  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'account_not_found' using errcode = 'P0002';
  end if;

  select * into v_access from public.user_access where user_id = p_user_id for update;
  if v_access.updated_at is distinct from p_expected_updated_at then
    raise exception 'access_changed' using errcode = '40001';
  end if;
  if v_access.enabled then
    raise exception 'account_enabled' using errcode = '23514';
  end if;

  begin
    -- La historia de la propia cuenta se va con ella; la auditoría la conserva.
    delete from public.access_events where user_id = p_user_id;
    delete from public.employee_account_events where user_id = p_user_id;
    delete from public.user_access where user_id = p_user_id;
    delete from auth.users where id = p_user_id;
  exception when foreign_key_violation then
    raise exception 'account_has_history' using errcode = '23503';
  end;

  return p_user_id;
end;
$$;

comment on function public.delete_user_account(uuid, timestamptz) is
  'Borra para siempre una cuenta suspendida que no cargó datos. Solo Administrador; no permite borrar la propia cuenta.';

revoke all on function public.delete_user_account(uuid, timestamptz) from public, anon;
grant execute on function public.delete_user_account(uuid, timestamptz) to authenticated;

create or replace function public.delete_employee(
  p_id uuid,
  p_expected_updated_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_employee public.employees%rowtype;
begin
  perform public.require_permission('administration');

  select * into v_employee from public.employees where id = p_id for update;
  if not found then
    raise exception 'employee_not_found' using errcode = 'P0002';
  end if;
  if v_employee.updated_at is distinct from p_expected_updated_at then
    raise exception 'employee_changed' using errcode = '40001';
  end if;
  if v_employee.terminated_at is null then
    raise exception 'employee_active' using errcode = '23514';
  end if;

  begin
    -- La cuenta vinculada sigue existiendo, suspendida y sin ficha.
    update public.user_access
    set employee_id = null,
        updated_at = clock_timestamp(),
        updated_by = auth.uid()
    where employee_id = p_id;
    delete from public.employee_account_events
    where employee_id = p_id or previous_employee_id = p_id;
    delete from public.employees where id = p_id;
  exception when foreign_key_violation then
    raise exception 'employee_has_history' using errcode = '23503';
  end;

  return p_id;
end;
$$;

comment on function public.delete_employee(uuid, timestamptz) is
  'Borra para siempre la ficha de un empleado dado de baja sin turnos ni entrevistas. Solo Administrador.';

revoke all on function public.delete_employee(uuid, timestamptz) from public, anon;
grant execute on function public.delete_employee(uuid, timestamptz) to authenticated;
