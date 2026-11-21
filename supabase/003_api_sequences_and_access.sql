-- TASK 3 supplementary migration: sequences, not additional business tables.
-- Apply once to the existing Supabase development project before API writes.
-- Re-running preserves sequence high-water marks. No rows are deleted.
BEGIN;
SELECT pg_advisory_xact_lock(219419);
CREATE SEQUENCE IF NOT EXISTS public.sl_uid_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_uid_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(user_id FROM '[0-9]+$')::bigint),0)+1 FROM public.users), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_uid_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_add_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_add_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(address_id FROM '[0-9]+$')::bigint),0)+1 FROM public.addresses), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_add_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_cat_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_cat_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(category_id FROM '[0-9]+$')::bigint),0)+1 FROM public.categories), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_cat_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_mod_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_mod_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(model_id FROM '[0-9]+$')::bigint),0)+1 FROM public.productmodels), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_mod_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_prod_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_prod_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(product_id FROM '[0-9]+$')::bigint),0)+1 FROM public.products), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_prod_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_wish_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_wish_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(wishlist_id FROM '[0-9]+$')::bigint),0)+1 FROM public.wishlist), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_wish_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_cart_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_cart_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(cart_id FROM '[0-9]+$')::bigint),0)+1 FROM public.cart), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_cart_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_cti_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_cti_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(cart_item_id FROM '[0-9]+$')::bigint),0)+1 FROM public.cartitems), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_cti_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_ofr_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_ofr_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(offer_id FROM '[0-9]+$')::bigint),0)+1 FROM public.offers), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_ofr_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_ord_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_ord_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(order_id FROM '[0-9]+$')::bigint),0)+1 FROM public.orders), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_ord_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_oit_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_oit_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(order_item_id FROM '[0-9]+$')::bigint),0)+1 FROM public.orderitems), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_oit_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_pay_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_pay_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(payment_id FROM '[0-9]+$')::bigint),0)+1 FROM public.payments), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_pay_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_dlv_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_dlv_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(delivery_id FROM '[0-9]+$')::bigint),0)+1 FROM public.deliveries), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_dlv_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_evt_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_evt_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(event_id FROM '[0-9]+$')::bigint),0)+1 FROM public.trackingevents), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_evt_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_rev_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_rev_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(review_id FROM '[0-9]+$')::bigint),0)+1 FROM public.reviews), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_rev_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_cas_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_cas_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(case_id FROM '[0-9]+$')::bigint),0)+1 FROM public.reportsdisputes), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_cas_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_ntf_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_ntf_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(notification_id FROM '[0-9]+$')::bigint),0)+1 FROM public.notifications), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_ntf_seq)), false);
CREATE SEQUENCE IF NOT EXISTS public.sl_clr_seq MINVALUE 1 MAXVALUE 9999 NO CYCLE;
SELECT setval('public.sl_clr_seq', GREATEST((SELECT COALESCE(MAX(SUBSTRING(revision FROM '[0-9]+$')::bigint),0)+1 FROM (SELECT line_revision AS revision FROM public.cartitems UNION ALL SELECT source_cart_line_revision FROM public.orderitems) r), (SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END FROM public.sl_clr_seq)), false);
-- All browser traffic uses FastAPI; do not expose these private tables via the Supabase Data API.
REVOKE ALL ON TABLE public.users, public.addresses, public.categories, public.productmodels, public.products, public.wishlist, public.cart, public.cartitems, public.offers, public.orders, public.orderitems, public.offerredemptions, public.payments, public.deliveries, public.trackingevents, public.reviews, public.reportsdisputes, public.notifications, public.platformsettings FROM anon, authenticated;
COMMIT;
