-- 06. Wishlist; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE Wishlist (
    wishlist_id varchar(8) NOT NULL,
    user_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    product_id varchar(8) NOT NULL REFERENCES Products(product_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    note varchar(120),
    created_at timestamp NOT NULL,
    CONSTRAINT pk_wishlist PRIMARY KEY (wishlist_id),
    CONSTRAINT uq_wishlist_1 UNIQUE (user_id, product_id),
    CONSTRAINT chk_wishlist_id_format CHECK (wishlist_id ~ '^WISH[0-9]{4}$')
);
