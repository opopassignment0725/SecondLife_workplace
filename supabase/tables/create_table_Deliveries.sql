-- 14. Deliveries; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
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
