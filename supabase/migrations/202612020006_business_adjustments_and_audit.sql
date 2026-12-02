-- Refund/return adjustments and immutable audit trail for the separate business ledger.
create table if not exists public.rationsetu_business_adjustments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.rationsetu_business_shops(id) on delete restrict,
  order_id uuid not null references public.orders(id) on delete restrict,
  adjustment_type text not null check (adjustment_type in ('refund', 'return')),
  product_amount numeric(12,2) not null default 0 check (product_amount >= 0),
  delivery_amount numeric(12,2) not null default 0 check (delivery_amount >= 0),
  shopkeeper_adjustment numeric(12,2) not null default 0 check (shopkeeper_adjustment >= 0),
  platform_adjustment numeric(12,2) not null default 0 check (platform_adjustment >= 0),
  delivery_person_adjustment numeric(12,2) not null default 0 check (delivery_person_adjustment >= 0),
  delivery_platform_adjustment numeric(12,2) not null default 0 check (delivery_platform_adjustment >= 0),
  reason text not null,
  idempotency_key text not null unique,
  created_by text not null default 'admin',
  created_at timestamptz not null default now()
);
create index if not exists rationsetu_business_adjustments_shop_date_idx
  on public.rationsetu_business_adjustments(shop_id, created_at desc);
create index if not exists rationsetu_business_adjustments_order_idx
  on public.rationsetu_business_adjustments(order_id);

create table if not exists public.rationsetu_business_audit_logs (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  entity_type text not null,
  entity_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
create index if not exists rationsetu_business_audit_logs_created_idx
  on public.rationsetu_business_audit_logs(created_at desc);
alter table public.rationsetu_business_adjustments enable row level security;
alter table public.rationsetu_business_audit_logs enable row level security;

create or replace function public.rationsetu_business_audit_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  old_json jsonb;
  new_json jsonb;
  target_id text;
begin
  if tg_op in ('UPDATE', 'DELETE') then old_json := to_jsonb(old); end if;
  if tg_op in ('INSERT', 'UPDATE') then new_json := to_jsonb(new); end if;
  target_id := coalesce(new_json->>'id', old_json->>'id', new_json->>'order_id', old_json->>'order_id');
  insert into public.rationsetu_business_audit_logs(action, entity_type, entity_id, old_data, new_data)
  values (tg_op, tg_table_name, target_id, old_json, new_json);
  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

drop trigger if exists rationsetu_business_adjustments_audit on public.rationsetu_business_adjustments;
create trigger rationsetu_business_adjustments_audit
after insert or update or delete on public.rationsetu_business_adjustments
for each row execute function public.rationsetu_business_audit_trigger();

drop trigger if exists rationsetu_business_settlements_audit on public.rationsetu_business_settlements;
create trigger rationsetu_business_settlements_audit
after insert or update or delete on public.rationsetu_business_settlements
for each row execute function public.rationsetu_business_audit_trigger();

drop trigger if exists rationsetu_business_shops_audit on public.rationsetu_business_shops;
create trigger rationsetu_business_shops_audit
after insert or update or delete on public.rationsetu_business_shops
for each row execute function public.rationsetu_business_audit_trigger();

drop trigger if exists rationsetu_business_order_links_audit on public.rationsetu_business_order_links;
create trigger rationsetu_business_order_links_audit
after insert or update or delete on public.rationsetu_business_order_links
for each row execute function public.rationsetu_business_audit_trigger();

drop trigger if exists rationsetu_business_entries_audit on public.rationsetu_business_entries;
create trigger rationsetu_business_entries_audit
after insert or update or delete on public.rationsetu_business_entries
for each row execute function public.rationsetu_business_audit_trigger();

drop trigger if exists rationsetu_business_rates_audit on public.rationsetu_business_rate_items;
create trigger rationsetu_business_rates_audit
after insert or update or delete on public.rationsetu_business_rate_items
for each row execute function public.rationsetu_business_audit_trigger();
