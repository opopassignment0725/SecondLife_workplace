# Project layout migration

Work branch: `refactor/project-layout`. User created the pre-migration backup branch before migration. No commit, push, database migration or cloud deployment was performed by this task.

## Current locations

| Purpose | Location |
| --- | --- |
| Web app | `frontend/web/` |
| Android app placeholder | `frontend/android/` |
| Database contract | `supabase/schema/latest_Database_Schema.dbml` |
| Field dictionary | `supabase/schema/latest_Data_Dictionary.md` |
| Report and project plan | `codex_materials/docs/` |
| Diagrams and canonical module names | `codex_materials/docs/diagrams/` and `codex_materials/docs/references/` |
| Historical Figma projects | `codex_materials/archive/mockups/` |
| Course specification | `codex_materials/project_spec/` |
| Web screenshots | `codex_materials/screenshots/` |
| Guides and historical decisions | `codex_materials/guides/` |

The web app retains src, tests, package manifests, index.html, Vite/TypeScript configuration and the public environment example. Dependencies and generated dist are ignored in Git and excluded from source submissions. Historical prototype projects are archived, not deleted.

Render continues to use `python backend/render/build.py` and `python cloud_brain.py` from the repository root. The root launcher is retained for compatibility. A source-only submission can use `python backend/render/cloud_brain.py` after building the web app and configuring production environment variables.

## Validation

- Web typecheck, workflow/navigation tests and hosted production build passed from the new directory.
- Full backend suite: 64 tests passed after the migration and login fallback correction.
- Built homepage, login and three role deep links, JavaScript and CSS assets returned HTTP 200 through FastAPI TestClient.
- SQL generation check and offline fixture validation passed against the relocated database contract.
- Isolated three-directory submission rehearsal passed: 61 backend tests passed, 3 documentation checks skipped because report/diagram materials were intentionally excluded. No private environment files were copied.
- Active source and current guide scan found no references to the retired filesystem paths.
- Actual local PostgreSQL read-only SELECT 1 probe failed with OperationalError. Live database connectivity and browser login are not certified by these offline tests. No database writes were attempted.

## Protected local configuration

`.git/`, `.codex/`, and `secret_data_for_env/` remain at the repository root. This session cannot modify `.git/` or `.codex/`. The existing `.codex/config.toml` still names the old directory permissions and requires an operator review/update to match the new layout. Do not copy that configuration blindly or weaken the private-directory restriction. Credentials were not printed or copied into documentation. Actual backend environment files retain their original locations.

Root README provides the current startup commands. Stop any previously running Vite process and restart it from `frontend/web/`.

Android contains only a tracked placeholder; the Kotlin implementation belongs to a later task. Main branch and Render still need a reviewed commit/merge/push after local acceptance.
