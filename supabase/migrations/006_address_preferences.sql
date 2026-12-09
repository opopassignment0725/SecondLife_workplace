-- Apply only after all group members agree to update their backend.
-- Additive migration. Existing addresses and order history are retained.
BEGIN;
ALTER TABLE public.addresses
  ALTER COLUMN full_address TYPE varchar(255),
  ADD COLUMN IF NOT EXISTS address_label varchar(40) NOT NULL DEFAULT 'Address',
  ADD COLUMN IF NOT EXISTS address_parts jsonb,
  ADD COLUMN IF NOT EXISTS is_default_dispatch boolean NOT NULL DEFAULT false;
ALTER TABLE public.orders
  ALTER COLUMN shipping_address_snapshot TYPE varchar(255),
  ADD COLUMN IF NOT EXISTS dispatch_address_snapshot jsonb;
CREATE UNIQUE INDEX IF NOT EXISTS uq_addresses_default_dispatch
  ON public.addresses(user_id) WHERE is_default_dispatch;
COMMIT;
