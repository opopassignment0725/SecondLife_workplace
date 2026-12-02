# SecondLife experimental decisions

Updated: 2026-11-29 (Asia/Kuala_Lumpur). Applies only to refactor-sandbox; does not imply adoption by main. BASELINE.md remains frozen.

| ID | Decision | Status |
|---|---|---|
| E001 | Freeze source commit 2713822948179b8f0aa1ac6ded90dccd9fffc9dc; 19 tables, 127 fields, 29 foreign keys | Confirmed at initialization |
| E002 | Preserve original directory, main, cloud and Render | Active constraint |
| E003 | Inventory workspaces before implementation | Completed |
| E004 | Explain business/backend/diagram/report impact before deleting business functions | Active constraint |
| E005 | Stop on restoration request, inspect scope before destructive rollback, mark experiments abandoned | Active constraint |
| E006 | Standalone /login, role-root redirects, authenticated-only navigation and avatar logout | User approved; implemented; automated checks passed; browser acceptance pending |
| E007 | Remove black banner/global Refresh/footer; apply specified login/register copy and full-width role selector | User approved; implemented; automated checks passed; browser acceptance pending |

E006/E007 impact: frontend presentation and authentication navigation only. Existing login/register APIs and session storage retained. No schema, business function, DFD/UML or formal report changes. No deployment or Git commit created.

Validation: TypeScript, production build, 12 existing workflow tests and new auth/navigation render/history tests passed. Chrome tool connection failed; no claim of completed real-browser or live-account acceptance.

Pending, not adopted: Orders/Delivery consolidation; Buyer Reviews/Cases grouping; shared notifications navigation.

For future decisions record date, authorization, status, route changes, business/API impacts, diagram/report impacts, verification and commit if any. Abandon experimental decisions when restoration is requested, while retaining this audit history.

## E008 - Local login CORS repair (2026-11-29)

User supplied OPTIONS /api/auth/login 400 logs. Local effective settings excluded port 5174. Added explicit http://127.0.0.1:5174 and http://localhost:5174 origins to backend/local/.env, preserving all other values and previous origins. No wildcard, shared settings or Render changes. The already-running backend must be restarted to load this configuration. Live socket probe was blocked by execution permissions; in-process ASGI preflight verification is used instead. Real credential login remains pending.

## E009 - Global header, avatar menu and profile layout (2026-11-29)

User approved implementation for Buyer/Seller/Admin. Implemented larger workplace labels and username hierarchy, identity/Profile/Sign out popover with dividers, removal of sidebar Account, and stacked profile sections without duplicate shortcuts or logout. Profile routes preserve role access checks. Buyer-only address permissions retained; seller/admin see explanatory text. Business APIs, database and frozen baseline unchanged. Automated validation recorded after completion; real-browser verification pending.

E009 validation: TypeScript and production build passed; 12 domain workflow tests and auth/profile rendering/history tests passed, including all role profile routes, stacked sections, Buyer-only address controls and cross-role denial. Browser appearance and actual avatar clicks remain unverified.

## E010 - Buyer Shop presentation and seller statistics

User approved the Shop/detail changes. Implemented and checked; experimental only. Region data remains pending clarification, not approved as a schema expansion.

## Shop revision (2026-11-29)

Buyer header now reads Buyer Marketplace. Shared navigation label is MENU and sidebar branding card is removed. Product listing has no initial count; Search shows the number of matching listings with positive available stock only when a nonblank query exists. Default preserves server order; explicit price sorts remain. Listing cards omit condition/low-stock chips. SOLD and subtle whole-card desaturation apply only when underlying on-hand stock is zero, not when units are merely reserved. Product details show Stock: n (available units) below description. Removed Only n left and Out of stock wording across the active frontend screens; unavailable purchase controls remain disabled.

Seller positive percentage was a frontend constant zero, not a backend average-rating error. Replaced it with Active listings, computed from enabled listings with positive available stock and an active seller. Kept mean rating/review count and existing sales statistic, removed the duplicate aggregate stars and unavailable response-time text. Since uses Member since to match account creation data.

Location requirements (items 5/12) are PENDING USER DECISION: registration and Users have no city/state field; Malaysia was hardcoded. Removed this fake location in detail/cart displays; no guessed city and no schema change. User has been asked whether to defer location while retaining 127 fields or explicitly authorize registration/API/schema/dictionary/ERD changes. Do not mark region requirements complete without that decision and implementation.

Validation: typecheck, build, 12 domain tests and auth/profile/catalog render/history tests passed. Catalog tests cover search availability, sold-versus-reserved state, detail stock and seller statistic labels. No live database or browser visual verification. BASELINE.md, backend and formal design documents unchanged.

## E011 - Required seller region (2026-11-29)

User explicitly requires seller location now, superseding E010 deferral and the experimental 127-field cap. Experimental schema: 19 tables, 128 fields, 29 foreign keys. Frozen BASELINE.md remains 127 fields and unchanged. Users.region varchar(120) stores a publicly displayed state/city. Seller registration/profile save requires trimmed text of 2-120 characters. Legacy accounts and non-sellers may remain NULL; no real locations invented. Existing sellers get a Profile prompt. Product cards and seller detail cards display supplied region. Database row check allows NULL for legacy compatibility; application enforces seller input. No new entities, relations, DFD processes or stores.

Dictionary, DBML, ERD, normalization, project plan, report dictionary and editable UML sources updated. SQL and seed artifacts regenerated for consistency; no rebuild/seed SQL executed. Exported UML images remain old and need re-export before formal report submission. This is experimental adoption only.

Database status: additive migration supabase/migrations/004_seller_region.sql prepared. backend/local/apply_seller_region.py checks that configured target differs from original project database before applying it. Execution returned OperationalError; live application is NOT confirmed. Run the helper from the user's local terminal, then restart backend to refresh schema reflection and load changed code. Do not run destructive setup SQL for this upgrade.

Validation: frontend typecheck/build/tests passed; backend discovery ran 49 entries: 48 passed, foundation module could not load because this environment lacks httpx2. Three new region business tests passed (required input, trimming/public exposure, legacy NULL, seller vs buyer registration). No live database/browser acceptance.

## E012 - Correct runtime schema gate

The region implementation missed Repository.tables(): its hardcoded 127-field check rejected the new 128-field database. Corrected to 128 plus required Users.region, with an actionable migration message. Added tests using real SQLAlchemy metadata to accept the current layout, reject legacy 127, and reject a wrong-column 128 layout. Live logs alone do not establish migration completion. Restart required after this code correction; if the region migration has not passed, apply it first.

## E013 - Buyer shopping flow and dedicated notifications (2026-11-30)

Status: experimental, not adopted by main project. Products heading is Browse items. Wishlist and both cart tabs show category and seller name/public region when supplied. Sold/disabled wishlist listings are muted, labelled Sold and cannot be added; reserved-only items remain Unavailable, not falsely sold. Wishlist removal is solid red; empty notes open editing directly. Cart save/move/remove buttons use filled colours.

Checkout has amber missing-address guidance, a disabled place-order action, and an allowlisted /buyer/profile?redirect=/buyer/checkout return after successful address save. Failed saves remain in the form. Current cart selection stays in the store across navigation. Removed architectural inventory copy and Separate order badge. Quantity remains dynamic. No delivery-fee field exists in the schema; API shipping and legacy frontend constant were zero, so removed fee rows from cart/checkout/order detail without changing payment totals or introducing RM10 charges.

Orders use a single status badge (PAID + PENDING delivery => To ship), View details before dispatch and Track order afterwards, and counted tabs. Offers/cases have full-width white/red withdrawal actions and object context in confirmation. Offer confirmation alone hides the duplicate close icon while retaining Escape/backdrop. Backend withdrawal now notifies the product's seller to match the confirmation copy. No order/payment/inventory state transitions removed.

Buyer notices moved from Profile to /buyer/notification, accessed via the header bell. Seller/admin Profile notices remain available. Backend maps event keys to concrete titles, payment bodies use persisted amounts, completion bodies identify the order, and legacy simulated wording is normalized at read time without rewriting stored history. Actual simulated payment behaviour and payment-screen disclosure remain unchanged.

No schema migration, DFD/UML entity change or business feature deletion in E013. Only experimental context/decision records updated; frozen BASELINE.md untouched. Frontend typecheck, production build, 12 workflow tests, SSR checks and address-save/redirect callback tests passed. Backend 17 business/security tests plus notification copy/withdrawal tests passed. Live browser/database acceptance not performed in this turn; restart backend to load notification changes. Render and original project untouched.

## E014 - Seller workspace presentation (2026-11-30)

Status: experimental only. Seller overview links four task metrics (available listings, pending offers, ready-to-ship orders, open cases) to their pages. Total sales uses PAID/COMPLETED order totals less executed refunds, not a hardcoded sample. New-item action opens the listing form; Recent orders sorts by creation time and shows the latest four without pagination, linking to Orders.

Seller listings omit self-name, simplify available/reserved quantities, and show sold listings in a disabled read-only form. New listings remain available for selling another item. Empty offers omit search/table/pagination only when no records and no query. Seller Orders now has status filters and clickable rows with accessible arrow buttons. Delivery is a distinct paid-order workbench with courier/tracking columns, delivery filters (Shipped includes In transit), and direct Ship order form using the existing shipping command. Switching Orders/Delivery resets page-local filters. No payment, inventory or shipping state-machine change.

Order details separates order/delivery status and dates, removes audit actor labels, and names the existing tracking-number field Tracking ID. Cases show order/product context, human case types and quieter closed-case actions. Seller sidebar/Profile notices removed so the header bell is the sole navigation entry, pointing to /seller/notification; /seller/notifications remains a compatible route. Existing E013 backend event-specific notification titles/bodies apply to sellers too; no new backend or schema change needed.

Validation: frontend typecheck, workflow tests, SSR checks (overview/latest-four, stock/read-only, empty offers, delivery filtering, cases and modal copy) passed. Production build passed in workspace validation output after temporary output directory access failed. No live browser or database acceptance in this turn. BASELINE.md untouched; original project, main branch, Render and database schema untouched.

## E015 - Admin workspace presentation (2026-11-30)

Status: experimental only. User chose Manage listings instead of administrator listing creation; seller-only write permissions remain intact. Overview shows clickable Active listings, Pending offers, Ready to ship and Open cases. Pending offers links to a read-only /admin/offers page (no seller decision actions). Paid volume keeps paid/completed totals less executed refunds. Top three seller usernames are ranked by item quantity in completed orders, with that definition visible. Recent transactions includes seller.

Users has role/status filters, disabled Admin user action, and role-aware suspend/restore context (username, role, email) with Cancel. Listing moderation has no action for SOLD, distinct outlined Disable/Restore colours, and '-' stock placeholder; /admin/listing aliases existing /admin/listings. Categories count actual listings, open add/rename in a modal, and disable deletion when products OR catalogue models reference them. This intentionally preserves the existing model foreign-key restriction; a zero-item category can still be protected by model references, explained by the button title. No automatic model deletion.

Admin Orders separates buyer/seller, defaults to newest first, adds status filters, omits the duplicate delivery column, and uses clickable rows with accessible arrow actions. Delivery has courier/tracking/status columns and no total, and remains read-only for Admin. Cancelled order details derive delivery display as CANCELLED rather than the no-delivery PENDING fallback; unpaid orders normally have no physical delivery row, so no fictional delivery record is created and no historical database migration is performed.

Cases show neutral Withdrawn, target user/listing context, status filters, and Open-first/latest-first ordering. API exposes existing reported_user_id as subjectId (no schema change). Settings validates positive whole numbers plus existing backend limits (1440 minutes, 168 hours, 86400 seconds), detects changes, disables unchanged/invalid/busy saves and shows Saved only after successful save. Requested business copy replaces implementation terms; backend deadline rules unchanged. Admin notices now accessed solely by header bell at /admin/notification (plural alias remains); E013 event-specific backend text already serves Admin notices.

Validation: frontend typecheck, production build, 12 workflow tests and extended UI/SSR tests passed, including cross-role regression, moderation guard, categories, sorting, cancellation display, case targets and settings validity/dirty state. Five backend notification/case-view tests passed. BASELINE.md SHA256 remains 96FE6DE67B369FB8EA295F6F9393474CC7347356BEAD04BAACE7E9644E928544. No live browser/database acceptance this turn. Restart backend to load case subject serialization; refresh frontend. Original project, main, Render and database schema unchanged.

## E016 - Structured seller location inputs (2026-11-30)

Experimental adoption: Seller registration and Profile now share City / Area text input and State / Federal Territory dropdown (13 states and 3 federal territories). Side-by-side on desktop, stacked on narrow screens. Both required; trim and join as 'City, State', max 120 characters, stored in the existing Users.region column. City commas are rejected to keep editing unambiguous. Backend validates and canonicalizes the same format for seller registration/profile writes; buyer/admin writes remain unaffected.

Legacy values are not migrated or overwritten automatically. Recognized single state preselects that state and leaves city blank; recognized combined values populate both fields; unrecognized text is retained in city for manual correction. Incomplete legacy seller profiles show a completion prompt and require both inputs on save. Existing login/browsing remains available. No inferred city or fabricated public location. Display consumers continue reading region unchanged. Schema remains 19 tables / 128 fields; no SQL migration or DFD/UML entity change. BASELINE.md unchanged.

Validation: frontend typecheck/build, existing workflow/UI regression, new location composition/legacy parsing tests passed. Four backend seller-region tests passed (registration/profile, missing/invalid/oversized input, public serialization and legacy NULL). No live browser/database verification. Restart local backend for validation changes, refresh frontend; no Render changes.
