# SecondLife Figma Make Prompts

Copy only the text inside each block. Counts include spaces and line breaks; headings and fences are excluded. No block exceeds 2,000 characters.

## /buyer — 1961 characters

```text
Build SecondLife /buyer as a high-fidelity responsive marketplace prototype with using Tailwind UI, not presentation slides. Use Tailwind-style emerald/white UI, Inter, cards, status chips, accessible contrast, keyboard focus and 44px touch targets. Show 1440px desktop and 390px mobile layouts; the mobile web UI also runs inside a Kotlin WebView. Use coherent Malaysian dummy data, RM prices and image placeholders. Shared components and clickable navigation; simulated local state only.
Screens: login/register; profile, addresses/default address, notices and deactivation; product grid with search/category/price/condition filters; product detail with seller reputation; wishlist with editable notes; cart with ACTIVE and SAVED_FOR_LATER tabs, quantity edits and seller groups; offer form/status/withdrawal; checkout; simulated payment; order list/detail; tracking; reviews and cases.
Show proposed/accepted price and offer expiry. Acceptance does not reserve stock. Checkout validates selected active lines and creates one order per seller atomically; show complete rollback on stale cart/stock errors. Keep cart at order creation; payment removes only unchanged purchased lines. Each seller order pays independently. Show payment deadline, failure, expiry and eligible unpaid cancellation.
Tracking: PENDING > SHIPPED > IN_TRANSIT > DELIVERED. Show configured cooldown after SHIPPED; only transit is automatic. Enable Confirm Delivery only in transit, then separate Confirm Receipt after delivery. Receipt completes the order; delivery stays DELIVERED. Label internal demo tracking and simulated payment.
Include empty/loading/error states, Out of stock, Offer expired, below-minimum offer, blocked early confirmation and active-order deactivation. Completed orders enable 1-5 rating create/edit/remove. Cases select user/product/order and show status/withdrawal. Provide inline validation, help, cancel dialogs and success feedback. Keep backend jargon out of customer screens.
```

## /seller — 1970 characters

```text
Build SecondLife /seller as a high-fidelity responsive seller workspace with using Tailwind UI, Match /buyer: emerald/white, Inter, Tailwind-style components, rounded cards, labelled chips, accessible contrast/focus and 44px mobile targets. Include 1440px desktop and 390px mobile layouts for browser/Kotlin WebView. Use Malaysian dummy data and RM prices. Clickable navigation and simulated local state only.
Provide login, dashboard, listings, create/edit listing, offers, incoming orders, shipment/tracking, profile/addresses, notices, completed-order reviews and own reports/disputes. Desktop sidebar; mobile cards/navigation. 
Listing table: model, price, condition, physical/reserved/available quantities and AVAILABLE/RESERVED/SOLD/UNAVAILABLE. Form: existing model selector, price, minimum offer, condition, appearance note, stock and listing-enabled toggle. Derived availability/status and reservations are read-only. Reject physical stock below reserved stock; confirm disabling while preserving purchase history.
Offers show product, buyer, amount, deadline and PENDING/ACCEPTED/REJECTED/EXPIRED/WITHDRAWN. Accept/Reject only an unexpired PENDING offer. Acceptance does not reserve inventory. Show result notices and expired-decision errors.
Orders show PENDING/PAID/COMPLETED/CANCELLED, payment and immutable shipping details. Register courier/tracking only for a paid order; edit/cancel delivery registration only before shipment. Mark Shipped requires PAID order and PENDING delivery. Display SHIPPED and configured cooldown; auto-simulate IN_TRANSIT when due. Seller observes buyer delivery/receipt events and cannot confirm them. Delivery stays DELIVERED when the order completes. Label payment and tracking as demonstrations.
Include No listings found, no offers, loading, stock errors, Offer expired, Cannot ship an unpaid order, blocked post-shipment cancellation, confirmation/cancel dialogs and successful updates. Reviews require completed orders and integer 1-5 ratings.
```

## /admin — 1942 characters

```text
Build SecondLife /admin as a high-fidelity desktop-first administration prototype with using Tailwind UI, Match buyer/seller emerald/white branding, Inter, Tailwind-style cards, status chips, accessible contrast/focus. Use a 1440px sidebar layout with search, filters, paginated tables and detail drawers. Use Malaysian dummy data and RM. Clickable navigation and local simulated state only.
Screens: Admin login/access denied; overview with labelled sample KPIs/charts; users; listing moderation; categories; order/payment oversight; delivery timelines; reports/disputes; platform settings; notifications.
Users: inspect role/status, suspend/restore with confirmation. Listings: inspect seller/model/stock and disable violating listings while preserving purchase history. Categories: create/edit/delete with duplicate-name errors and block deletion when a model references the category.
Orders show buyer/seller, purchased items, shipping snapshots, PENDING/PAID/COMPLETED/CANCELLED, simulated payment/refund and delivery detail. Cases show USER_REPORT/PRODUCT_REPORT/ORDER_DISPUTE, reporter, subject, status and linked records. Record resolver, decision and resolution note. For eligible order disputes, authorise a refund amount/reason; payment processing subsequently records the simulated refund. Distinguish authorisation from execution; block duplicate/ineligible refunds. Do not invent a full admin audit trail.
Settings: payment timeout, offer expiration and shipment-to-transit cooldown, each with units, type/range validation, help and Save/Cancel. Explain that changes affect future deadlines; existing deadlines stay unchanged. Display last updater/time. Tracking shows SHIPPED > IN_TRANSIT after cooldown, then separate buyer delivery and receipt; order completion is distinct.
Include empty/loading/no-results, access denied, invalid settings, referenced-category deletion, restricted actions, confirmation dialogs, inline errors and success toasts. 
```
