-- Add a separate, idempotent ₹5 app-expense ledger row for each shop-linked Delivered order.
-- Existing customer totals and product prices are not changed.
alter table public.rationsetu_business_entries
  drop constraint if exists rationsetu_business_entries_entry_type_check;

alter table public.rationsetu_business_entries
  add constraint rationsetu_business_entries_entry_type_check
  check (entry_type in ('shop_sale', 'delivery', 'app_expense'));

-- Backfill existing delivered-order ledgers once. The unique order/type index
-- prevents duplicate app-expense accrual if this migration is re-run.
insert into public.rationsetu_business_entries
  (shop_id, entry_type, gross_amount, shopkeeper_amount, platform_amount,
   delivery_person_amount, delivery_platform_amount, source_order_id, note)
select
  sale.shop_id, 'app_expense', 5, 0, 5, 0, 0, sale.source_order_id,
  '₹5 BILJEO app expense per shop-linked delivered order (migration backfill)'
from public.rationsetu_business_entries sale
where sale.entry_type = 'shop_sale'
  and sale.source_order_id is not null
  and not exists (
    select 1
    from public.rationsetu_business_entries fee
    where fee.source_order_id = sale.source_order_id
      and fee.entry_type = 'app_expense'
  )
on conflict (source_order_id, entry_type) do nothing;
