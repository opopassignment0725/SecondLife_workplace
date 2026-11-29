-- 01. Users; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE Users (
    user_id varchar(8) NOT NULL,
    name varchar(120) NOT NULL,
    region varchar(120),
    email varchar(120) NOT NULL,
    password_encoded varchar(36) NOT NULL,
    role varchar(20) NOT NULL,
    account_status varchar(50) DEFAULT 'ACTIVE' NOT NULL,
    created_at timestamp NOT NULL,
    CONSTRAINT pk_users PRIMARY KEY (user_id),
    CONSTRAINT uq_users_1 UNIQUE (email),
    CONSTRAINT chk_users_region CHECK (region IS NULL OR length(trim(region)) BETWEEN 2 AND 120),
    CONSTRAINT chk_users_id_format CHECK (user_id ~ '^UID[0-9]{4}$'),
    CONSTRAINT chk_users_1 CHECK (role IN ('BUYER', 'SELLER', 'ADMIN')),
    CONSTRAINT chk_users_2 CHECK (account_status IN ('ACTIVE', 'SUSPENDED', 'DEACTIVATED')),
    CONSTRAINT chk_users_password_encoded CHECK (password_encoded ~ '^[a-zA-Z0-9$#]{24,36}$' AND length(password_encoded) % 3 = 0)
);
