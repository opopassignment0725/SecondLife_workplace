# Product photo uploads

## Behaviour

- Create/Edit listing shows **+ Upload photo** when empty and **Change photo** when a photo exists. No empty preview is shown. A successful upload expands the preview.
- Publish listing / Save listing is disabled without a photo, during upload/save, or after a failed replacement. Retry the upload to resolve a failure. An existing photo can be retained without uploading it again.
- Seller selects a JPG, PNG or WebP up to 2 MiB / 20 megapixels. FastAPI validates actual image content, applies orientation, strips metadata and writes a JPEG up to 1600 pixels to Supabase Storage.
- Only authenticated active sellers may upload. A signed, seller-bound receipt is required when creating or replacing an image URL. The service key stays on the backend. Buyers load the public image URL without credentials.
- Existing NULL images remain readable; a seller must add a photo before saving that listing. Sold listings remain read-only. A failed upload leaves the old stored listing untouched.
- Products.image_url remains varchar(120), nullable for legacy data. No table/field changes: 19 business tables, 129 fields. Mandatory photo is an application invariant, not a database NOT NULL constraint.
- Images use unique paths. Replacing a photo does not overwrite its old Storage object. Cancelled edits and replaced images can leave unused objects; no automatic deletion is implemented. Delete unused objects through Storage only after checking current Products.image_url values.
- Order thumbnails continue using the current product photo; historical order text and prices are unchanged.

## Configure the existing deployment

1. Migration `supabase/migrations/005_product_image_url.sql` should already be applied from the image-link phase. Do not rerun create-all or fixture seed scripts.
2. In the same Supabase project, open SQL Editor and run `supabase/storage/product_images.sql`. It creates/updates the public `product-images` bucket with a 2 MiB limit and JPEG MIME type. No public write policies are required; do not add anonymous insert/update/delete policies.
3. In Render > Environment add `SUPABASE_URL=https://<project-ref>.supabase.co` and `SUPABASE_SERVICE_ROLE_KEY=<legacy service_role API key>`. Get these from the Supabase project settings. This is not the database password or anon/publishable key. Do not put this key in frontend settings, Git or chat. Retain the existing stable AUTH_SECRET.
4. For local testing, put the same variables in backend/.env. Render uses its environment settings, not local .env files.
5. Push/deploy the source after Storage configuration is ready. The build installs Pillow from backend/requirements.txt. Health/readiness alone do not verify Storage.
6. As Seller, open an image-less listing: only the upload entry appears and Save listing is disabled. Upload a real photo, confirm the preview, save, refresh, and verify it in Buyer catalog/detail/wishlist/cart. Repeat for a new listing and a replacement photo.
7. Try an unsupported file and an oversized file: an error must appear and saving must stay blocked. A failed replacement must not change the previously saved listing. Check Buyer/Admin cannot upload. Close/reopen and edit a listing with an existing photo without reuploading.

## Validation and document status

Offline backend tests cover content validation, size/type rejection, Storage requests/failures, seller ownership, upload receipts, required photos and existing business workflows. Frontend checks cover form gating and preview, navigation and production build. Live Storage setup/upload acceptance still requires the above deployment steps.

Data dictionary and report describe the application invariant. DBML/ERD/UML attributes and relationships remain unchanged from the 129-field version. Previously exported raster diagrams still need final re-export from their editable sources.

Official references: [Storage access control](https://supabase.com/docs/guides/storage/security/access-control), [public downloads](https://supabase.com/docs/guides/storage/serving/downloads), [bucket creation](https://supabase.com/docs/guides/storage/buckets/creating-buckets).
