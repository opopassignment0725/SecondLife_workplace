# Supabase PostgreSQL database project

The physical contract has 19 tables, 146 fields and 30 foreign keys. Formal DBML and dictionary stay in workplace. This directory owns executable database SQL and tooling.

| File or directory | Purpose |
|---|---|
| tables/create_table_*.sql | 19 per-entity CREATE statements |
| seeds/insert_mock_data_*.sql | 19 per-entity fictional data scripts |
| 001_create_all.sql | Ordered schema bundle; fresh installation only |
| 002_insert_all_mock_data.sql | Ordered seed transaction; 99 original fixture rows |
| 003_api_sequences_and_access.sql | TASK 3 ID sequences and direct Data API access restrictions |
| supplementary_indexes.sql / v1_Database_Integrity.sql | Supplementary PostgreSQL uniqueness rules |
| scripts/ | Schema generation, seed generation and business validation formerly in backend/seed |
| manifest.json | Entity/file mapping and seed row counts |
| generate_sql.py | Generates and checks TASK 1 SQL bundles |
| TASK1_acceptance.md | User-reported SQL Editor acceptance |

TASK 1 is already installed. Do not rerun CREATE or seed bundles against the populated project. Follow ../frontend__local_backend__supabase.md for TASK 3 startup and acceptance. A setval result such as 1016 is an ID sequence value; use backend/local/verify_database.py to check all 18 sequences and table access permissions.

PostgreSQL folds unquoted entity names to lowercase: ProductModels becomes productmodels. IDs follow the formal dictionary: entity prefix plus four digits (UID1001, PROD1001, CART1001). OfferRedemptions has a composite key; PlatformSettings uses setting_key. Timestamps represent UTC; monetary values are MYR. Seed password hashes are unusable placeholders; the local password setup CLI enables selected sample accounts.

Declared DBML constraints remain distinct from application invariants. offer_id uniqueness allows at most one redemption per offer. At most one offer per order item is enforced by the application. Foreign keys do not enforce that an order has at least one item: atomic checkout does. One-to-one UNIQUE foreign keys enforce at most one cart/payment/delivery for the applicable parent. Cart revision snapshots are historical tokens, not foreign keys. API writes use transactions and an advisory lock; manual SQL writes bypass that application locking protocol.

From the project root, run:

```powershell
& '.\backend\.venv\Scripts\python.exe' '.\supabase\generate_sql.py' --check
& '.\backend\.venv\Scripts\python.exe' '.\supabase\scripts\generate_schema.py' --check
& '.\backend\.venv\Scripts\python.exe' '.\supabase\scripts\002_seed_malaysia.py' --validate-only
```

The backend connects to Supabase PostgreSQL; the browser calls authenticated FastAPI endpoints. No database credentials belong in frontend files. Migration 003 revokes anon/authenticated CRUD on the 19 tables. Payment and refund actions remain explicitly simulated. TASK 4 cloud acceptance is a later stage.
