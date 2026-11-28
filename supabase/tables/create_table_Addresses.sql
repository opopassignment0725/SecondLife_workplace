-- 02. Addresses; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE Addresses (
    address_id varchar(8) NOT NULL,
    user_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    recipient_name varchar(120) NOT NULL,
    phone varchar(30) NOT NULL,
    full_address varchar(120) NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    CONSTRAINT pk_addresses PRIMARY KEY (address_id),
    CONSTRAINT chk_addresses_id_format CHECK (address_id ~ '^ADD[0-9]{4}$')
);
