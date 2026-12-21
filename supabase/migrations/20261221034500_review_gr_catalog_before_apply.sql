create function public.apply_gr_catalog_preview(p_courses jsonb,p_before jsonb,p_removed text[]) returns integer
language plpgsql security invoker set search_path='' as $$
declare n int;
begin
  lock table public.courses in share row exclusive mode;
  lock table public.audit_jobs in share row exclusive mode;
  if jsonb_array_length(p_courses)<1 or exists(select 1 from jsonb_array_elements(p_courses) r where r->>'course_group' is distinct from 'GR') then raise exception 'invalid_gr_catalog'; end if;
  if exists(select 1 from public.courses c join jsonb_array_elements(p_courses) r on c.course_id=r->>'course_id' where c.course_group is distinct from 'GR') then raise exception 'protected_group';end if;
  if exists(select 1 from (select course_id,catalog_version from public.courses where active and course_group='GR') c
    full join jsonb_to_recordset(p_before) as b(course_id text,catalog_version text) using(course_id)
    where c.course_id is null or b.course_id is null or c.catalog_version is distinct from b.catalog_version) then raise exception 'catalog_changed_during_sync'; end if;
  if exists(select 1 from public.audit_jobs where status='running' and course_id=any(p_removed)) then raise exception 'catalog_course_running';end if;
  insert into public.courses(course_id,course_code,course_title,course_group,course_credits,faculty,instructor_names,course_url,active,last_seen_at,updated_at,catalog_version)
    select course_id,course_code,course_title,course_group,course_credits,faculty,instructor_names,course_url,true,now(),now(),catalog_version
    from jsonb_populate_recordset(null::public.courses,p_courses)
    on conflict(course_id) do update set course_code=excluded.course_code,course_title=excluded.course_title,course_credits=excluded.course_credits,faculty=excluded.faculty,instructor_names=excluded.instructor_names,course_url=excluded.course_url,active=true,last_seen_at=now(),updated_at=now(),catalog_version=excluded.catalog_version;
  update public.courses set active=false,updated_at=now() where active and course_group='GR' and course_id=any(p_removed);
  get diagnostics n=row_count;
  if n<>cardinality(p_removed) or (select count(*) from public.courses where active and course_group='GR')<>jsonb_array_length(p_courses) then raise exception 'catalog_changed_during_sync'; end if;
  update public.audit_jobs set status='cancelled',last_error='course_removed_from_active_catalog',updated_at=now(),completed_at=now(),lease_expires_at=null where course_id=any(p_removed) and status='queued';
  update public.gr_sheet_sync_outbox set state='superseded',last_error='course_removed_from_active_catalog',updated_at=now(),lease_token=null,lease_until=null where course_id=any(p_removed) and state in ('pending','blocked');
  return n;
end; $$;
revoke all on function public.apply_gr_catalog_preview(jsonb,jsonb,text[]) from public,anon,authenticated;
grant execute on function public.apply_gr_catalog_preview(jsonb,jsonb,text[]) to service_role;