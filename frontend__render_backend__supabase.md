# TASK 4: Frontend -> Render backend -> Supabase

The existing React frontend calls the existing Render service at https://secondlife-workplace.onrender.com. Render runs the shared Python business APIs and connects to the same 19-table Supabase database accepted in TASK 3. No new database or seed import is needed.

| Location | Responsibility |
|---|---|
| workplace/mockups/SecondLife_Unified | UI, local/cloud API selection |
| backend/app | Shared authentication and business transactions |
| backend/render | Cloud startup, environment template and verification |
| supabase | Existing tables, seeds and migration 003 |

Deployment sequence: verify repository/branch -> configure Render environment -> deploy reviewed backend source -> check health/readiness/API/CORS -> start frontend in Render mode -> sign in and verify persisted CRUD with the local backend stopped.

## Configure the existing Render service

The local Git remote is https://github.com/opopassignment0725/SecondLife_workplace.git and the current branch is main. On 2026-11-22 the user confirmed that Render binds to this repository's main branch. Use the existing service, not a new one.

| Render setting | Value |
|---|---|
| Root Directory | Blank (repository root) |
| Build Command | `pip install -r backend/render/requirements.txt` |
| Start Command | `python cloud_brain.py` (no leading dollar sign) |
| Health Check Path | `/health` |
| DATABASE_URL | Same Supabase project as backend/local/.env; scheme postgresql+psycopg |
| AUTH_SECRET | Private random value, at least 32 characters; keep stable across deployments |
| CORS_ALLOWED_ORIGINS | `["http://127.0.0.1:5173","http://localhost:5173"]` |
| ENABLE_SIMULATED_PAYMENTS | `true` for this academic demo |
| ENABLE_BACKGROUND_JOBS | `true` |
| DB_SSLMODE | `require` |
| DB_POOL_SIZE / DB_MAX_OVERFLOW | `3` / `2` |

Copy DATABASE_URL privately into Render Environment; do not share it in chat or commit .env. The cloud launcher deliberately ignores local .env files. Configure AUTH_SECRET before deploying the new launcher; startup fails clearly if it is absent or too short. Generate a random key locally and paste it only into Render:

```powershell
Set-Location 'C:\Users\lcc0i\Downloads\AMCS2194_SecondLife'
& '.\backend\.venv\Scripts\python.exe' -c 'import secrets; print(secrets.token_urlsafe(48))'
```

Both local and cloud use the same data, accounts and passwords. Neither startup recreates tables nor imports mock data. Migration 003 was already accepted in TASK 3; do not run the initial schema/seed again.

## Cloud verification and frontend startup

After Render successfully deploys the new source, run:

```powershell
Set-Location 'C:\Users\lcc0i\Downloads\AMCS2194_SecondLife'
& '.\backend\render\verify-cloud.ps1'
```

This checks health, DB connectivity, deployed business routes, CORS and rejection of unauthenticated state access. It does not submit orders or change business records. If script execution is blocked by your PowerShell policy, use this process-only invocation:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File 'C:\Users\lcc0i\Downloads\AMCS2194_SecondLife\backend\render\verify-cloud.ps1'
```

Stop the previous Vite process with Ctrl+C in its terminal. Stop the local backend during cloud acceptance so the tested path is unambiguous. Start the frontend with:

```powershell
Set-Location 'C:\Users\lcc0i\Downloads\AMCS2194_SecondLife\workplace\mockups\SecondLife_Unified'
npm.cmd run dev:render
```

Open http://127.0.0.1:5173 and sign in again. `dev:render` defaults to the existing Render URL; `npm.cmd run dev` retains the local API default. Any VITE_API_BASE_URL environment override takes precedence: remove an old local override when testing Render. Login tokens are now separated by API URL, so switching targets requires the corresponding login. No database secrets are sent to the browser.

Cloud browser acceptance: login/refresh -> disposable address CRUD -> seller listing edit -> buyer cart/checkout/simulated payment -> seller shipment and buyer receipt -> admin operation. Verify persisted rows and confirm browser Network requests point to secondlife-workplace.onrender.com, with the local backend stopped.

## Free service behavior and scope

Render Free sleeps after 15 minutes without incoming traffic; waking takes about one minute. The cloud frontend waits up to 120 seconds and does not automatically retry writes. After an interrupted checkout, inspect Orders before retrying. Background deadlines and delivery advancement run only while the server is awake; overdue work is caught up when the worker runs again. Keep a visible signed-in tab open during the timed acceptance flow. No always-on scheduling guarantee is claimed.

The frontend remains locally hosted in this TASK 4 path; application logic is on Render and storage is Supabase. A public static frontend or Android package is a separate deployment. `npm.cmd run build:render` prepares a cloud-API frontend build; a future static host needs SPA fallback to index.html and its actual origin added to CORS.

Sources checked: https://render.com/docs/free and https://render.com/docs/web-services.

Status: source configuration prepared and linked Render repository/branch confirmed. The user reported saving the Render environment variables on 2026-11-22. Source publication, deployment and live cloud acceptance remain pending. TASK 3 local acceptance remains documented separately.

Local verification on 2026-11-22: 31 targeted backend tests passed (including stable cloud secret validation); frontend TypeScript check and Render-mode production build passed; the cloud verification PowerShell script passed syntax parsing. No deployment is claimed by these checks.
