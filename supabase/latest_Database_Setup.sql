-- DESTRUCTIVE: authorised disposable SecondLife test data only.
-- STEP 1 ONLY: replaces 19 project tables; removes old API sequences. No seed or API setup.
-- Stop the backend and background jobs before execution; restart with the new code afterwards.
-- Supabase Auth/Storage and unrelated tables are not targeted. External dependencies cause failure.
-- No CASCADE and no DROP SCHEMA. All changes are in one transaction.
BEGIN;
SET LOCAL lock_timeout = '15s';
SET LOCAL statement_timeout = '120s';
SELECT pg_advisory_xact_lock(219419);
DO $secondlife_setup$
DECLARE setup_stage text; error_context text;
BEGIN
setup_stage := 'drop project tables';
DROP TABLE IF EXISTS public.users, public.addresses, public.categories, public.productmodels, public.products, public.wishlist, public.cart, public.cartitems, public.offers, public.orders, public.orderitems, public.offerredemptions, public.payments, public.deliveries, public.trackingevents, public.reviews, public.reportsdisputes, public.notifications, public.platformsettings RESTRICT;
setup_stage := 'drop API sequences';
DROP SEQUENCE IF EXISTS public.sl_uid_seq, public.sl_add_seq, public.sl_cat_seq, public.sl_mod_seq, public.sl_prod_seq, public.sl_wish_seq, public.sl_cart_seq, public.sl_cti_seq, public.sl_ofr_seq, public.sl_ord_seq, public.sl_oit_seq, public.sl_pay_seq, public.sl_dlv_seq, public.sl_evt_seq, public.sl_rev_seq, public.sl_cas_seq, public.sl_ntf_seq, public.sl_clr_seq RESTRICT;
-- Bundled source: 001_create_all.sql
-- Generated from latest_Data_Dictionary.md and latest_Database_Schema.dbml.
-- FRESH INSTALL ONLY. Existing tables cause an error; this is not an upgrade migration.
-- Apply using Supabase PostgreSQL SQL Editor. All timestamps store UTC.
SET LOCAL search_path TO public;

setup_stage := 'CREATE TABLE public.users';
CREATE TABLE public.users (
    user_id varchar(8) NOT NULL,
    name varchar(120) NOT NULL,
    region varchar(120),
    email varchar(120) NOT NULL,
    password_encoded varchar(36) NOT NULL,
    role varchar(20) NOT NULL,
    account_status varchar(50) DEFAULT 'ACTIVE' NOT NULL,
    created_at timestamp NOT NULL,
    CONSTRAINT pk_users PRIMARY KEY (user_id),
    CONSTRAINT uq_users_1 UNIQUE (email),
    CONSTRAINT chk_users_region CHECK (region IS NULL OR length(trim(region)) BETWEEN 2 AND 120),
    CONSTRAINT chk_users_id_format CHECK (user_id ~ '^UID[0-9]{4}$'),
    CONSTRAINT chk_users_1 CHECK (role IN ('BUYER', 'SELLER', 'ADMIN')),
    CONSTRAINT chk_users_2 CHECK (account_status IN ('ACTIVE', 'SUSPENDED', 'DEACTIVATED')),
    CONSTRAINT chk_users_password_encoded CHECK (password_encoded ~ '^[a-zA-Z0-9$#]{24,36}$' AND length(password_encoded) % 3 = 0)
);

setup_stage := 'CREATE TABLE public.addresses';
CREATE TABLE public.addresses (
    address_id varchar(8) NOT NULL,
    user_id varchar(8) NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    recipient_name varchar(120) NOT NULL,
    phone varchar(30) NOT NULL,
    full_address varchar(120) NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    CONSTRAINT pk_addresses PRIMARY KEY (address_id),
    CONSTRAINT chk_addresses_id_format CHECK (address_id ~ '^ADD[0-9]{4}$')
);

setup_stage := 'CREATE TABLE public.categories';
CREATE TABLE public.categories (
    category_id varchar(8) NOT NULL,
    category_name varchar(100) NOT NULL,
    CONSTRAINT pk_categories PRIMARY KEY (category_id),
    CONSTRAINT uq_categories_1 UNIQUE (category_name),
    CONSTRAINT chk_categories_id_format CHECK (category_id ~ '^CAT[0-9]{4}$')
);

setup_stage := 'CREATE TABLE public.productmodels';
CREATE TABLE public.productmodels (
    model_id varchar(8) NOT NULL,
    category_id varchar(8) NOT NULL REFERENCES public.categories(category_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    model_name varchar(120) NOT NULL,
    brand varchar(100),
    model_description varchar(120),
    created_at timestamp NOT NULL,
    CONSTRAINT pk_productmodels PRIMARY KEY (model_id),
    CONSTRAINT chk_productmodels_id_format CHECK (model_id ~ '^MOD[0-9]{4}$')
);

setup_stage := 'CREATE TABLE public.products';
CREATE TABLE public.products (
    product_id varchar(8) NOT NULL,
    model_id varchar(8) NOT NULL REFERENCES public.productmodels(model_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    seller_id varchar(8) NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    price decimal(10,2) NOT NULL,
    condition varchar(50) NOT NULL,
    appearance_note varchar(120),
    image_url varchar(120),
    minimum_offer_price decimal(10,2) NOT NULL,
    on_hand_qty integer NOT NULL,
    reserved_qty integer DEFAULT 0 NOT NULL,
    listing_enabled boolean DEFAULT true NOT NULL,
    created_at timestamp NOT NULL,
    CONSTRAINT pk_products PRIMARY KEY (product_id),
    CONSTRAINT chk_products_id_format CHECK (product_id ~ '^PROD[0-9]{4}$'),
    CONSTRAINT chk_products_image_url CHECK (image_url IS NULL OR image_url ~ '^https://[^[:space:]]+$'),
    CONSTRAINT chk_products_2 CHECK (price > 0 AND minimum_offer_price >= 0 AND minimum_offer_price <= price),
    CONSTRAINT chk_products_3 CHECK (on_hand_qty >= 0 AND reserved_qty >= 0 AND reserved_qty <= on_hand_qty)
);

setup_stage := 'CREATE TABLE public.wishlist';
CREATE TABLE public.wishlist (
    wishlist_id varchar(8) NOT NULL,
    user_id varchar(8) NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    product_id varchar(8) NOT NULL REFERENCES public.products(product_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    note varchar(120),
    created_at timestamp NOT NULL,
    CONSTRAINT pk_wishlist PRIMARY KEY (wishlist_id),
    CONSTRAINT uq_wishlist_1 UNIQUE (user_id, product_id),
    CONSTRAINT chk_wishlist_id_format CHECK (wishlist_id ~ '^WISH[0-9]{4}$')
);

setup_stage := 'CREATE TABLE public.cart';
CREATE TABLE public.cart (
    cart_id varchar(8) NOT NULL,
    user_id varchar(8) NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT pk_cart PRIMARY KEY (cart_id),
    CONSTRAINT uq_cart_1 UNIQUE (user_id),
    CONSTRAINT chk_cart_id_format CHECK (cart_id ~ '^CART[0-9]{4}$')
);

setup_stage := 'CREATE TABLE public.cartitems';
CREATE TABLE public.cartitems (
    cart_item_id varchar(8) NOT NULL,
    cart_id varchar(8) NOT NULL REFERENCES public.cart(cart_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    product_id varchar(8) NOT NULL REFERENCES public.products(product_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    quantity integer NOT NULL,
    item_status varchar(50) DEFAULT 'ACTIVE' NOT NULL,
    line_revision varchar(8) NOT NULL,
    CONSTRAINT pk_cartitems PRIMARY KEY (cart_item_id),
    CONSTRAINT uq_cartitems_1 UNIQUE (cart_id, product_id),
    CONSTRAINT chk_cartitems_id_format CHECK (cart_item_id ~ '^CTI[0-9]{4}$'),
    CONSTRAINT chk_cartitems_revision_format CHECK (line_revision ~ '^CLR[0-9]{4}$'),
    CONSTRAINT chk_cartitems_1 CHECK (item_status IN ('ACTIVE', 'SAVED_FOR_LATER')),
    CONSTRAINT chk_cartitems_2 CHECK (quantity > 0)
);

setup_stage := 'CREATE TABLE public.offers';
CREATE TABLE public.offers (
    offer_id varchar(8) NOT NULL,
    product_id varchar(8) NOT NULL REFERENCES public.products(product_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    buyer_id varchar(8) NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    offer_price decimal(10,2) NOT NULL,
    offer_status varchar(50) DEFAULT 'PENDING' NOT NULL,
    created_at timestamp NOT NULL,
    expires_at timestamp NOT NULL,
    decided_at timestamp,
    CONSTRAINT pk_offers PRIMARY KEY (offer_id),
    CONSTRAINT chk_offers_id_format CHECK (offer_id ~ '^OFR[0-9]{4}$'),
    CONSTRAINT chk_offers_1 CHECK (offer_status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'WITHDRAWN')),
    CONSTRAINT chk_offers_2 CHECK (offer_price > 0),
    CONSTRAINT chk_offers_3 CHECK (expires_at > created_at)
);

setup_stage := 'CREATE TABLE public.orders';
CREATE TABLE public.orders (
    order_id varchar(8) NOT NULL,
    buyer_id varchar(8) NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    seller_id varchar(8) NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    order_status varchar(50) DEFAULT 'PENDING' NOT NULL,
    created_at timestamp NOT NULL,
    expires_at timestamp NOT NULL,
    cancellation_reason varchar(120),
    recipient_name_snapshot varchar(120) NOT NULL,
    phone_snapshot varchar(100) NOT NULL,
    shipping_address_snapshot varchar(120) NOT NULL,
    CONSTRAINT pk_orders PRIMARY KEY (order_id),
    CONSTRAINT chk_orders_id_format CHECK (order_id ~ '^ORD[0-9]{4}$'),
    CONSTRAINT chk_orders_1 CHECK (order_status IN ('PENDING', 'PAID', 'COMPLETED', 'CANCELLED')),
    CONSTRAINT chk_orders_2 CHECK (buyer_id <> seller_id),
    CONSTRAINT chk_orders_3 CHECK (expires_at > created_at),
    CONSTRAINT chk_orders_4 CHECK (order_status <> 'CANCELLED' OR cancellation_reason IS NOT NULL)
);

setup_stage := 'CREATE TABLE public.orderitems';
CREATE TABLE public.orderitems (
    order_item_id varchar(8) NOT NULL,
    order_id varchar(8) NOT NULL REFERENCES public.orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    product_id varchar(8) NOT NULL REFERENCES public.products(product_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    quantity integer NOT NULL,
    unit_price_snapshot decimal(10,2) NOT NULL,
    product_title_snapshot varchar(120) NOT NULL,
    product_condition_snapshot varchar(50) NOT NULL,
    source_cart_line_revision varchar(8) NOT NULL,
    CONSTRAINT pk_orderitems PRIMARY KEY (order_item_id),
    CONSTRAINT uq_orderitems_1 UNIQUE (source_cart_line_revision),
    CONSTRAINT uq_orderitems_2 UNIQUE (order_id, product_id),
    CONSTRAINT chk_orderitems_id_format CHECK (order_item_id ~ '^OIT[0-9]{4}$'),
    CONSTRAINT chk_orderitems_revision_format CHECK (source_cart_line_revision ~ '^CLR[0-9]{4}$'),
    CONSTRAINT chk_orderitems_1 CHECK (quantity > 0 AND unit_price_snapshot > 0)
);

setup_stage := 'CREATE TABLE public.offerredemptions';
CREATE TABLE public.offerredemptions (
    order_item_id varchar(8) NOT NULL REFERENCES public.orderitems(order_item_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    offer_id varchar(8) NOT NULL REFERENCES public.offers(offer_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT pk_offerredemptions PRIMARY KEY (offer_id)
);

setup_stage := 'CREATE TABLE public.payments';
CREATE TABLE public.payments (
    payment_id varchar(8) NOT NULL,
    order_id varchar(8) NOT NULL REFERENCES public.orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    amount decimal(10,2) NOT NULL,
    payment_method varchar(50) NOT NULL,
    payment_status varchar(50) DEFAULT 'PENDING' NOT NULL,
    paid_at timestamp,
    refund_amount decimal(10,2) DEFAULT 0 NOT NULL,
    refund_reason varchar(120),
    refunded_at timestamp,
    transaction_ref varchar(100),
    CONSTRAINT pk_payments PRIMARY KEY (payment_id),
    CONSTRAINT uq_payments_1 UNIQUE (order_id),
    CONSTRAINT chk_payments_id_format CHECK (payment_id ~ '^PAY[0-9]{4}$'),
    CONSTRAINT chk_payments_1 CHECK (payment_status IN ('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED')),
    CONSTRAINT chk_payments_3 CHECK (amount > 0 AND refund_amount >= 0 AND refund_amount <= amount),
    CONSTRAINT chk_payments_4 CHECK (payment_status NOT IN ('SUCCESS','REFUNDED') OR paid_at IS NOT NULL),
    CONSTRAINT chk_payments_refund CHECK ((payment_status <> 'REFUNDED' AND refund_amount = 0 AND refunded_at IS NULL) OR (payment_status = 'REFUNDED' AND refund_amount > 0 AND refunded_at IS NOT NULL AND refund_reason IS NOT NULL))
);

setup_stage := 'CREATE TABLE public.deliveries';
CREATE TABLE public.deliveries (
    delivery_id varchar(8) NOT NULL,
    order_id varchar(8) NOT NULL REFERENCES public.orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    courier_name varchar(100) NOT NULL,
    tracking_number varchar(100) NOT NULL,
    delivery_status varchar(50) DEFAULT 'PENDING' NOT NULL,
    next_auto_advance_at timestamp,
    receipt_confirmed_at timestamp,
    CONSTRAINT pk_deliveries PRIMARY KEY (delivery_id),
    CONSTRAINT uq_deliveries_1 UNIQUE (order_id),
    CONSTRAINT chk_deliveries_id_format CHECK (delivery_id ~ '^DLV[0-9]{4}$'),
    CONSTRAINT chk_deliveries_1 CHECK (delivery_status IN ('PENDING', 'SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED')),
    CONSTRAINT chk_deliveries_deadline CHECK (delivery_status NOT IN ('SHIPPED','IN_TRANSIT','DELIVERED') OR next_auto_advance_at IS NOT NULL),
    CONSTRAINT chk_deliveries_receipt CHECK (receipt_confirmed_at IS NULL OR delivery_status = 'DELIVERED')
);

setup_stage := 'CREATE TABLE public.trackingevents';
CREATE TABLE public.trackingevents (
    event_id varchar(8) NOT NULL,
    delivery_id varchar(8) NOT NULL REFERENCES public.deliveries(delivery_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    event_type varchar(50) NOT NULL,
    event_time timestamp NOT NULL,
    remarks varchar(120),
    CONSTRAINT pk_trackingevents PRIMARY KEY (event_id),
    CONSTRAINT uq_trackingevents_1 UNIQUE (delivery_id, event_type),
    CONSTRAINT chk_trackingevents_id_format CHECK (event_id ~ '^EVT[0-9]{4}$'),
    CONSTRAINT chk_trackingevents_1 CHECK (event_type IN ('SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'RECEIPT_CONFIRMED', 'CANCELLED'))
);

setup_stage := 'CREATE TABLE public.reviews';
CREATE TABLE public.reviews (
    review_id varchar(8) NOT NULL,
    order_id varchar(8) NOT NULL REFERENCES public.orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    reviewer_id varchar(8) NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    rating integer NOT NULL,
    comment varchar(120),
    created_at timestamp NOT NULL,
    removed_at timestamp,
    CONSTRAINT pk_reviews PRIMARY KEY (review_id),
    CONSTRAINT uq_reviews_1 UNIQUE (order_id),
    CONSTRAINT chk_reviews_id_format CHECK (review_id ~ '^REV[0-9]{4}$'),
    CONSTRAINT chk_reviews_1 CHECK (rating BETWEEN 1 AND 5)
);

setup_stage := 'CREATE TABLE public.reportsdisputes';
CREATE TABLE public.reportsdisputes (
    case_id varchar(8) NOT NULL,
    order_id varchar(8) REFERENCES public.orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    reporter_id varchar(8) NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    reported_user_id varchar(8) REFERENCES public.users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    product_id varchar(8) REFERENCES public.products(product_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    case_type varchar(50) NOT NULL,
    description varchar(120) NOT NULL,
    case_status varchar(50) DEFAULT 'OPEN' NOT NULL,
    resolved_by varchar(8) REFERENCES public.users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    resolution_note varchar(120),
    evidence_url varchar(120),
    created_at timestamp NOT NULL,
    resolved_at timestamp,
    CONSTRAINT pk_reportsdisputes PRIMARY KEY (case_id),
    CONSTRAINT chk_reportsdisputes_id_format CHECK (case_id ~ '^CAS[0-9]{4}$'),
    CONSTRAINT chk_reportsdisputes_1 CHECK (case_type IN ('USER_REPORT', 'PRODUCT_REPORT', 'ORDER_DISPUTE')),
    CONSTRAINT chk_reportsdisputes_2 CHECK (case_status IN ('OPEN', 'RESOLVED', 'WITHDRAWN')),
    CONSTRAINT chk_reportsdisputes_3 CHECK ((case_type = 'USER_REPORT' AND reported_user_id IS NOT NULL AND product_id IS NULL AND order_id IS NULL) OR (case_type = 'PRODUCT_REPORT' AND product_id IS NOT NULL AND reported_user_id IS NULL AND order_id IS NULL) OR (case_type = 'ORDER_DISPUTE' AND order_id IS NOT NULL AND reported_user_id IS NULL AND product_id IS NULL)),
    CONSTRAINT chk_reportsdisputes_4 CHECK (case_status <> 'RESOLVED' OR (resolved_by IS NOT NULL AND resolution_note IS NOT NULL))
);

setup_stage := 'CREATE TABLE public.notifications';
CREATE TABLE public.notifications (
    notification_id varchar(8) NOT NULL,
    recipient_id varchar(8) NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    event_key varchar(100) NOT NULL,
    message varchar(120) NOT NULL,
    created_at timestamp NOT NULL,
    read_at timestamp,
    CONSTRAINT pk_notifications PRIMARY KEY (notification_id),
    CONSTRAINT uq_notifications_1 UNIQUE (recipient_id, event_key),
    CONSTRAINT chk_notifications_id_format CHECK (notification_id ~ '^NTF[0-9]{4}$')
);

setup_stage := 'CREATE TABLE public.platformsettings';
CREATE TABLE public.platformsettings (
    setting_key varchar(100) NOT NULL,
    setting_value varchar(120) NOT NULL,
    value_type varchar(50) NOT NULL,
    description varchar(120) NOT NULL,
    updated_by varchar(8) NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    updated_at timestamp NOT NULL,
    CONSTRAINT pk_platformsettings PRIMARY KEY (setting_key),
    CONSTRAINT chk_platformsettings_1 CHECK (value_type IN ('INTEGER', 'DECIMAL', 'BOOLEAN'))
);

-- Supplementary PostgreSQL indexes for the v2 dictionary and aligned DBML.
-- Included by backend/seed/001_schema.sql inside its fresh-install transaction.
-- On existing databases, review schema/data migration first; this file does not
-- convert old identifiers, add missing fields, or change existing column types.
-- Declared PK/FK/UNIQUE/CHECK constraints live in latest_Database_Schema.dbml.
setup_stage := 'CREATE UNIQUE INDEX IF NOT EXISTS uq_addresses_one_default_per_user';
CREATE UNIQUE INDEX IF NOT EXISTS uq_addresses_one_default_per_user
ON public.addresses (user_id) WHERE is_default = TRUE;

-- Global cart revision uniqueness supports optimistic concurrency. Historical
-- OrderItems.source_cart_line_revision is a snapshot, NOT a foreign key.
setup_stage := 'CREATE UNIQUE INDEX IF NOT EXISTS uq_cartitems_line_revision';
CREATE UNIQUE INDEX IF NOT EXISTS uq_cartitems_line_revision
ON public.cartitems (line_revision);

-- Cross-table ownership, eligible single-offer application per purchased line,
-- immutable snapshots, status transitions and ACID inventory updates are
-- transactional application invariants, not claims made by these indexes.

EXCEPTION WHEN OTHERS THEN
GET STACKED DIAGNOSTICS error_context = PG_EXCEPTION_CONTEXT;
RAISE EXCEPTION USING ERRCODE = SQLSTATE, MESSAGE = format('SecondLife setup failed at [%s]: %s', setup_stage, SQLERRM), DETAIL = error_context;
END;
$secondlife_setup$;
DO $$ BEGIN IF (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name IN ('users','addresses','categories','productmodels','products','wishlist','cart','cartitems','offers','orders','orderitems','offerredemptions','payments','deliveries','trackingevents','reviews','reportsdisputes','notifications','platformsettings')) <> 129 THEN RAISE EXCEPTION 'Expected exactly 129 project fields'; END IF; END $$;
COMMIT;
SELECT count(DISTINCT table_name) AS project_tables, count(*) AS project_fields FROM information_schema.columns WHERE table_schema='public' AND table_name IN ('users','addresses','categories','productmodels','products','wishlist','cart','cartitems','offers','orders','orderitems','offerredemptions','payments','deliveries','trackingevents','reviews','reportsdisputes','notifications','platformsettings');
-- Continue with step 2: latest_Validate_All_Create_Tables.sql
