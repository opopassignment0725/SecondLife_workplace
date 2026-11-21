-- Generated from latest_Data_Dictionary.md and latest_Database_Schema.dbml.
-- FRESH INSTALL ONLY. Existing tables cause an error; this is not an upgrade migration.
-- Apply using Supabase PostgreSQL SQL Editor. All timestamps store UTC.
BEGIN;
SET LOCAL search_path TO public;

CREATE TABLE Users (
    user_id varchar(8) NOT NULL,
    name varchar(120) NOT NULL,
    email varchar(255) NOT NULL,
    password_hash varchar(255) NOT NULL,
    role varchar(20) NOT NULL,
    account_status varchar(50) DEFAULT 'ACTIVE' NOT NULL,
    created_at timestamp NOT NULL,
    reputation_score decimal(3,2),
    review_count integer DEFAULT 0 NOT NULL,
    is_trusted_seller boolean DEFAULT false NOT NULL,
    CONSTRAINT pk_users PRIMARY KEY (user_id),
    CONSTRAINT uq_users_1 UNIQUE (email),
    CONSTRAINT chk_users_id_format CHECK (user_id ~ '^UID[0-9]{4}$'),
    CONSTRAINT chk_users_1 CHECK (role IN ('BUYER', 'SELLER', 'ADMIN')),
    CONSTRAINT chk_users_2 CHECK (account_status IN ('ACTIVE', 'SUSPENDED', 'DEACTIVATED')),
    CONSTRAINT chk_users_3 CHECK (review_count >= 0),
    CONSTRAINT chk_users_4 CHECK (reputation_score IS NULL OR reputation_score BETWEEN 1 AND 5)
);

CREATE TABLE Addresses (
    address_id varchar(8) NOT NULL,
    user_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    recipient_name varchar(120) NOT NULL,
    phone varchar(30) NOT NULL,
    address_line varchar(255) NOT NULL,
    city varchar(100) NOT NULL,
    postcode varchar(20) NOT NULL,
    state varchar(100) NOT NULL,
    country varchar(100) NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    CONSTRAINT pk_addresses PRIMARY KEY (address_id),
    CONSTRAINT chk_addresses_id_format CHECK (address_id ~ '^ADD[0-9]{4}$')
);

CREATE TABLE Categories (
    category_id varchar(8) NOT NULL,
    category_name varchar(100) NOT NULL,
    CONSTRAINT pk_categories PRIMARY KEY (category_id),
    CONSTRAINT uq_categories_1 UNIQUE (category_name),
    CONSTRAINT chk_categories_id_format CHECK (category_id ~ '^CAT[0-9]{4}$')
);

CREATE TABLE ProductModels (
    model_id varchar(8) NOT NULL,
    category_id varchar(8) NOT NULL REFERENCES Categories(category_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    model_name varchar(150) NOT NULL,
    brand varchar(100),
    item_type varchar(100) NOT NULL,
    model_description text,
    created_at timestamp NOT NULL,
    CONSTRAINT pk_productmodels PRIMARY KEY (model_id),
    CONSTRAINT chk_productmodels_id_format CHECK (model_id ~ '^MOD[0-9]{4}$')
);

CREATE TABLE Products (
    product_id varchar(8) NOT NULL,
    model_id varchar(8) NOT NULL REFERENCES ProductModels(model_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    seller_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    price decimal(10,2) NOT NULL,
    condition varchar(50) NOT NULL,
    appearance_note text,
    minimum_offer_price decimal(10,2) NOT NULL,
    on_hand_qty integer NOT NULL,
    reserved_qty integer DEFAULT 0 NOT NULL,
    listing_enabled boolean DEFAULT true NOT NULL,
    product_status varchar(50) NOT NULL,
    created_at timestamp NOT NULL,
    CONSTRAINT pk_products PRIMARY KEY (product_id),
    CONSTRAINT chk_products_id_format CHECK (product_id ~ '^PROD[0-9]{4}$'),
    CONSTRAINT chk_products_1 CHECK (product_status IN ('AVAILABLE', 'RESERVED', 'SOLD', 'UNAVAILABLE')),
    CONSTRAINT chk_products_2 CHECK (price > 0 AND minimum_offer_price >= 0 AND minimum_offer_price <= price),
    CONSTRAINT chk_products_3 CHECK (on_hand_qty >= 0 AND reserved_qty >= 0 AND reserved_qty <= on_hand_qty),
    CONSTRAINT chk_products_4 CHECK (product_status = CASE WHEN NOT listing_enabled THEN 'UNAVAILABLE' WHEN on_hand_qty = 0 THEN 'SOLD' WHEN on_hand_qty > reserved_qty THEN 'AVAILABLE' ELSE 'RESERVED' END)
);

CREATE TABLE Wishlist (
    wishlist_id varchar(8) NOT NULL,
    user_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    product_id varchar(8) NOT NULL REFERENCES Products(product_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    note text,
    created_at timestamp NOT NULL,
    CONSTRAINT pk_wishlist PRIMARY KEY (wishlist_id),
    CONSTRAINT uq_wishlist_1 UNIQUE (user_id, product_id),
    CONSTRAINT chk_wishlist_id_format CHECK (wishlist_id ~ '^WISH[0-9]{4}$')
);

CREATE TABLE Cart (
    cart_id varchar(8) NOT NULL,
    user_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT pk_cart PRIMARY KEY (cart_id),
    CONSTRAINT uq_cart_1 UNIQUE (user_id),
    CONSTRAINT chk_cart_id_format CHECK (cart_id ~ '^CART[0-9]{4}$')
);

CREATE TABLE CartItems (
    cart_item_id varchar(8) NOT NULL,
    cart_id varchar(8) NOT NULL REFERENCES Cart(cart_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    product_id varchar(8) NOT NULL REFERENCES Products(product_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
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

CREATE TABLE Offers (
    offer_id varchar(8) NOT NULL,
    product_id varchar(8) NOT NULL REFERENCES Products(product_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    buyer_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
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

CREATE TABLE Orders (
    order_id varchar(8) NOT NULL,
    buyer_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    seller_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    address_id varchar(8) NOT NULL REFERENCES Addresses(address_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    order_status varchar(50) DEFAULT 'PENDING' NOT NULL,
    created_at timestamp NOT NULL,
    expires_at timestamp NOT NULL,
    cancellation_reason text,
    recipient_name_snapshot varchar(120) NOT NULL,
    phone_snapshot varchar(100) NOT NULL,
    address_line_snapshot varchar(255) NOT NULL,
    city_snapshot varchar(100) NOT NULL,
    postcode_snapshot varchar(20) NOT NULL,
    state_snapshot varchar(100) NOT NULL,
    country_snapshot varchar(100) NOT NULL,
    CONSTRAINT pk_orders PRIMARY KEY (order_id),
    CONSTRAINT chk_orders_id_format CHECK (order_id ~ '^ORD[0-9]{4}$'),
    CONSTRAINT chk_orders_1 CHECK (order_status IN ('PENDING', 'PAID', 'COMPLETED', 'CANCELLED')),
    CONSTRAINT chk_orders_2 CHECK (buyer_id <> seller_id),
    CONSTRAINT chk_orders_3 CHECK (expires_at > created_at),
    CONSTRAINT chk_orders_4 CHECK (order_status <> 'CANCELLED' OR cancellation_reason IS NOT NULL)
);

CREATE TABLE OrderItems (
    order_item_id varchar(8) NOT NULL,
    order_id varchar(8) NOT NULL REFERENCES Orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    product_id varchar(8) NOT NULL REFERENCES Products(product_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    quantity integer NOT NULL,
    unit_price_snapshot decimal(10,2) NOT NULL,
    product_title_snapshot varchar(200) NOT NULL,
    product_condition_snapshot varchar(50) NOT NULL,
    source_cart_line_revision varchar(8) NOT NULL,
    CONSTRAINT pk_orderitems PRIMARY KEY (order_item_id),
    CONSTRAINT uq_orderitems_1 UNIQUE (order_id, product_id),
    CONSTRAINT chk_orderitems_id_format CHECK (order_item_id ~ '^OIT[0-9]{4}$'),
    CONSTRAINT chk_orderitems_revision_format CHECK (source_cart_line_revision ~ '^CLR[0-9]{4}$'),
    CONSTRAINT chk_orderitems_1 CHECK (quantity > 0 AND unit_price_snapshot > 0)
);

CREATE TABLE OfferRedemptions (
    order_item_id varchar(8) NOT NULL REFERENCES OrderItems(order_item_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    offer_id varchar(8) NOT NULL REFERENCES Offers(offer_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT pk_offerredemptions PRIMARY KEY (order_item_id, offer_id),
    CONSTRAINT uq_offerredemptions_1 UNIQUE (offer_id)
);

CREATE TABLE Payments (
    payment_id varchar(8) NOT NULL,
    order_id varchar(8) NOT NULL REFERENCES Orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    amount decimal(10,2) NOT NULL,
    payment_method varchar(50) NOT NULL,
    payment_status varchar(50) DEFAULT 'PENDING' NOT NULL,
    paid_at timestamp,
    refund_status varchar(50) DEFAULT 'NONE' NOT NULL,
    refund_amount decimal(10,2) DEFAULT 0 NOT NULL,
    refund_reason text,
    refunded_at timestamp,
    transaction_ref varchar(100),
    CONSTRAINT pk_payments PRIMARY KEY (payment_id),
    CONSTRAINT uq_payments_1 UNIQUE (order_id),
    CONSTRAINT chk_payments_id_format CHECK (payment_id ~ '^PAY[0-9]{4}$'),
    CONSTRAINT chk_payments_1 CHECK (payment_status IN ('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED')),
    CONSTRAINT chk_payments_2 CHECK (refund_status IN ('NONE', 'REFUNDED')),
    CONSTRAINT chk_payments_3 CHECK (amount > 0 AND refund_amount >= 0 AND refund_amount <= amount),
    CONSTRAINT chk_payments_4 CHECK (payment_status NOT IN ('SUCCESS','REFUNDED') OR paid_at IS NOT NULL),
    CONSTRAINT chk_payments_5 CHECK ((refund_status = 'NONE' AND refund_amount = 0 AND refunded_at IS NULL AND payment_status <> 'REFUNDED') OR (refund_status = 'REFUNDED' AND refund_amount > 0 AND refunded_at IS NOT NULL AND refund_reason IS NOT NULL AND payment_status = 'REFUNDED'))
);

CREATE TABLE Deliveries (
    delivery_id varchar(8) NOT NULL,
    order_id varchar(8) NOT NULL REFERENCES Orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    courier_name varchar(100) NOT NULL,
    tracking_number varchar(100) NOT NULL,
    delivery_status varchar(50) DEFAULT 'PENDING' NOT NULL,
    shipped_at timestamp,
    delivered_at timestamp,
    next_auto_advance_at timestamp,
    in_transit_at timestamp,
    receipt_confirmed_at timestamp,
    CONSTRAINT pk_deliveries PRIMARY KEY (delivery_id),
    CONSTRAINT uq_deliveries_1 UNIQUE (order_id),
    CONSTRAINT chk_deliveries_id_format CHECK (delivery_id ~ '^DLV[0-9]{4}$'),
    CONSTRAINT chk_deliveries_1 CHECK (delivery_status IN ('PENDING', 'SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED')),
    CONSTRAINT chk_deliveries_2 CHECK (delivery_status NOT IN ('SHIPPED','IN_TRANSIT','DELIVERED') OR (shipped_at IS NOT NULL AND next_auto_advance_at IS NOT NULL)),
    CONSTRAINT chk_deliveries_3 CHECK (delivery_status NOT IN ('IN_TRANSIT','DELIVERED') OR in_transit_at IS NOT NULL),
    CONSTRAINT chk_deliveries_4 CHECK (delivery_status <> 'DELIVERED' OR delivered_at IS NOT NULL),
    CONSTRAINT chk_deliveries_5 CHECK (next_auto_advance_at IS NULL OR (shipped_at IS NOT NULL AND next_auto_advance_at >= shipped_at)),
    CONSTRAINT chk_deliveries_6 CHECK (in_transit_at IS NULL OR (next_auto_advance_at IS NOT NULL AND in_transit_at >= next_auto_advance_at)),
    CONSTRAINT chk_deliveries_7 CHECK (delivered_at IS NULL OR (in_transit_at IS NOT NULL AND delivered_at >= in_transit_at)),
    CONSTRAINT chk_deliveries_8 CHECK (receipt_confirmed_at IS NULL OR (delivery_status = 'DELIVERED' AND delivered_at IS NOT NULL AND receipt_confirmed_at >= delivered_at))
);

CREATE TABLE TrackingEvents (
    event_id varchar(8) NOT NULL,
    delivery_id varchar(8) NOT NULL REFERENCES Deliveries(delivery_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    event_type varchar(50) NOT NULL,
    event_time timestamp NOT NULL,
    source varchar(50) NOT NULL,
    remarks varchar(255),
    CONSTRAINT pk_trackingevents PRIMARY KEY (event_id),
    CONSTRAINT uq_trackingevents_1 UNIQUE (delivery_id, event_type),
    CONSTRAINT chk_trackingevents_id_format CHECK (event_id ~ '^EVT[0-9]{4}$'),
    CONSTRAINT chk_trackingevents_1 CHECK (event_type IN ('SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'RECEIPT_CONFIRMED', 'CANCELLED')),
    CONSTRAINT chk_trackingevents_2 CHECK (source IN ('SELLER', 'SYSTEM', 'BUYER')),
    CONSTRAINT chk_trackingevents_3 CHECK ((event_type = 'SHIPPED' AND source = 'SELLER') OR (event_type = 'IN_TRANSIT' AND source = 'SYSTEM') OR (event_type IN ('DELIVERED','RECEIPT_CONFIRMED') AND source = 'BUYER') OR (event_type = 'CANCELLED' AND source = 'SELLER'))
);

CREATE TABLE Reviews (
    review_id varchar(8) NOT NULL,
    order_id varchar(8) NOT NULL REFERENCES Orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    reviewer_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    rating integer NOT NULL,
    comment text,
    created_at timestamp NOT NULL,
    removed_at timestamp,
    CONSTRAINT pk_reviews PRIMARY KEY (review_id),
    CONSTRAINT uq_reviews_1 UNIQUE (order_id, reviewer_id),
    CONSTRAINT chk_reviews_id_format CHECK (review_id ~ '^REV[0-9]{4}$'),
    CONSTRAINT chk_reviews_1 CHECK (rating BETWEEN 1 AND 5)
);

CREATE TABLE ReportsDisputes (
    case_id varchar(8) NOT NULL,
    order_id varchar(8) REFERENCES Orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    reporter_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    reported_user_id varchar(8) REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    product_id varchar(8) REFERENCES Products(product_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    case_type varchar(50) NOT NULL,
    description text NOT NULL,
    case_status varchar(50) DEFAULT 'OPEN' NOT NULL,
    resolved_by varchar(8) REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    resolution_note text,
    evidence_url varchar(255),
    created_at timestamp NOT NULL,
    resolved_at timestamp,
    CONSTRAINT pk_reportsdisputes PRIMARY KEY (case_id),
    CONSTRAINT chk_reportsdisputes_id_format CHECK (case_id ~ '^CAS[0-9]{4}$'),
    CONSTRAINT chk_reportsdisputes_1 CHECK (case_type IN ('USER_REPORT', 'PRODUCT_REPORT', 'ORDER_DISPUTE')),
    CONSTRAINT chk_reportsdisputes_2 CHECK (case_status IN ('OPEN', 'RESOLVED', 'WITHDRAWN')),
    CONSTRAINT chk_reportsdisputes_3 CHECK ((case_type = 'USER_REPORT' AND reported_user_id IS NOT NULL AND product_id IS NULL AND order_id IS NULL) OR (case_type = 'PRODUCT_REPORT' AND product_id IS NOT NULL AND reported_user_id IS NULL AND order_id IS NULL) OR (case_type = 'ORDER_DISPUTE' AND order_id IS NOT NULL AND reported_user_id IS NULL AND product_id IS NULL)),
    CONSTRAINT chk_reportsdisputes_4 CHECK (case_status <> 'RESOLVED' OR (resolved_by IS NOT NULL AND resolution_note IS NOT NULL))
);

CREATE TABLE Notifications (
    notification_id varchar(8) NOT NULL,
    recipient_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    event_key varchar(100) NOT NULL,
    message varchar(255) NOT NULL,
    created_at timestamp NOT NULL,
    read_at timestamp,
    CONSTRAINT pk_notifications PRIMARY KEY (notification_id),
    CONSTRAINT uq_notifications_1 UNIQUE (recipient_id, event_key),
    CONSTRAINT chk_notifications_id_format CHECK (notification_id ~ '^NTF[0-9]{4}$')
);

CREATE TABLE PlatformSettings (
    setting_key varchar(100) NOT NULL,
    setting_value varchar(255) NOT NULL,
    value_type varchar(50) NOT NULL,
    description varchar(255) NOT NULL,
    updated_by varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    updated_at timestamp NOT NULL,
    CONSTRAINT pk_platformsettings PRIMARY KEY (setting_key),
    CONSTRAINT chk_platformsettings_1 CHECK (value_type IN ('INTEGER', 'DECIMAL', 'BOOLEAN'))
);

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

COMMIT;
