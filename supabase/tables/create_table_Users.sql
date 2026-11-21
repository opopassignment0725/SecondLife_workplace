-- 01. Users; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE Users (
    user_id varchar(8) NOT NULL,
    name varchar(120) NOT NULL,
    email varchar(255) NOT NULL,
    password_hash varchar(255) NOT NULL,
    role varchar(20) NOT NULL,
    account_status varchar(50) DEFAULT 'ACTIVE' NOT NULL,
    created_at timestamp NOT NULL,
    reputation_score decimal(3,2),
    review_count integer DEFAULT 0 NOT NULL,
    is_trusted_seller boolean DEFAULT false NOT NULL,
    CONSTRAINT pk_users PRIMARY KEY (user_id),
    CONSTRAINT uq_users_1 UNIQUE (email),
    CONSTRAINT chk_users_id_format CHECK (user_id ~ '^UID[0-9]{4}$'),
    CONSTRAINT chk_users_1 CHECK (role IN ('BUYER', 'SELLER', 'ADMIN')),
    CONSTRAINT chk_users_2 CHECK (account_status IN ('ACTIVE', 'SUSPENDED', 'DEACTIVATED')),
    CONSTRAINT chk_users_3 CHECK (review_count >= 0),
    CONSTRAINT chk_users_4 CHECK (reputation_score IS NULL OR reputation_score BETWEEN 1 AND 5)
);
