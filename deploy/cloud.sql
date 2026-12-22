-- Run once in a fresh project after creating one confirmed Auth user.
begin;
create table public.yoru_state(
 owner uuid primary key references auth.users(id) on delete cascade,
 rev integer not null default 0,
 data jsonb not null default '{}'::jsonb
);
alter table public.yoru_state enable row level security;
revoke all on public.yoru_state from public, anon, authenticated;
grant select, update(rev,data) on public.yoru_state to authenticated;
create policy own_library on public.yoru_state for all to authenticated
 using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
insert into public.yoru_state(owner) values ((select id from auth.users where email_confirmed_at is not null));
commit;
