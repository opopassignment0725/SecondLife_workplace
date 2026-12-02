# Product images

## Implemented

- Products.image_url: nullable Text / PostgreSQL varchar(120). The schema now has 19 tables, 129 fields and 29 foreign keys.
- Sellers can add, replace, preview or clear a public HTTPS image link in Create/Edit listing. Sold listings retain their existing read-only behavior.
- The shared image component displays the link in catalog cards, product detail, wishlist, cart and other existing product thumbnails; seller/admin listings also show a thumbnail.
- Blank, invalid or failed images use the existing placeholder. Replacement links can load after a previous failure. The browser loads images directly with no-referrer; the backend does not download them.
- API validation checks length, HTTPS, host, credentials, fragments, whitespace and port. DB CHECK enforces HTTPS prefix and absence of whitespace. URL availability and actual image content are not database constraints.
- An omitted imageUrl property preserves the current link when an older client edits a listing; explicit blank/null clears it. Listing ownership and role checks remain in place.
- Historical order text/price snapshots are unchanged. Product thumbnails use the current listing image; no additional image snapshot field was added.

## Existing deployment: order of operations

1. In the existing Supabase project's SQL Editor, run only `supabase/migrations/005_product_image_url.sql`. It adds the nullable field and constraint without changing existing product rows or loading sample data. Check the returned column definition: character varying, 120, YES.
2. Deploy the updated source to Render. The new API expects 129 fields; an old running API expects 128, so perform migration and deployment together in a short maintenance window.
3. Confirm /health and /ready, then sign in and open the product list. Readiness alone is not schema/business acceptance.
4. As Seller, edit an available product and paste a real public HTTPS image URL (up to 120 characters), save, refresh, and verify the same photo in Buyer catalog, detail, wishlist and cart.
5. Test a broken HTTPS image URL (placeholder), replace it with a working image, then clear it and save. Existing product/stock/order data must remain intact.

Do not run create-all, latest_Database_Setup.sql or mock-data seed scripts on the existing database. Those files were regenerated for fresh installations only. No migration, Git push or Render deployment was performed in this implementation task.

This feature accepts links, not file uploads. A webpage URL is not necessarily an image URL. Existing products and fixtures remain NULL until a seller supplies an actual photo; no unrelated stock photography was assigned to products.

## Documents and verification

Data dictionary, DBML, normalization, project plan, report dictionary, generated SQL and fixtures, Mermaid ERD, and both editable draw.io UML class sources include image_url. Entity relationships are unchanged. Previously exported raster UML images are historical and must be re-exported in the final documentation phase; editable source is authoritative.

Verification: frontend typecheck, workflow/navigation/image tests and hosted production build passed; all 70 backend tests passed. These tests cover image save/read/replace/clear, old-client preservation, invalid URLs, seller ownership, pre-migration schema rejection, and document/schema consistency. Live migration and real remote-photo loading still require deployment acceptance.
