-- Optional public original price; Products.price remains the actual selling price.
-- Deploy compatible repository.py before running this migration.
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS original_price numeric(10,2)
    CONSTRAINT chk_products_original_price CHECK (original_price IS NULL OR original_price >= price);
