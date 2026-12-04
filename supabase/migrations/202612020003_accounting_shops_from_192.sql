-- Bring the #192 server-backed shop/accounting subsystem onto the #175 base.
-- Safe additive migration: does not modify customer product prices or order totals.
create table if not exists public.rationsetu_shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null default '',
  created_at timestamptz not null default now()
);

create unique index if not exists rationsetu_shops_name_lower_uidx
  on public.rationsetu_shops (lower(name));

alter table public.orders
  add column if not exists shop_id uuid
  references public.rationsetu_shops(id) on delete set null;

create index if not exists orders_shop_id_idx
  on public.orders(shop_id);

create table if not exists public.rationsetu_shop_payments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.rationsetu_shops(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  note text not null default '',
  paid_at timestamptz not null default now()
);

create index if not exists rationsetu_shop_payments_shop_paid_idx
  on public.rationsetu_shop_payments(shop_id, paid_at desc);

alter table public.rationsetu_shops enable row level security;
alter table public.rationsetu_shop_payments enable row level security;

-- The Node backend must use SUPABASE_SERVICE_ROLE_KEY. Never expose it in the app/browser.


-- Seed the new shop/accounting list from the three existing #192 Admin shops.
-- This is additive and idempotent; it does not alter the original Business ledger.
insert into public.rationsetu_shops (name, address)
select bs.name, coalesce(bs.address, '')
from public.rationsetu_business_shops bs
where not exists (
  select 1 from public.rationsetu_shops s
  where lower(s.name) = lower(bs.name)
);
