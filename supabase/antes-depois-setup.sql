-- Galeria Antes e Depois - Alexia Palmas Nail Designer
-- Execute no SQL Editor do projeto Supabase usdcgcgbjvwxcekjbwvv.

create table if not exists public.before_after_gallery (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  before_path text not null,
  after_path text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.before_after_gallery enable row level security;

drop policy if exists "Public can view active before after gallery" on public.before_after_gallery;
create policy "Public can view active before after gallery"
on public.before_after_gallery for select
to anon, authenticated
using (
  is_active = true
  or exists (
    select 1 from public.admin_profiles p
    where p.user_id = auth.uid() and p.active = true
  )
);

drop policy if exists "Admins can insert before after gallery" on public.before_after_gallery;
create policy "Admins can insert before after gallery"
on public.before_after_gallery for insert
to authenticated
with check (
  exists (
    select 1 from public.admin_profiles p
    where p.user_id = auth.uid() and p.active = true
  )
);

drop policy if exists "Admins can update before after gallery" on public.before_after_gallery;
create policy "Admins can update before after gallery"
on public.before_after_gallery for update
to authenticated
using (
  exists (
    select 1 from public.admin_profiles p
    where p.user_id = auth.uid() and p.active = true
  )
)
with check (
  exists (
    select 1 from public.admin_profiles p
    where p.user_id = auth.uid() and p.active = true
  )
);

drop policy if exists "Admins can delete before after gallery" on public.before_after_gallery;
create policy "Admins can delete before after gallery"
on public.before_after_gallery for delete
to authenticated
using (
  exists (
    select 1 from public.admin_profiles p
    where p.user_id = auth.uid() and p.active = true
  )
);

grant select on public.before_after_gallery to anon, authenticated;
grant insert, update, delete on public.before_after_gallery to authenticated;
