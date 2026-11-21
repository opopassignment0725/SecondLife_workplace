-- 16. Reviews; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE Reviews (
    review_id varchar(8) NOT NULL,
    order_id varchar(8) NOT NULL REFERENCES Orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    reviewer_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    rating integer NOT NULL,
    comment text,
    created_at timestamp NOT NULL,
    removed_at timestamp,
    CONSTRAINT pk_reviews PRIMARY KEY (review_id),
    CONSTRAINT uq_reviews_1 UNIQUE (order_id, reviewer_id),
    CONSTRAINT chk_reviews_id_format CHECK (review_id ~ '^REV[0-9]{4}$'),
    CONSTRAINT chk_reviews_1 CHECK (rating BETWEEN 1 AND 5)
);
