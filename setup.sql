create table public.vts_admins(id uuid primary key references auth.users on delete cascade);
alter table public.vts_admins enable row level security;
revoke all on public.vts_admins from anon,authenticated;
grant select on public.vts_admins to authenticated;
create policy self on public.vts_admins for select to authenticated using(id=auth.uid());
create table public.enquiries(
id uuid primary key default gen_random_uuid(),
created_at timestamptz default now(),
customer text not null check(length(trim(customer)) between 1 and 100),
phone text not null check(length(phone)<=16 and phone ~ '^[0-9 ]+$' and length(replace(phone,' ',''))>=10),
details text not null check(length(trim(details)) between 1 and 1000),
status text not null default 'New' check(status in ('New','Contacted','Closed')));
alter table public.enquiries enable row level security;
revoke all on public.enquiries from anon,authenticated;
grant insert(customer,phone,details) on public.enquiries to anon,authenticated;
grant select,update(status) on public.enquiries to authenticated;
create policy submit on public.enquiries for insert to anon,authenticated with check(status='New');
create policy manage on public.enquiries for all to authenticated using(exists(select from public.vts_admins where id=auth.uid()));

begin;
create table public.vts_products (
id uuid primary key default gen_random_uuid(), created_at timestamptz not null default clock_timestamp(),
name text not null check(length(trim(name)) between 1 and 120),category text not null check(category in ('Attendance','Access control')),
description text not null default '' check(length(description)<=1500),price numeric(12,2) check(price>=0 and price<10000000000),
photo text not null check(photo in ('0','1','2','3') or (length(photo) between 30 and 600000 and photo like 'data:image/jpeg;base64,/9j/%')));
alter table public.vts_products enable row level security;
revoke all on public.vts_products from public,anon,authenticated;
grant select on public.vts_products to anon,authenticated;
grant insert(name,category,description,price,photo),update(name,category,description,price,photo),delete on public.vts_products to authenticated;
create policy catalogue on public.vts_products for select to anon,authenticated using(true);
create policy manage_products on public.vts_products for all to authenticated using(exists(select 1 from public.vts_admins where id=auth.uid())) with check(exists(select 1 from public.vts_admins where id=auth.uid()));
insert into public.vts_products(name,category,description,photo) values
('Door access keypads','Access control','Control entry to staff rooms or restricted areas. Ask about PIN and fingerprint options for your doors.','3'),
('Contactless card readers','Access control','Give staff access to selected doors with a tap of an ID card. Ask about compatibility with your existing cards.','2'),
('Face recognition terminals','Attendance','Let staff check in without touching a scanner. Useful when many people arrive at the same time.','1'),
('Fingerprint attendance machines','Attendance','Employees clock in and out with a finger scan. A practical choice for tracking shifts at a shared entrance.','0');
commit;
