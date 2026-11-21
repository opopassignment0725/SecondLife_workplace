# Local frontend -> Python backend -> Supabase PostgreSQL

TASK 3 connects the existing React interface to authenticated Python APIs. The database remains the existing 19-table Supabase project.

| Directory | Responsibility |
|---|---|
| workplace/mockups/SecondLife_Unified | React UI; API requests, no database secrets |
| backend/app | Shared authentication, business transactions and view models |
| backend/local | Local startup and environment template |
| backend/render | Render startup using the same application |
| supabase | SQL, supplementary migrations, fixtures and database tooling |
| workplace | Formal report, architecture baseline, authoritative DBML and dictionary |

Development flow: apply reviewed supplementary SQL once, configure backend/local/.env for the correct Supabase project, start the local backend, start Vite, register/sign in, verify CRUD from the UI and inspect persisted rows. Never re-run the initial CREATE/seed scripts against the populated database.

## Run locally (PowerShell)

1. TASK 1 tables and seed data must already exist. Apply `supabase/003_api_sequences_and_access.sql` once in SQL Editor. This adds 18 sequences and revokes direct browser-role table access; it does not add a business table. A result such as `1016` is a sequence value, not an error code or a complete migration validation.
2. Set `DATABASE_URL` in `backend/local/.env` using the new project's `postgresql+psycopg://` connection string. Keep this file private. `backend/local/.env.example` documents the other settings. The local entry point enables simulated payments and deadline processing by default; explicit environment values can override them. A process-level environment variable overrides the file.
3. Check the database before starting the server:

```powershell
Set-Location 'C:\Users\lcc0i\Downloads\AMCS2194_SecondLife'
& '.\backend\.venv\Scripts\python.exe' '.\backend\local\verify_database.py'
& '.\backend\.venv\Scripts\python.exe' '.\backend\local\verify_database.py' --exercise
```

The second command tests real PostgreSQL writes in a transaction that always rolls back. It retains no test business rows. Sequences can advance even on rollback. Run before starting the backend because the transaction takes the same business lock as the API.

4. Start the backend in terminal A and leave it running:

```powershell
Set-Location 'C:\Users\lcc0i\Downloads\AMCS2194_SecondLife'
& '.\backend\.venv\Scripts\python.exe' '.\backend\local\local_brain.py'
```

5. Start the frontend in terminal B and leave it running:

```powershell
Set-Location 'C:\Users\lcc0i\Downloads\AMCS2194_SecondLife\workplace\mockups\SecondLife_Unified'
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open http://127.0.0.1:5173. The API defaults to http://127.0.0.1:8000. To change it, set `VITE_API_BASE_URL` in the frontend `.env.local` and restart Vite. Never put a database URL/password in any `VITE_` variable. API documentation: http://127.0.0.1:8000/docs.

6. Check health in terminal C:

```powershell
Invoke-RestMethod -Uri 'http://127.0.0.1:8000/health'
Invoke-RestMethod -Uri 'http://127.0.0.1:8000/ready'
```

## Accounts and acceptance flow

Register a buyer or seller through the UI. Existing SQL seed hashes are placeholders, not valid passwords. To use the sample buyer/seller/admin, set passwords interactively (input is hidden):

```powershell
Set-Location 'C:\Users\lcc0i\Downloads\AMCS2194_SecondLife'
& '.\backend\.venv\Scripts\python.exe' '.\backend\local\set_account_password.py' --email 'nurul@example.test'
& '.\backend\.venv\Scripts\python.exe' '.\backend\local\set_account_password.py' --email 'meiling@example.test'
& '.\backend\.venv\Scripts\python.exe' '.\backend\local\set_account_password.py' --email 'siti@example.test'
```

There is no public admin registration or demo role switch. Open separate tabs and sign in with the appropriate account in each; tokens use sessionStorage. Tokens expire after eight hours and become invalid on password change. With no configured `AUTH_SECRET`, restarting the backend also invalidates sessions.

Acceptance sequence:

1. Seller creates a listing from an existing product model; edit its price and stock. Buyer refreshes and sees the persisted listing.
2. Buyer creates an address, adds/removes a wishlist item, edits a wishlist note, and updates cart quantities. Refresh the browser to verify persistence.
3. Buyer submits an offer; seller accepts; buyer selects that offer for checkout. Checkout snapshots address/prices, groups by seller and reserves stock atomically.
4. Buyer uses the explicitly simulated payment action. A successful payment decrements physical and reserved stock and removes only unchanged cart revisions. Repeated successful payment does not charge/decrement again.
5. Seller records courier/tracking and marks shipped. Keep the backend running through the configured cooldown. The worker advances to IN_TRANSIT; buyer confirms delivery, then receipt; order becomes COMPLETED and review becomes available.
6. Admin moderates listings, manages categories/settings, and resolves disputes. Refund is a simulation requiring a resolved case with an authorized amount.
7. Check Supabase rows and refresh each UI. Referenced addresses/categories cannot be deleted; the API reports the conflict. Historical records use status changes rather than destructive deletion.

Old pending seed orders/offers may expire when the worker starts. This intentionally changes seed counts/statuses/notifications; original TASK 1 counts are not permanent acceptance targets.

## Implementation boundaries

`api.py` owns authentication and transaction boundaries; `services.py` owns permissions, prices, inventory and state transitions; `repository.py` reflects the existing public schema; `views.py` filters private data before returning UI models. All business writes share a PostgreSQL transaction advisory lock across backend processes. This is a low-throughput academic implementation, not a load-tested marketplace. Manual SQL writes do not participate in the application lock.

`src/api.ts` sends authenticated HTTP requests; `src/remoteStore.tsx` consumes authoritative server state. The old domain module remains for types/presentation and reference tests, not browser persistence. Polling refreshes visible tabs every five seconds. Forms and confirmation dialogs wait for server results. Product pictures remain placeholders. The assessed unique features remain M2, M4, M5 and M8; Android WebView Container remains the architecture target, not a newly delivered Android app.

No fields or table constraints changed. Authoritative DBML/dictionary stay in workplace; executable database scripts moved from backend/seed to supabase/scripts. User/product report commands exist in the backend; the current UI case form focuses on order disputes. External payment processing, cloud rollout and TASK 4 acceptance are outside this stage.

## Verification recorded on 2026-11-21

- Frontend TypeScript check and Vite build passed; 12 legacy domain workflow tests passed (these are not live API tests).
- 30 targeted backend tests passed, covering schema/fixtures, Render entrypoint configuration and 10 new security/business tests.
- Required full unittest discovery was attempted but timed out after 50 seconds in `test_allowed_lan_preflight`; the HTTP foundation suite is not certified as passing in this execution environment.
- The agent environment could not resolve the Supabase hostname. Subsequently, the user ran `verify_database.py --exercise` locally and reported all checks passing: 19 tables, 18 sequences, revoked direct browser-role CRUD, and PostgreSQL CRUD/checkout/simulated payment/delivery/review. Test business rows were rolled back.

## User-reported browser acceptance (2026-11-21)

Passed through the local frontend and backend, as reported by the user:

- Buyer login, homepage and session restoration after refresh.
- Address create/read/update/delete, with refresh persistence.
- Wishlist add/note/remove and cart quantity/save-for-later/restore/delete.
- Checkout, pending-order persistence, simulated payment, paid-order persistence and unchanged cart-line cleanup.
- Seller shipment, persisted tracking details, automatic IN_TRANSIT, buyer delivery and receipt confirmation.
- Review create/update/remove and refresh persistence; the eligible order's review entry remains available after removal.
- Offer submission, persistence, seller acceptance, application at checkout and correct order amount.
- Manual order cancellation and CANCELLED status after refresh. Inventory release and offer non-reuse were not separately browser-verified.
- Admin login, category create/update/delete, listing disable/restore and settings update/restore.
- Buyer order-dispute submission and OPEN record retrieval; admin resolution with zero refund, RESOLVED persistence and retained resolution text.
- Seller listing creation, refresh persistence, price updates and inventory updates.
- Separate refund-test dispute submission, admin authorization of RM1, simulated refund execution, correct amount, refresh persistence and no repeat execution action.
- Admin suspension of a test buyer, persisted SUSPENDED status, rejected login while suspended and successful login after restoration.

Fixed during acceptance: background polling no longer blocks business submissions or overwrites newer command state; checkout errors no longer incorrectly claim orders were cancelled. Cases now handles a null product reference for order disputes by displaying order snapshot item names. The user confirmed the Cases page recovered and the OPEN record was visible.

TASK 3 local functional acceptance is complete for the guided scenarios above, based on the user's live database and browser results. This validates the frontend -> local Python backend -> Supabase path. It does not certify every edge case, production readiness or concurrency under load. Inventory release and offer non-reuse have offline business-test coverage but were not separately browser-verified. The full automated HTTP foundation suite remains subject to the timeout above. TASK 4 has not started; cloud deployment and cloud-path acceptance remain separate.
