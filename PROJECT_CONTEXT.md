# SecondLife experimental context

Updated: 2026-11-29 (Asia/Kuala_Lumpur). Status: login UI revision implemented in the experimental workspace; browser acceptance pending.

## Scope and authority

Workspace: C:/Users/lcc0i/Downloads/AMCS2194_SecondLife_Refactor. Branch: refactor-sandbox. Frozen source baseline: 2713822948179b8f0aa1ac6ded90dccd9fffc9dc; see BASELINE.md (unchanged).
Preserve the original project directory, main branch, cloud environment and Render deployment. Experimental adoption is not formal project adoption.
Keep 19 tables / 127 fields / 9 logical stores / Android WebView Container / Three-Tier Architecture / four assessed unique features (M2, M4, M5, M8). Exact module names come from workplace/references/Module_DFD_process_name.md. Current explicit files take precedence over older conversation memory.

## Approved and implemented login revision

- /login is the standalone logged-out entry. No sidebar, mobile navigation toggle, notification bell or avatar before authentication. Header label: Login page.
- Anonymous workspace visits redirect to /login. Session restoration waits before deciding the route. Authenticated /login and / visits redirect to the account role root.
- Login/register success enters /buyer, /seller or /admin. Role roots render Shop or Overview. Existing nested routes remain supported; role authorization remains enforced.
- Removed the black academic banner, global Refresh button and footer. Browser refresh remains available; automatic business polling and timers are preserved.
- Avatar opens a red Sign out action; outside click, Escape and focus leaving close the popover. Logout clears session state and replaces the URL with /login.
- Login and registration use the exact copy/placeholders approved by the user. Username remains the existing name field; email authentication and database constraints are unchanged.
- Registration order: Username, Email, Password, Confirm password, full-width role selector, responsibility checkbox, submit.
- Login content uses the available full width, two columns on large containers and stacked content on small containers. Submit displays Please wait... while busy.

## Existing workspaces (navigation unchanged)

| Role | Primary navigation |
|---|---|
| Buyer | Shop, Wishlist, Cart, Offers, Orders, Reviews, Cases, Account |
| Seller | Overview, My listings, Incoming offers, Orders, Delivery, Cases, Notifications |
| Admin | Overview, Users, Listings, Categories, Orders & payments, Delivery, Reports & disputes, Settings, Notifications |

Source: workplace/mockups/SecondLife_Unified/src. App.tsx owns the shell; BuyerScreen.tsx dispatches buyer pages; Workspaces.tsx dispatches seller/admin pages. Orders and Delivery share ManagedOrders, with a paid/completed filter for Delivery. Buyer notifications remain in Account; seller/admin have separate Notifications pages.
Possible later consolidation of Orders/Delivery, Reviews/Cases, and notification navigation remains unapproved. No business feature has been deleted.

## Verification

- TypeScript check and production build passed. Build output went to temporary storage; tracked dist remains unchanged.
- Existing 12 domain workflow tests passed.
- Added component-rendering/history tests: anonymous paths, hidden authenticated controls, all three role roots, authenticated login redirect, session-loading guard, registration labels/order/placeholders and navigation history.
- Browser tool failed to connect to its Chrome session; real-browser appearance, menu interactions, mobile sizing and real-account login were not verified in this turn.
- Local ports and independent Supabase readiness remain user-provided confirmations, not newly verified database evidence.
- Backend, schema, formal report, DFD/UML, BASELINE.md and Render configuration unchanged.

## Change and recovery rules

Before actual business removal, explain business flow, API/backend, DFD/UML, report and test impacts and obtain the user's decision. If fields or constraints change, regenerate the field-level dictionary and ERD; distinguish DBML constraints, application invariants and supplementary PostgreSQL indexes.
On the user's stable-baseline restoration instruction, stop experiments immediately, inspect current HEAD/worktree against BASELINE.md, and explain the scope (including user changes, ignored configuration and database data). Do not perform destructive reset, clean, overwrite or database restore without explicit authorization. Retain the records, mark experimental decisions abandoned, and leave BASELINE.md unchanged.

## Local connectivity update

The experimental backend/local/.env now allows the two explicit loopback origins on port 5174. Restart the existing local backend before retrying login; its process does not reload this file automatically. All other environment values are preserved. This local environment change is ignored by Git and must be considered separately during baseline restoration.

## Global profile revision (2026-11-29)

Supersedes the previous Buyer Account sidebar inventory: the sidebar Account entry is removed. All three roles now open /<role>/profile from the avatar popover. The popover contains a fixed user icon, account name/email, a divider, Profile, another divider and red Sign out. Workplace labels are larger; header username is larger than the role. Profile details, Addresses, Notices and Account appear vertically without tabs or duplicate shortcut/logout buttons. Address editing remains Buyer-only; other roles see an explanatory card. Own-role profile routes are supported and cross-role access is denied. No backend/schema/report/diagram changes. Browser visual acceptance remains pending.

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
