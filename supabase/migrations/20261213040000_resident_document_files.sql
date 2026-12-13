-- Documentos de la ficha: el archivo pasa a ser opcional, se puede adjuntar o
-- reemplazar después de crear el documento, se aceptan fotos HEIC/HEIF del
-- celular y el límite sube a 10 MB (la carga va directo del navegador al
-- almacenamiento, sin pasar por el límite de Vercel). docs/ficha-integral.md.
--
-- Recuperación: el código anterior sigue funcionando con este esquema. Para
-- volver atrás hay que reponer la definición de save_resident_record de
-- 20260914040000_resident_records.sql, la política de carga y el bucket, y
-- solo se puede volver a exigir file_path cuando no haya documentos sin archivo.
begin;

alter table public.resident_documents alter column file_path drop not null;

create or replace function public.save_resident_record(
  p_section text, p_resident_id uuid, p_id uuid,
  p_values jsonb default '{}'::jsonb,
  p_expected_updated_at timestamptz default null, p_archive_reason text default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_fields text[];
  v_previous jsonb;
  v_typed jsonb;
  v_columns text;
  v_select text;
  v_assign text;
  v_now timestamptz;
begin
  perform public.require_permission('operational.write');
  v_fields := public.resident_record_fields(p_section);
  if v_fields is null or p_id is null or p_resident_id is null or p_values is null
    or jsonb_typeof(p_values) <> 'object' then
    raise exception 'invalid_resident_record' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_object_keys(p_values) k where not k = any(v_fields)) then
    raise exception 'invalid_record_field' using errcode = '22023';
  end if;
  perform 1 from public.residents where id = p_resident_id for update;
  if not found then raise exception 'resident_not_found' using errcode = 'P0002'; end if;
  -- Nombres de tablas/campos proceden exclusivamente de la lista cerrada anterior.
  execute format('select to_jsonb(t) from public.%I t where id = $1 for update', p_section)
    into v_previous using p_id;
  if v_previous is not null then
    if (v_previous->>'resident_id')::uuid <> p_resident_id then
      raise exception 'resident_record_not_found' using errcode = 'P0002';
    end if;
    if (v_previous->>'updated_at')::timestamptz is distinct from p_expected_updated_at then
      raise exception 'resident_record_changed' using errcode = '40001';
    end if;
    if v_previous->>'archived_at' is not null then
      raise exception 'resident_record_archived' using errcode = '23514';
    end if;
  elsif p_expected_updated_at is not null or p_archive_reason is not null then
    raise exception 'resident_record_not_found' using errcode = 'P0002';
  end if;
  v_now := greatest(clock_timestamp(), (v_previous->>'updated_at')::timestamptz + interval '1 microsecond');
  if p_archive_reason is not null then
    if nullif(btrim(p_archive_reason),'') is null then
      raise exception 'archive_reason_required' using errcode = '23514';
    end if;
    execute format('update public.%I set archived_at=$1, archived_reason=$2, updated_at=$1, updated_by=$3 where id=$4', p_section)
      using v_now, btrim(p_archive_reason), auth.uid(), p_id;
    return p_id;
  end if;
  execute format('select to_jsonb(jsonb_populate_record(null::public.%I, $1))', p_section)
    into v_typed using p_values;
  if p_section = 'inventory_items' then
    if not exists (select 1 from public.admissions where id = (v_typed->>'admission_id')::uuid
      and resident_id = p_resident_id and (v_typed->>'received_on')::date >= admitted_at) then
      raise exception 'inventory_admission_mismatch' using errcode = '23514';
    end if;
    if v_previous is not null and v_previous->>'admission_id' is distinct from v_typed->>'admission_id' then
      raise exception 'inventory_admission_immutable' using errcode = '23514';
    end if;
    if (v_typed->>'received_on')::date > (current_timestamp at time zone 'America/Argentina/Buenos_Aires')::date
      or (v_typed->>'returned_on')::date > (current_timestamp at time zone 'America/Argentina/Buenos_Aires')::date then
      raise exception 'inventory_future_date' using errcode = '23514';
    end if;
  end if;
  if p_section = 'resident_documents' then
    -- El archivo es opcional y se puede adjuntar o reemplazar después; una vez
    -- adjunto no se puede quitar. El reemplazo queda en la auditoría.
    if v_previous->>'file_path' is not null and v_typed->>'file_path' is null then
      raise exception 'document_file_required' using errcode = '23514';
    end if;
    if v_typed->>'file_path' is not null
      and v_typed->>'file_path' is distinct from v_previous->>'file_path' and (
      (storage.foldername(v_typed->>'file_path'))[1] is distinct from auth.uid()::text or
      (storage.foldername(v_typed->>'file_path'))[2] is distinct from p_resident_id::text or
      array_length(storage.foldername(v_typed->>'file_path'),1) is distinct from 2 or
      not exists (select 1 from storage.objects where bucket_id = 'resident-documents' and name = v_typed->>'file_path')
    ) then raise exception 'invalid_resident_document' using errcode = '23514'; end if;
  end if;
  select string_agg(format('%I',f),','), string_agg(format('x.%I',f),','),
    string_agg(format('%I=x.%I',f,f),',') into v_columns,v_select,v_assign from unnest(v_fields) f;
  if v_previous is null then
    execute format('insert into public.%I (id,resident_id,created_by,updated_by,created_at,updated_at,%s)
      select $2,$3,$4,$4,$5,$5,%s from jsonb_populate_record(null::public.%I,$1) x', p_section,v_columns,v_select,p_section)
      using p_values,p_id,p_resident_id,auth.uid(),v_now;
  else
    execute format('update public.%I t set %s,updated_at=$3,updated_by=$4
      from jsonb_populate_record(null::public.%I,$1) x where t.id=$2',p_section,v_assign,p_section)
      using p_values,p_id,v_now,auth.uid();
  end if;
  return p_id;
end;
$$;

update storage.buckets
set file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg','image/png','image/heic','image/heif','application/pdf']
where id = 'resident-documents';

drop policy resident_documents_upload on storage.objects;
create policy resident_documents_upload on storage.objects for insert to authenticated
with check (bucket_id = 'resident-documents' and (select public.has_permission('operational.write'))
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and array_length(storage.foldername(name),1) = 2
  and storage.extension(name) in ('jpg','png','pdf','heic')
  and exists (select 1 from public.residents where id::text = (storage.foldername(name))[2]));

commit;
