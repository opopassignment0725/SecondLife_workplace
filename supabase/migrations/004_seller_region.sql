-- Experimental database only. Additive migration; no invented legacy locations.
BEGIN;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS region varchar(120);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_users_region' AND conrelid = 'public.users'::regclass) THEN
    ALTER TABLE public.users ADD CONSTRAINT chk_users_region CHECK (region IS NULL OR length(trim(region)) BETWEEN 2 AND 120);
  END IF;
END $$;
COMMIT;
