# Build 197 update tracker

Base source: Build 197 commit `4f67a4b94b7257a0cee4a1e1c6c2d12f115edc62`
Working branch: `fix/address-gps-build197`

## Change 1 — Save GPS once per customer address
Status: Implemented in `App.js` on this branch.
- Save GPS coordinates under a normalized key based on customer phone, address, and PIN.
- Reuse the saved coordinates for the same address rather than requesting GPS again.
- Save the additional-address list in UI state only after GPS and profile persistence succeed.
- Not yet built into an APK or runtime-tested on a phone.

## Change 2 — Correct the full accounting system
Status: Issue and required scope recorded; implementation is pending.
- Add the separate ₹5 app expense per shop-linked Delivered order to the Android accounting view and the business ledger/API.
- Keep the existing 97% shopkeeper / 3% BILJEO product-sales split and 90% delivery-person / 10% BILJEO delivery-charge split.
- Reconcile the legacy Web Admin calculation (orders + `rationsetu_shops`) with the newer Android business ledger (`rationsetu_business_*`) so both views do not disagree.
- Add cancellation reason/reporting and refund/return adjustment entries without accruing fees on cancelled orders.
- Preserve customer prices, product details, cart, navigation, order flow, logo artwork, blue theme, package ID, and signing.
- Do not count an order or fee twice.

No APK has been built from these changes yet.
