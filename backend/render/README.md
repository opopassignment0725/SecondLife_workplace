# TASK 2: Render application layer

TASK 4 update: use `../../frontend__render_backend__supabase.md` for current deployment and frontend integration. The cloud launcher now requires an environment-provided AUTH_SECRET of at least 32 characters. Enable ENABLE_BACKGROUND_JOBS and, for this academic demonstration, ENABLE_SIMULATED_PAYMENTS. `verify-cloud.ps1` checks the deployed endpoints without changing business records. The TASK 2 status notes below are historical; the local workspace now has a Git remote and branch main, but Render's binding and live deployment still need confirmation.

The root `cloud_brain.py` starts `backend/render/cloud_brain.py`, which uses the shared FastAPI factory in `backend/app/application.py`. The local entry `app.main:app` remains supported. Business CRUD APIs and frontend integration belong to TASK 3 and TASK 4.

## Existing Render service settings

Use the existing service, not a second database or a second web service.

| Setting | Value |
|---|---|
| Service | secondlife-workplace |
| Runtime | Python |
| Root Directory | Leave blank (repository root) |
| Build Command | `python backend/render/build.py` |
| Start Command | `python cloud_brain.py` |
| Health Check Path | `/health` |
| Python version | Set `PYTHON_VERSION` to `3.12.15` (matches the local runtime) |

The `$` sometimes displayed before a shell command is a prompt, not part of Start Command. Deploy the root launcher, shared backend/app, both requirements files and the frontend source/package-lock.json. The build script installs dependencies and creates the hosted HTML/CSS/JavaScript assets. Cloud startup serves this bundle at the root and role routes, alongside /api. Uploading only cloud_brain.py is insufficient. Use verify-cloud.ps1 -FullSite after deployment.

## Render environment variables

Configure through the service's Environment page. Do not commit real credentials.

| Variable | Value |
|---|---|
| `APP_ENV` | `production` |
| `DATABASE_URL` | NEW Supabase project's Session Pooler URL, with scheme `postgresql+psycopg://` and port `5432` |
| `CORS_ALLOWED_ORIGINS` | JSON array of actual frontend origins, initially `["http://localhost:5173","http://127.0.0.1:5173"]` |
| `DB_POOL_SIZE` | `3` |
| `DB_MAX_OVERFLOW` | `2` |
| `DB_SSLMODE` | `require` |

Copy the Session Pooler address from the new Supabase project's Connect panel. URL-encode special characters in the password. Do not reuse an old project's connection string or use a Supabase API key in place of the database password. The cloud entry intentionally ignores local `.env` files and requires a database URL even if `APP_ENV` was omitted or set to development. Render supplies `PORT`; the server binds to `0.0.0.0` and this port, using one worker. Database connections use TLS and a bounded pool. `require` encrypts the connection; for certificate and hostname verification configure `verify-full` with the Supabase CA certificate path.

CORS origins are frontend origins, not the backend URL. Add the deployed frontend origin during TASK 4. No wildcard origins are configured.

## Deployment verification

1. Deploy the source through the Git repository linked to the existing Render service.
2. Confirm the build succeeds and the process starts listening.
3. GET `https://secondlife-workplace.onrender.com/health`: expected HTTP 200 and `{"status":"ok","service":"secondlife-api"}`.
4. GET `https://secondlife-workplace.onrender.com/ready`: expected HTTP 200 and `{"status":"ok","database":"connected"}`. This performs `SELECT 1`; it does not certify table contents or CRUD correctness.
5. A `/ready` 503 means database configuration or connectivity needs investigation. Responses deliberately omit connection strings and raw database exceptions.

Startup never creates tables or imports seeds. TASK 1 data must not be inserted again on every deployment. The database remains Supabase PostgreSQL; no Render database is required.

## Current completion boundary

The local workspace is not a Git checkout, and the linked Render repository/branch has not been identified. The new Supabase credentials have not been supplied to this launcher. Code preparation is separate from publishing and live connection verification; no remote deployment or database modification is claimed.

Validation on 2026-11-21: Python compilation and SQL generator consistency checks passed. All 20 tests in `test_backend_workflow`, `test_seed_integrity`, and `test_render` passed. Full unittest discovery was also attempted but timed out in the existing HTTP test: a diagnostic stack trace located the block in Windows asyncio initialization, specifically `socket._fallback_socketpair` / `accept`, before API handling. No tests were removed or disabled. The remote `/health` probe returned a connection-level `URLError` from this execution environment; this does not establish whether the deployed service is healthy. Cloud startup, Linux dependency installation and the new Supabase connection remain unverified.

Sources: https://render.com/docs/deploy-fastapi and https://supabase.com/docs/guides/database/connecting-to-postgres
