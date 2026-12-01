-- RationSetu: persistent admin shop directory
-- Run once in Supabase Dashboard > SQL Editor.
create table if not exists public.rationsetu_shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null default '',
  created_at timestamptz not null default now()
);

create unique index if not exists rationsetu_shops_name_lower_uidx
  on public.rationsetu_shops (lower(name));

alter table public.rationsetu_shops enable row level security;

-- The backend accesses this table using SUPABASE_SERVICE_ROLE_KEY.
-- Do not expose the service-role key in the browser or mobile app.
