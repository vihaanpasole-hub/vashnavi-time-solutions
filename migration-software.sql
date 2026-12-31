begin;
create table public.vts_software(id uuid primary key default gen_random_uuid(),created_at timestamptz not null default now(),name text not null check(length(trim(name)) between 1 and 120),version text not null default '' check(length(version)<=80),platform text not null default '' check(length(platform)<=120),description text not null default '' check(length(description)<=1500),url text not null check(length(url)<=2048 and url ~ '^https://[^/[:space:]]+'));
alter table public.vts_software enable row level security;
revoke all on public.vts_software from public,anon,authenticated;
grant select on public.vts_software to anon,authenticated;
grant insert(name,version,platform,description,url),update(name,version,platform,description,url),delete on public.vts_software to authenticated;
create policy public_downloads on public.vts_software for select to anon,authenticated using(true);
create policy admin_downloads on public.vts_software for all to authenticated using(exists(select 1 from public.vts_admins where id=auth.uid())) with check(exists(select 1 from public.vts_admins where id=auth.uid()));
commit;
