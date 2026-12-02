# SecondLife backend foundation

Architecture: Browser / Android WebView -> FastAPI -> Supabase PostgreSQL.

TASK 3 now adds authenticated marketplace APIs, server-side authorization, transactional checkout, simulated payments and delivery processing against the existing 19 Supabase tables. The frontend uses these APIs. For the current local startup, environment and acceptance procedure, use `../frontend__local_backend__supabase.md` and `local/local_brain.py`; the foundation commands below are retained for diagnostics.

## Start on this computer

Open PowerShell in this backend directory:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload --reload-dir app
```

Alternatively run `./start-dev.ps1` if your PowerShell execution policy permits local scripts. The direct Python command does not require changing execution policy.

- Computer: http://127.0.0.1:8000/docs
- Same-network phone: http://192.168.0.6:8000/docs
- API liveness: http://127.0.0.1:8000/health
- Database readiness: http://127.0.0.1:8000/ready

Allow private-network access through Windows Firewall if necessary. Phones must be on a network that can reach the computer. 0.0.0.0 is a listen address, not the address entered in a browser.

## Supabase configuration

Edit `.env`. A configured `/ready` endpoint verifies connectivity; `/health` does not verify the database. No database tables are created automatically.

**Never commit `.env` to Git. Never expose `DATABASE_URL` in frontend code, browser bundles, or any `VITE_` environment variable.** A credential accidentally shared outside the backend must be rotated in Supabase.

Copy Supabase Connect -> Session pooler, and use:

```dotenv
DATABASE_URL=postgresql+psycopg://postgres.PROJECT_REF:URL_ENCODED_PASSWORD@ACTUAL_POOLER_HOST:5432/postgres
```

Copy the actual host and user from Supabase, and URL-encode password characters when required. Restart after changing .env. A 200 response from /ready verifies connection only, not schema completeness. Direct connections can be used on networks that support the endpoint's IP family. Session pooling avoids common IPv6 connectivity issues.

Keep credentials only in the backend .env or Render secrets. Do not put them in VITE_* variables. For certificate verification, set DB_SSLMODE=verify-full and DB_SSLROOTCERT to your downloaded Supabase CA path. The default require encrypts the connection without full hostname verification.

## Frontend connection (next stage)

In frontend/web/.env.local:

```dotenv
VITE_API_BASE_URL=http://192.168.0.6:8000
```

Start Vite with `npm run dev -- --host 0.0.0.0 --port 5173 --strictPort`. This variable alone does not replace the frontend mock store. API calls and authentication must be implemented next. CORS already allows localhost:5173, 127.0.0.1:5173 and 192.168.0.6:5173. If the computer's address changes, update both configurations.

## Install on another computer

Use Python 3.12 and run from backend:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Do not overwrite an existing .env containing your credentials. requirements.in records direct dependency bounds; requirements.txt records deployment dependencies after resolution.

## Tests

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Tests cover health, missing database configuration, CORS, safe database errors and invalid configuration. They do not prove Supabase connectivity or checkout concurrency.

## Render Web Service

- Root directory: backend (relative to the Git repository).
- Build: `python -m pip install -r requirements.txt`
- Start: `python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Health check: /health
- Set APP_ENV=production, DATABASE_URL, and CORS_ALLOWED_ORIGINS to a JSON array of actual frontend origins, for example `["https://your-frontend.onrender.com"]`.
- Optional: DB_POOL_SIZE=3, DB_MAX_OVERFLOW=2, DB_SSLMODE=require; DB_SSLROOTCERT for verify-full.
- Pin the tested Python version using PYTHON_VERSION or .python-version.
- Production startup requires DATABASE_URL. Do not use --reload in production.

Next implementation order: schema migrations matching supabase/schema/latest_Database_Schema.dbml and v1_Database_Integrity.sql; authentication and ownership checks; catalogue API; cart/offers; atomic checkout and payment; delivery and dispute workflows. All mutations must be validated by FastAPI. Database transactions and row locks must protect reservations across devices; a browser timer is not a backend worker.

The reviewed 19-table text-identifier schema is in `seed/001_schema.sql`; its consistent Malaysia sample and execution order are in `seed/README.md`. Apply the schema only to a fresh Supabase database or through a separately reviewed migration: the generated DDL deliberately fails when tables already exist and does not migrate an existing database.

## Current schema and seed workflow

The project sources are `codex_materials/docs/latest_Project_Plan.md`, `supabase/schema/latest_Data_Dictionary.md`, `supabase/schema/latest_Database_Schema.dbml` and `supabase/v1_Database_Integrity.sql`. The dictionary defines 19 tables and 127 fields; the schema declares 29 foreign keys.

| File | Responsibility |
|---|---|
| `app/config.py` | Environment configuration, explicit CORS origins and secret handling. |
| `app/database.py` | Synchronous PostgreSQL engine and transaction/session factory. |
| `app/main.py` | Health, connection readiness, API documentation and middleware. |
| `seed/schema_contract.py` | Dictionary/DBML agreement and fixture field/format/key validation. |
| `seed/business_validation.py` | Cross-record fixture business checks. |
| `seed/generate_schema.py` | Generate fresh-install backend SQL; `--check` compares without writing. |
| `seed/001_schema.sql` | Reviewed initialization transaction targeting the public schema. |
| `seed/malaysia_data.py` | 99 fictional Malaysia fixture rows across the 19 tables. |
| `seed/002_seed_malaysia.py` | Offline validation by default; `--apply` preflights and inserts transactionally. |
| `seed/sync_dictionary.py` | Update current report, latest plan and JSON export without recreating retired files. |

The SQL generator incorporates the two supplementary indexes from `v1_Database_Integrity.sql`. It does not read or write diagram files. Schema-independent application files and existing environment settings remain the synchronous FastAPI foundation; business authentication, ORM models and marketplace endpoints are still pending.

Run from this backend directory:

```powershell
.\.venv\Scripts\python.exe ../supabase/scripts/generate_schema.py --check
.\.venv\Scripts\python.exe ../supabase/scripts/002_seed_malaysia.py --validate-only
.\verify-backend.ps1
```

`verify-backend.ps1` runs 14 selected offline checks and does not access the protected workplace asset directories. The full test-discovery command above additionally includes HTTP and diagram integration tests; use it only when that scope is permitted. The previous HTTP test run was blocked at Windows socket initialization. No live database execution or checkout concurrency is established by offline test success.

See `seed/README.md` for fresh-install execution order, `--apply`, conflict behavior and validation limitations. No database changes occur at API startup.
