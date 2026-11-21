-- 09. Offers; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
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
