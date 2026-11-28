-- 10. Orders; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE Orders (
    order_id varchar(8) NOT NULL,
    buyer_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    seller_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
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
