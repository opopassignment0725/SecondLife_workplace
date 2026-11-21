-- 08. CartItems; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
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
