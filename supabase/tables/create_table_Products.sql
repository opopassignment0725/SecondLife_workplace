-- 05. Products; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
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
