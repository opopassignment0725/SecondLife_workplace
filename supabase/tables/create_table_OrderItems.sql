-- 11. OrderItems; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE OrderItems (
    order_item_id varchar(8) NOT NULL,
    order_id varchar(8) NOT NULL REFERENCES Orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    product_id varchar(8) NOT NULL REFERENCES Products(product_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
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
