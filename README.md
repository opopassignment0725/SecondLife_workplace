# SecondLife

Android WebView Container / Three-Tier Architecture: React and TypeScript web UI, FastAPI APIs, and PostgreSQL.

## Layout

- `frontend/web/`: web source, dependencies, build configuration and tests.
- `frontend/android/`: reserved for the Kotlin WebView app; not implemented yet.
- `backend/`: APIs, local launchers, Render launchers and backend tests.
- `supabase/`: database schema, migrations, fixtures and validation tools. The authoritative DBML and data dictionary are in `supabase/schema/`.
- `codex_materials/`: reports, diagrams, references, historical prototypes and development guides. Not required for the deployed application.

## Local development

Use separate terminals from the repository root:

```powershell
./backend/local/start.ps1
```

```powershell
cd frontend/web
npm ci
npm run dev
```

Configure database credentials in `backend/local/.env` using its example. The default API is `http://127.0.0.1:8000`; set `VITE_API_BASE_URL` in `frontend/web/.env.local` if using a different API address. Restart Vite after changing environment files. Never include actual environment files in source submissions.

## Validation and deployment

From `frontend/web`, run `npm run typecheck`, `npm test`, and `npm run build:hosted`.
From `backend`, run `.\.venv\Scripts\python.exe -m unittest discover -s tests -v`.
Render build command remains `python backend/render/build.py`; start command remains `python cloud_brain.py`. Render environment variables stay in the service configuration. Hosted builds call APIs on the same origin.

Submit `supabase/`, `backend/`, and `frontend/`, excluding secrets, virtual environments, node_modules, caches and local build outputs. Documentation consistency checks require `codex_materials/`; database and application code do not. Install dependencies and build the web app before running the hosted backend. Android deliverables must be added when that phase is implemented.
