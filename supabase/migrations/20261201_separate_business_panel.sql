-- BILJEO unlimited shop management and business accounting.
-- Separate business tables; customer prices, products, bills and order payloads are unchanged.
create table if not exists public.rationsetu_business_shops (
 id uuid primary key default gen_random_uuid(), shop_number integer not null unique,
 name text not null, address text not null default '', is_active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.rationsetu_business_shops drop constraint if exists rationsetu_business_shops_shop_number_check;

create table if not exists public.rationsetu_business_rate_items (
 id uuid primary key default gen_random_uuid(), shop_id uuid not null references public.rationsetu_business_shops(id) on delete restrict,
 name text not null, unit text not null default '', price numeric(12,2) not null check(price>=0),
 is_active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.rationsetu_business_entries (
 id uuid primary key default gen_random_uuid(), shop_id uuid not null references public.rationsetu_business_shops(id) on delete restrict,
 entry_type text not null check(entry_type in ('shop_sale','delivery')), gross_amount numeric(12,2) not null check(gross_amount>0),
 shopkeeper_amount numeric(12,2) not null default 0, platform_amount numeric(12,2) not null default 0,
 delivery_person_amount numeric(12,2) not null default 0, delivery_platform_amount numeric(12,2) not null default 0,
 source_order_id uuid, note text not null default '', entry_date timestamptz not null default now(), created_at timestamptz not null default now()
);
alter table public.rationsetu_business_entries add column if not exists source_order_id uuid;
create unique index if not exists rationsetu_business_entries_order_type_uidx on public.rationsetu_business_entries(source_order_id,entry_type);

create table if not exists public.rationsetu_business_order_links (
 order_id uuid primary key, shop_id uuid not null references public.rationsetu_business_shops(id) on delete restrict,
 created_at timestamptz not null default now()
);
create table if not exists public.rationsetu_business_settlements (
 id uuid primary key default gen_random_uuid(), shop_id uuid not null references public.rationsetu_business_shops(id) on delete restrict,
 amount numeric(12,2) not null check(amount>0), note text not null default '',
 entry_date timestamptz not null default now(), created_at timestamptz not null default now()
);
create index if not exists rationsetu_business_rates_shop_idx on public.rationsetu_business_rate_items(shop_id);
create index if not exists rationsetu_business_entries_shop_date_idx on public.rationsetu_business_entries(shop_id,entry_date desc);
create index if not exists rationsetu_business_settlements_shop_date_idx on public.rationsetu_business_settlements(shop_id,entry_date desc);
insert into public.rationsetu_business_shops(shop_number,name) values(1,'दुकान 1'),(2,'दुकान 2'),(3,'दुकान 3') on conflict(shop_number) do nothing;
