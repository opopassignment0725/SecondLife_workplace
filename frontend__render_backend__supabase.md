# TASK 4: Frontend -> Render backend -> Supabase

The full-site entry is https://secondlife-workplace.onrender.com. Render serves the built React frontend and the shared Python APIs, connecting to the same 19-table Supabase database accepted in TASK 3. No new database or seed import is needed. Local Vite remains an optional development tool.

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
| Build Command | `python backend/render/build.py` |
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

The full-site build uses `npm run build:hosted`, which always sends API requests to its own origin, ignoring VITE_API_BASE_URL overrides. Render serves only dist/assets and index.html at the root and buyer/seller/admin route prefixes. Missing APIs and private file paths remain 404. index.html uses no-store to avoid retaining references to old bundles. `dev:render` is still available for local UI development against the cloud API; it is not needed for public website access. The Android package is not part of this deployment.

## Publish the full site

Change the existing service's Build Command to `python backend/render/build.py`; leave Start Command as `python cloud_brain.py` and Root Directory blank. The build script installs pinned Python dependencies, runs npm ci (including development build tools), checks TypeScript, and builds hosted assets. Render native runtimes include Node/npm. The current local build was tested with Node 24.18.0; set NODE_VERSION to 24.18.0 to match if needed.

Publish the changed backend, frontend source, tests, build script, documentation and existing tracked dist artifacts to main. Do not add any real .env files. Wait for the new commit to become Live. Then run:

```powershell
Set-Location 'C:\Users\lcc0i\Downloads\AMCS2194_SecondLife'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File '.\backend\render\verify-cloud.ps1' -FullSite
```

FullSite additionally checks the homepage, three nested role routes and the JavaScript asset. Close both local servers and open https://secondlife-workplace.onrender.com. Sign in, refresh a nested page, and verify a disposable address's create/update/delete flow. Repeat the cloud transaction and admin acceptance scenarios before marking full-site acceptance complete. Existing CORS origins support optional local development; same-origin public website requests do not require an extra CORS origin.

Sources checked: https://render.com/docs/free and https://render.com/docs/web-services.

Status on 2026-11-22: the user pushed commit a9e2db5 and reported Render Live, all five cloud preflight checks passing, and successful login/product loading/session restoration through local Vite with the local Python backend stopped. The subsequent full-site changes are prepared locally but have not yet been published or accepted on Render. TASK 3 local acceptance remains documented separately.

Local verification on 2026-11-22: 31 targeted backend tests passed (including stable cloud secret validation); frontend TypeScript check and Render-mode production build passed; the cloud verification PowerShell script passed syntax parsing. No deployment is claimed by these checks.

Full-site verification: 36 targeted backend tests passed, including five new route/static-file boundary tests. TypeScript and hosted production build passed. These route tests inspect routing and responses without sockets; they do not replace live HTTP/browser acceptance. The Render build script's Linux installation step still needs validation in the actual cloud build log. Source reference: https://render.com/docs/native-runtimes.
