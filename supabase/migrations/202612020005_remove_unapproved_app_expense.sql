-- Revert the unapproved ₹5-per-order app expense.
-- Product commission remains 3% of product sales; delivery commission remains 10% of delivery charges.
-- Remove only rows created by the unapproved BILJEO app-expense change.
delete from public.rationsetu_business_entries
where entry_type = 'app_expense'
  and note like '₹5 BILJEO app expense per shop-linked delivered order%';

alter table public.rationsetu_business_entries
  drop constraint if exists rationsetu_business_entries_entry_type_check;

alter table public.rationsetu_business_entries
  add constraint rationsetu_business_entries_entry_type_check
  check (entry_type in ('shop_sale', 'delivery'));
