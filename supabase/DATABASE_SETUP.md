# SQL Editor workflow: 19 tables, 127 fields

Stop the backend and background jobs until all five steps finish. Execute each complete file in the correct Supabase project.

| Step | File | Expected result |
|---|---|---|
| 1 | latest_Database_Setup.sql | Replaces disposable project data with 19 empty tables, 127 fields |
| 2 | latest_Validate_All_Create_Tables.sql | Every column/type/nullability and constraint-count check PASS |
| 3 | latest_Insert_All_Mock_Data.sql | Inserts 99 fictional records, including 7 accounts; run once |
| 4 | latest_Validate_All_Mock_Data.sql | 19 PASS rows; different_rows = 0 |
| 5 | latest_API_Sequences_And_Access.sql | 18 sequence checks and 38 role/table access checks PASS |

Step 1 now creates schema only. Replace earlier SQL Editor copies of the combined setup script with the current file. An earlier combined version already inserted records, so do not run step 3 over those records; restart at step 1 only when intentionally discarding them.

Step 1 targets only the 19 named project tables and 18 API sequences. It does not drop the public schema, Auth, Storage or unrelated tables. RESTRICT blocks external dependencies. On SQL errors stop, issue ROLLBACK if needed, and resolve the error before proceeding.

Step 1 uses explicit lowercase public table names. Its DDL block reports the failing stage and PostgreSQL exception context, including failures inside existing event triggers. If execution fails, copy the complete error (including DETAIL/CONTEXT); do not disable platform triggers. This diagnostic wrapper does not change the 19-table, 127-field design.

Run step 4 before changing passwords or starting background jobs. It compares every fixture field, not only counts. After step 5, set sample passwords with backend/local/set_account_password.py and restart the matching application. API sequence/access checks do not prove HTTP API connectivity or login.

Generate step 1 with backend/.venv/Scripts/python.exe supabase/scripts/generate_database_setup.py. Generate steps 2-5 with backend/.venv/Scripts/python.exe supabase/scripts/generate_validation_queries.py. Generation is offline; actual PostgreSQL execution remains necessary.
