# SecondLife

Android WebView Container / Three-Tier Architecture: React and TypeScript web UI, FastAPI APIs, and PostgreSQL.

## Layout

- `frontend/web/`: web source, dependencies, build configuration and tests.
- `frontend/android/`: Kotlin + Jetpack Compose WebView app (Android 12+); open this folder in Android Studio.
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

Submit `supabase/`, `backend/`, and `frontend/`, excluding secrets, virtual environments, node_modules, caches and local build outputs. Documentation consistency checks require `codex_materials/`; database and application code do not. Install dependencies and build the web app before running the hosted backend. Android source includes the Gradle wrapper; exclude local.properties, .gradle, .kotlin and app/build from the source ZIP.

## Android app

Open `frontend/android/` and sync Gradle. The hosted URL is configured as `WEB_APP_URL` in `app/build.gradle.kts`. From that directory run `./gradlew.bat :app:assembleDebug :app:testDebugUnitTest :app:lintDebug`, then test on an Android 12+ device. See `codex_materials/guides/ANDROID_WEBVIEW.md` for image-picker, navigation and connection acceptance steps.
