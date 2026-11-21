-- Supplementary PostgreSQL indexes for the v2 dictionary and aligned DBML.
-- Included by backend/seed/001_schema.sql inside its fresh-install transaction.
-- On existing databases, review schema/data migration first; this file does not
-- convert old identifiers, add missing fields, or change existing column types.
-- Declared PK/FK/UNIQUE/CHECK constraints live in latest_Database_Schema.dbml.
CREATE UNIQUE INDEX IF NOT EXISTS uq_addresses_one_default_per_user
ON Addresses (user_id) WHERE is_default = TRUE;

-- Global cart revision uniqueness supports optimistic concurrency. Historical
-- OrderItems.source_cart_line_revision is a snapshot, NOT a foreign key.
CREATE UNIQUE INDEX IF NOT EXISTS uq_cartitems_line_revision
ON CartItems (line_revision);

-- Cross-table ownership, eligible single-offer application per purchased line,
-- immutable snapshots, status transitions and ACID inventory updates are
-- transactional application invariants, not claims made by these indexes.
