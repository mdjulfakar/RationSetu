-- Device-bound customer history and unique saved addresses.
-- OTP, customer login, product prices and customer ordering screens are unchanged.
alter table public.orders
  add column if not exists device_key text;

create index if not exists orders_device_key_created_at_idx
  on public.orders(device_key, created_at desc);

create table if not exists public.customer_device_addresses (
  id uuid primary key default gen_random_uuid(),
  device_key text not null,
  address_key text not null,
  address text not null,
  pin_code text not null check (pin_code ~ '^[0-9]{6}$'),
  label text not null default 'सेव पता',
  customer_lat double precision,
  customer_lng double precision,
  created_at timestamptz not null default now(),
  unique(device_key, address_key),
  check (customer_lat is null or (customer_lat >= -90 and customer_lat <= 90)),
  check (customer_lng is null or (customer_lng >= -180 and customer_lng <= 180))
);

create index if not exists customer_device_addresses_device_created_idx
  on public.customer_device_addresses(device_key, created_at);

alter table public.customer_device_addresses enable row level security;
-- Read/write is performed by the Node backend with SUPABASE_SERVICE_ROLE_KEY only.
