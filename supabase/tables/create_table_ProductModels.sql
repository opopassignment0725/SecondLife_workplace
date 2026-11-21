-- 04. ProductModels; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE ProductModels (
    model_id varchar(8) NOT NULL,
    category_id varchar(8) NOT NULL REFERENCES Categories(category_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    model_name varchar(150) NOT NULL,
    brand varchar(100),
    item_type varchar(100) NOT NULL,
    model_description text,
    created_at timestamp NOT NULL,
    CONSTRAINT pk_productmodels PRIMARY KEY (model_id),
    CONSTRAINT chk_productmodels_id_format CHECK (model_id ~ '^MOD[0-9]{4}$')
);
