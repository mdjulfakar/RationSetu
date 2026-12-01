-- Real shop-wise accounting: link each order to one shop and keep payments on the server.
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

alter table public.rationsetu_shop_payments enable row level security;

-- The backend uses SUPABASE_SERVICE_ROLE_KEY; never expose that key in the browser.
