-- 14. Deliveries; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE Deliveries (
    delivery_id varchar(8) NOT NULL,
    order_id varchar(8) NOT NULL REFERENCES Orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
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
