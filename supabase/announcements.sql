-- Run once in Supabase SQL Editor to enable admin-managed homepage marquees.

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) between 1 and 180),
  background_color text not null default '#07392c' check (background_color ~ '^#[0-9A-Fa-f]{6}$'),
  text_color text not null default '#f5e8cf' check (text_color ~ '^#[0-9A-Fa-f]{6}$'),
  text_effect text not null default 'solid' check (text_effect in ('solid', 'rainbow')),
  sort_order integer not null default 10 check (sort_order >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

drop policy if exists "Public can read active announcements" on public.announcements;
create policy "Public can read active announcements" on public.announcements
  for select to anon, authenticated using (is_active);

drop policy if exists "Admins can manage announcements" on public.announcements;
create policy "Admins can manage announcements" on public.announcements
  for all to authenticated using ((select public.is_lavera_admin()))
  with check ((select public.is_lavera_admin()));

grant select on public.announcements to anon, authenticated;
grant insert, update, delete on public.announcements to authenticated;
