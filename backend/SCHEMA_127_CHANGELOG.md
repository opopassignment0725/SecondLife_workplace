# Implementation status — approved updated(1).md

Local implementation updated on 2026-11-28. This is a code change, not a deployment or a claim of live acceptance.

## Implemented

- 19 tables, 127 fields and 29 foreign keys in the dictionary, DBML and generated PostgreSQL DDL. All text capacities are at most 120 characters.
- Addresses use `full_address`. Orders retain recipient name, phone and `shipping_address_snapshot`; they no longer reference the editable address record.
- Removed `item_type`, persisted product status, seller reputation caches, refund status, three delivery milestone timestamps and tracking source. Their required display values are derived from retained records.
- `password_encoded` implements the approved 73-character, three-code-per-character substitution scheme. Input is 8–12 characters and output is 24–36. Credentials are never returned by the state API. Existing hashes require password resets.
- One review row per order, owned by its buyer after completion. Edit and restore update the same row.
- Historical cart revisions are unique across order items. Repeated checkout returns the existing order; cancellation requires a new cart revision before another checkout.
- Refund approval still uses the existing decision JSON. Server validation measures the entire serialized record against 120 characters; the frontend prevents an oversized decision from being submitted. Partial refunds remain supported and execution is idempotent.
- The API reports a schema mismatch instead of using the incompatible database. Restart after migration to refresh reflected metadata.
- Frontend input forms, state mapping, production bundle, 19 CREATE scripts and 19 INSERT scripts are synchronized. The 99-row executable fixture remains distinct from the report's smaller sample dataset.
- Normalization, dictionary, report database sections, physical ERD source and editable UML attributes/constraints have been synchronized. Existing exported diagram JPG files have not been regenerated; re-export them from the updated editable sources before submitting the report.

## Verification

- 45 backend tests passed: business workflow/security, schema/seed integrity, generator checks, frontend hosting, Render configuration and two configuration-only foundation tests.
- 12 frontend workflow tests passed.
- TypeScript type checking and Vite production build passed.
- Python compilation, generated SQL freshness, fixture validation and `git diff --check` passed.
- Full unittest discovery was attempted. Five HTTP foundation tests could not be completed because Windows socket-pair initialization blocks before ASGI request handling. These are not counted as passes. Run the full suite again in an environment where local sockets work.
- No live database was modified. The replacement setup script has not been exercised on an actual PostgreSQL server in this change. Browser acceptance against a migrated backend remains outstanding.

## Database setup

Use `../supabase/latest_Database_Setup.sql` with `../supabase/DATABASE_SETUP.md`.
The owner has authorised replacement of all disposable test data. Only the 127-field
design is supported. Stop backend writes, execute the complete setup script once,
set sample account passwords and restart the matching application. Verify with
`local/check_database_layout.py` and `local/verify_database.py --exercise`.
Generating the setup file does not execute it against Supabase.
