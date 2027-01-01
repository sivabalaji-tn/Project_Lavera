-- Run once in Supabase SQL Editor on the existing Lavéra project.
alter table public.enquiries add column if not exists product_name text not null default '';
alter table public.announcements add column if not exists animation_style text not null default 'scroll' check (animation_style in ('static','scroll','shimmer','glow'));
alter table public.announcements add column if not exists scroll_speed text not null default 'normal' check (scroll_speed in ('slow','normal','fast'));

create table if not exists public.homepage_offer (
  id text primary key check (id = 'main'),
  enabled boolean not null default false,
  preset text not null default 'emerald',
  title text not null default '',
  description text not null default '',
  image_url text not null default '',
  button_text text not null default 'Explore collection',
  destination text not null default 'collection' check (destination in ('collection','Earrings','Necklaces','Rings','Bracelets')),
  updated_at timestamptz not null default now()
);
alter table public.homepage_offer add column if not exists image_url text not null default '';
alter table public.homepage_offer enable row level security;
drop policy if exists "Public reads enabled offer" on public.homepage_offer;
create policy "Public reads enabled offer" on public.homepage_offer for select to anon, authenticated using (enabled);
drop policy if exists "Admins manage offer" on public.homepage_offer;
create policy "Admins manage offer" on public.homepage_offer for all to authenticated
  using ((select public.is_lavera_admin())) with check ((select public.is_lavera_admin()));
grant select on public.homepage_offer to anon, authenticated;
grant insert, update, delete on public.homepage_offer to authenticated;
