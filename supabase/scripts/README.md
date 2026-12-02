# Supabase PostgreSQL schema and seed workflow

Use `supabase/schema/latest_Data_Dictionary.md` for field formats and `supabase/schema/latest_Database_Schema.dbml` for physical constraints. The current design contains 19 tables, 129 fields and 29 foreign keys. `supabase/v1_Database_Integrity.sql` supplies the two supplementary indexes.

## Local validation and generation

Run from `backend`:

```powershell
.\.venv\Scripts\python.exe ../supabase/scripts/generate_schema.py --check
.\.venv\Scripts\python.exe ../supabase/scripts/002_seed_malaysia.py --validate-only
.\.venv\Scripts\python.exe -m unittest tests.test_backend_workflow -v
```

These commands do not connect to Supabase. The generator validates dictionary/DBML agreement before producing SQL. Without `--check`, it writes only `seed/001_schema.sql`; it does not read or write diagram files. Its Python `generate()` function also returns an ERD string in memory for a separately authorized documentation workflow.

`sync_dictionary.py` updates the current report, latest plan and JSON fixture export from their current sources. It does not create retired documents or access protected asset directories. Run it only when those derived documents need refreshing.

## Initialization and insertion

1. Generate/review `001_schema.sql`. It includes a transaction, an explicit public search path, all declared table constraints and both supplementary indexes.
2. Apply the SQL to a fresh Supabase database. Existing tables cause failure; it is not an upgrade migration and contains no DROP statements.
3. Insert the fictional fixture only when desired:

```powershell
.\.venv\Scripts\python.exe ../supabase/scripts/002_seed_malaysia.py --apply
```

With no arguments, the seed runner performs offline validation only. Unknown arguments and conflicting modes fail before any connection. `--apply` checks public table columns, types, nullability, primary/unique keys, required named checks, foreign-key mappings and supplementary index structure before inserting all 99 rows in one transaction. Conflicting rows fail and roll back; they are not silently skipped or overwritten. Do not rerun on an already seeded database. Named CHECK presence is verified; semantic equivalence of every live CHECK expression is not yet compared.

## Validation boundaries

`schema_contract.py` checks dictionary/DBML agreement, field sets, formats, lengths, precision, nullability, simple declared status domains, references, unique keys and supplementary uniqueness in the fixture. `business_validation.py` additionally checks roles, ownership, inventory status, order item totals, redemption eligibility, completed-order receipts, buyer review eligibility, case subjects and administrator settings. This is fixture validation, not a full business API or a complete offline PostgreSQL CHECK evaluator.

IDs use the exact dictionary prefix plus four digits. CLR revisions are historical version tokens, not foreign keys; production allocation must avoid reuse of historical values. Password hashes are deliberately non-operational. FPX rows are demonstration payment records, not gateway confirmations.

All business data uses Supabase PostgreSQL. No database migrations or writes occur during API startup. Live database execution, concurrency and HTTP integration must be verified separately; the previous HTTP test attempt was blocked by Windows socket initialization.
