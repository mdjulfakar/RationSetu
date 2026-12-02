# Build 197 update tracker

Base source: Build 197 commit `4f67a4b94b7257a0cee4a1e1c6c2d12f115edc62`
Working branch: `fix/address-gps-build197`

## Change 1 — Save and reuse GPS once per customer address
Status: Source code updated.
- Profile/additional-address save uses a normalized phone + address + PIN key to save GPS once.
- Order placement now calls the same helper, so the selected address reuses its saved GPS coordinates; it requests GPS only when no valid saved coordinates exist.
- Address/profile UI state is committed only after GPS and profile persistence succeed.
- Phone runtime test still required.

## Change 2 — Correct the accounting ledger
Status: Source code and migration added; migration must be applied to Supabase before deployment.
- Each shop-linked order entering Delivered creates one idempotent `app_expense` entry of ₹5, using the existing unique (source_order_id, entry_type) key.
- Existing shop-linked delivered orders are backfilled by migration `supabase/migrations/202612020004_app_expense_ledger.sql`.
- Android accounting summary shows app expense separately and includes it in shop outstanding.
- Web Admin separate business panel shows app expense separately; existing legacy accounts view already computes ₹5 per shop-linked Delivered order.
- Existing 97%/3% product split and 90%/10% delivery split remain unchanged.
- Cancelled-before-delivery orders do not accrue entries. Delivered-then-cancelled/refund reversal adjustments are not yet implemented and require a separate agreed ledger treatment before claiming full refund/return accounting is complete.

## Change 3 — Automatic order-status refresh every 15 seconds
Status: Source code updated in Android Admin and Web Admin.
- Customer My Orders screen already polls every 15 seconds.
- Android Admin screen now polls admin orders every 15 seconds while the Admin screen is open; overlapping refreshes are blocked.
- Web Admin Orders tab now polls every 15 seconds while the tab is open and page is visible; overlapping refreshes are blocked and polling stops when another tab is selected.

## Preserved scope
- No customer product prices, product names/details, cart, customer navigation/order flow, logo artwork, blue theme, package ID, or signing files were intentionally changed.
- Shop management code and existing shop screens were not modified in this batch.

## Verification and release status
- GitHub source writes were fetched back and verified for the edited files.
- No phone runtime test or APK build has been performed.
- Apply the new Supabase migration before deploying the updated backend.
- Release signing must be verified against the user's existing keystore before producing a final APK; do not generate a new keystore.
