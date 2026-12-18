create table public.gr_catalog_cache (
  scope text primary key check(scope='691GR'),
  observed_at timestamptz not null,
  entries jsonb not null check(jsonb_typeof(entries)='array' and jsonb_array_length(entries)>0)
);
alter table public.gr_catalog_cache enable row level security;
revoke all on public.gr_catalog_cache from public, anon, authenticated;
grant select, insert, update on public.gr_catalog_cache to service_role;
create function public.gr_cache_newer_only() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.observed_at < old.observed_at then return null; end if;
  return new;
end; $$;
revoke all on function public.gr_cache_newer_only() from public,anon,authenticated;
create trigger gr_cache_newer_only before update on public.gr_catalog_cache for each row execute function public.gr_cache_newer_only();
