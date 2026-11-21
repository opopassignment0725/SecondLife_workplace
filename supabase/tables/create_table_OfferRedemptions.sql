-- 12. OfferRedemptions; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE OfferRedemptions (
    order_item_id varchar(8) NOT NULL REFERENCES OrderItems(order_item_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    offer_id varchar(8) NOT NULL REFERENCES Offers(offer_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT pk_offerredemptions PRIMARY KEY (order_item_id, offer_id),
    CONSTRAINT uq_offerredemptions_1 UNIQUE (offer_id)
);
