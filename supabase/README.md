# Supabase PostgreSQL database project

The physical contract has 19 tables, 129 fields and 29 foreign keys. Formal DBML and dictionary stay in workplace. This directory owns executable database SQL and tooling.

| File or directory | Purpose |
|---|---|
| latest_Database_Setup.sql | Step 1: replace disposable project tables with the empty 127-field schema |
| latest_Validate_All_Create_Tables.sql | Step 2: validate schema |
| latest_Insert_All_Mock_Data.sql | Step 3: insert 99 fixture records once |
| latest_Validate_All_Mock_Data.sql | Step 4: validate exact fixture contents |
| latest_API_Sequences_And_Access.sql | Step 5: configure and check API sequences/access |
| DATABASE_SETUP.md | Current setup instructions |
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

The approved installation entry point is `latest_Database_Setup.sql`: it replaces all disposable project data and installs the 127-field schema. Follow `DATABASE_SETUP.md`. Database execution is separate from file generation; do not assume installation has already completed.

PostgreSQL folds unquoted entity names to lowercase: ProductModels becomes productmodels. IDs follow the formal dictionary: entity prefix plus four digits (UID1001, PROD1001, CART1001). OfferRedemptions uses offer_id as its sole primary key; PlatformSettings uses setting_key. Timestamps represent UTC; monetary values are MYR. Seed encoded credentials are unusable placeholders; the local password setup CLI enables selected sample accounts.

Declared DBML constraints remain distinct from application invariants. offer_id uniqueness allows at most one redemption per offer. At most one offer per order item is enforced by the application. Foreign keys do not enforce that an order has at least one item: atomic checkout does. One-to-one UNIQUE foreign keys enforce at most one cart/payment/delivery for the applicable parent. Cart revision snapshots are historical tokens, not foreign keys. API writes use transactions and an advisory lock; manual SQL writes bypass that application locking protocol.

From the project root, run:

```powershell
& '.\backend\.venv\Scripts\python.exe' '.\supabase\generate_sql.py' --check
& '.\backend\.venv\Scripts\python.exe' '.\supabase\scripts\generate_schema.py' --check
& '.\backend\.venv\Scripts\python.exe' '.\supabase\scripts\002_seed_malaysia.py' --validate-only
```

The backend connects to Supabase PostgreSQL; the browser calls authenticated FastAPI endpoints. No database credentials belong in frontend files. Migration 003 revokes anon/authenticated CRUD on the 19 tables. Payment and refund actions remain explicitly simulated. TASK 4 cloud acceptance is a later stage.
