-- Execute este arquivo uma única vez no SQL Editor do Supabase do projeto Alexia Palmas.
create table if not exists public.site_content (
  id integer primary key check (id = 1),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
drop policy if exists "Public can read site content" on public.site_content;
create policy "Public can read site content" on public.site_content for select to anon, authenticated using (true);
drop policy if exists "Admins can manage site content" on public.site_content;
create policy "Admins can manage site content" on public.site_content for all to authenticated
using (exists (select 1 from public.admin_profiles p where p.user_id = auth.uid() and p.active = true))
with check (exists (select 1 from public.admin_profiles p where p.user_id = auth.uid() and p.active = true));
insert into public.site_content(id,content) values (1,'{}'::jsonb) on conflict (id) do nothing;
