-- Run once in the existing Supabase project's SQL Editor.
-- Storage infrastructure only: no changes to the 19 business tables.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images', 'product-images', true, 2097152, ARRAY['image/jpeg'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Do not add anonymous/authenticated INSERT/UPDATE/DELETE policies.
-- The authenticated FastAPI seller endpoint writes with a server-only service key.
SELECT id, public, file_size_limit, allowed_mime_types
FROM storage.buckets WHERE id = 'product-images';
