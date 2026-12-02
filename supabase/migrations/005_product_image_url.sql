-- Existing databases: additive migration only. No rows are deleted or seeded.
-- Apply before deploying the 129-field API. Existing image values remain NULL.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS image_url varchar(120);
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='products' AND column_name='image_url'
      AND data_type='character varying' AND character_maximum_length=120 AND is_nullable='YES'
  ) THEN RAISE EXCEPTION 'Unexpected Products.image_url definition; migration aborted'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='chk_products_image_url'
                 AND conrelid='public.products'::regclass) THEN
    ALTER TABLE public.products ADD CONSTRAINT chk_products_image_url
      CHECK (image_url IS NULL OR image_url ~ '^https://[^[:space:]]+$');
  END IF;
END $$;
COMMIT;

SELECT column_name, data_type, character_maximum_length, is_nullable
FROM information_schema.columns
WHERE table_schema='public' AND table_name='products' AND column_name='image_url';
