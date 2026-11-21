# Backend instructions

- Follow the root AGENTS.md, canonical module names and the existing 19-table schema.
- All frontend business requests go through FastAPI. Keep Supabase credentials on the backend.
- Never print .env values or database connection strings. Use .env.example for public templates.
- Use synchronous SQLAlchemy sessions with synchronous FastAPI handlers unless the whole database path is explicitly migrated to async.
- Do not call metadata.create_all at startup. Use reviewed schema migrations.
- Atomic checkout must reserve inventory and create every seller order in one database transaction. Lock shared rows in a consistent order, validate actor ownership server-side and retain database unique constraints.
- Do not expose demo role switching or client-selected payment success as production authentication or payment verification.
- Run `./.venv/Scripts/python.exe -m unittest discover -s tests -v` after changing the foundation.
