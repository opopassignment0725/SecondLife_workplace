-- 03. Categories; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE Categories (
    category_id varchar(8) NOT NULL,
    category_name varchar(100) NOT NULL,
    CONSTRAINT pk_categories PRIMARY KEY (category_id),
    CONSTRAINT uq_categories_1 UNIQUE (category_name),
    CONSTRAINT chk_categories_id_format CHECK (category_id ~ '^CAT[0-9]{4}$')
);
