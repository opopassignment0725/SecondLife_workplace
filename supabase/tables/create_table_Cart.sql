-- 07. Cart; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE Cart (
    cart_id varchar(8) NOT NULL,
    user_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT pk_cart PRIMARY KEY (cart_id),
    CONSTRAINT uq_cart_1 UNIQUE (user_id),
    CONSTRAINT chk_cart_id_format CHECK (cart_id ~ '^CART[0-9]{4}$')
);
