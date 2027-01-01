-- Run once in the Supabase SQL Editor for the existing Lavéra project.
alter table public.enquiries add column if not exists product_name text not null default '';
alter table public.enquiries add column if not exists priority text not null default 'normal'
  check (priority in ('normal', 'immediate'));
