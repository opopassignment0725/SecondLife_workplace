# Address system — first review iteration

Base: tested vanilla frontend, unified Buyer/Seller account, commit 5620ef1 plus the previously applied vanilla conversion. This patch leaves product/catalog changes for a later iteration.

## Schema extension (migration 006)

The base 19-table, 129-field schema remains the pre-migration baseline for the existing setup/seed generation tools. Migration `supabase/migrations/006_address_preferences.sql` extends it to 133 fields. Apply after migrations 004 and 005, in an agreed test database only. Old backend releases with a strict 129-field check cannot operate against the extended schema. Do not apply to the group's shared project until the group agrees, has a database backup and coordinates deployment. A Git branch does not isolate a Supabase database. The patch installer does not connect to Supabase.

| Table | Field | Meaning |
|---|---|---|
| Addresses | full_address | varchar(255), complete formatted postal address |
| Addresses | address_label | varchar(40), address book label, defaults to Address |
| Addresses | address_parts | nullable JSONB, house, building, street, area, district, city, state, postcode; null for legacy records |
| Addresses | is_default | existing Boolean, default receiving/shipping address |
| Addresses | is_default_dispatch | Boolean, independent default sender address; unique per user where true |
| Orders | shipping_address_snapshot | varchar(255), original receiving address |
| Orders | dispatch_address_snapshot | nullable JSONB, name, phone, fullAddress at checkout; null for old orders or legacy sellers without a dispatch address |

No IDs, users, products or orders are removed. Existing saved addresses remain usable at checkout; edit them to supply structured fields before choosing them as a dispatch address. Existing sellers can set dispatch from Profile in either workspace. The default dispatch location determines public Users.region; the rest of the address is private. The API exposes the dispatch snapshot only to the seller of the order and administrators. Existing order addresses are not rewritten. New registration can skip the receiving address. New seller activation requires an existing structured address or a new dispatch address on the migrated schema. A dispatch-only address does not automatically become the receiving default. Both defaults can refer to the same record. Deleting a default dispatch requires selecting a replacement; removing a shipping default chooses another saved address if one exists.

The old schema is still accepted for unrelated operations and baseline tests. Do not use this compatibility path as a substitute for migration 006. A legacy region-only seller setup endpoint remains usable only on the old schema, and the new form requires the migrated schema. Final canonical Data Dictionary, DBML, generated DDL, ERD, seed utilities, schema preflight, and report need synchronization before merging or fresh-deployment release. This iteration deliberately keeps the existing generator contract intact rather than silently breaking its 129-field fixture tests.

## Official location suggestions

All 16 states and federal territories are available. Free-text city/postcode/district fallback is available. Download public datasets, then import locally:

- Postcodes: MCMC, https://data.gov.my/ms-MY/data-catalogue/poskod (CSV: https://storage.data.gov.my/dictionaries/postcodes.csv), CC BY 4.0.
- Optional districts: DOSM, https://data.gov.my/data-catalogue/population_district (CSV: https://storage.dosm.gov.my/population/population_district.csv), CC BY 4.0.

From `frontend/web`: `npm run addresses:import -- "C:\path\postcodes.csv" "C:\path\population_district.csv"`. Omit the second file if not needed. The importer normalizes state names and deduplicates source rows. It fails if the postcode input looks incomplete. These sources do not establish a district-to-postal-town mapping: district and city are independently suggested by state; city filters postcode suggestions. User-entered addresses are not sent to a data service. Suggestions do not guarantee deliverability. Malaysia postcode format is five digits before locality. No invented locations are bundled. The actual government CSV could not be downloaded in the build environment, so the real-data import still requires a local check.

## Verify before merging

1. Stop the old local frontend and backend. Apply patch from the repository root on the vanilla feature branch. The script checks original file content and stores backups. It does not commit, push or run SQL.
2. Run frontend syntax, tests, hosted build; run backend unittest discovery. These unit tests use offline fixtures; the complete suite must be run from the complete local repository.
3. Coordinate and back up the database, then apply migration 006 in the agreed test project, restart the backend. Do not run fresh-install SQL on existing data.
4. Browser: register with address, skip registration, invalid postcode and phone, back/continue, same address for dispatch, separate dispatch address, switch Buyer/Seller and edit both defaults, inspect public listings in another account, reject deleting active dispatch, place a test order and edit both addresses; order snapshots must remain unchanged. Check Admin access stays separate.
5. Verify the official data import, real PostgreSQL constraints, all original features, and synchronize schema documents before a PR. No product listing changes in this iteration.
