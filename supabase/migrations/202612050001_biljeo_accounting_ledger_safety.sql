-- BILJEO ledger hardening. Additive only: customer orders, product prices and bills are unchanged.
alter table public.rationsetu_business_entries
  add column if not exists app_fee_amount numeric(12,2) not null default 0;

alter table public.rationsetu_business_entries
  add column if not exists weight_surcharge_amount numeric(12,2) not null default 0;

alter table public.rationsetu_business_entries
  drop constraint if exists rationsetu_business_entries_entry_type_check;

alter table public.rationsetu_business_entries
  add constraint rationsetu_business_entries_entry_type_check
  check (entry_type in ('shop_sale', 'delivery', 'app_fee'));

alter table public.rationsetu_business_order_links
  add column if not exists assignment_source text not null default 'legacy';

alter table public.rationsetu_business_order_links
  drop constraint if exists rationsetu_business_order_links_assignment_source_check;

alter table public.rationsetu_business_order_links
  add constraint rationsetu_business_order_links_assignment_source_check
  check (assignment_source in ('legacy', 'manual', 'single_shop_auto'));

create index if not exists rationsetu_business_entries_order_idx
  on public.rationsetu_business_entries(source_order_id);

-- Keep legacy assignments marked as unverified. Admin must confirm the correct shop.
-- No historical ledger rows or payments are silently moved by this migration.
